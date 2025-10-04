import React, { useState, useEffect, useCallback, memo, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import { setHours, setMinutes, addMinutes, addDays, format, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { getStepsByType, updateStepsByType, removeStepsByType } from '../utils/secureStorage';
import { bookingAPI } from '../utils/api';
import { 
  calculateTotalDuration, 
  formatDuration, 
  generateOptimizedTimeSlots,
  validateAppointmentTime 
} from '../utils/calendarUtils';
import { createEasternDateTime, parseEasternTime } from '../utils/timezone';
import BusinessHoursInfo from './BusinessHoursInfo';
import 'react-datepicker/dist/react-datepicker.css';
import './CalendarPage.css';

// Business hours configuration
const BUSINESS_HOURS = {
  start: 9, // 9 AM
  end: 20,  // 8 PM (20:00 in 24-hour format)
  excludedDays: [0], // Sunday (0 = Sunday, 6 = Saturday)
};

// Booking constraints
const BOOKING_CONSTRAINTS = {
  maxDaysInFuture: 14, // Allow bookings up to 2 weeks in advance
  bufferMinutes: 5,   // Buffer time between appointments
  minimumAdvanceHours: 1, // Minimum 1 hour from current time
};

// Time slot interval in minutes
const SLOT_INTERVAL = 15;

const CalendarPage = memo(() => {
  const nav = useNavigate();
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedServices, setSelectedServices] = useState([]);
  const [existingBookings, setExistingBookings] = useState([]);
  const [selectedBarber, setSelectedBarber] = useState(null);

  // Calculate total duration from selected services using utility
  const totalDuration = useMemo(() => {
    const duration = calculateTotalDuration(selectedServices);
    console.log('Debug - Calculated total duration:', duration, 'from services:', selectedServices.length);
    return duration;
  }, [selectedServices]);
  // Format duration for display
  const formattedDuration = useMemo(() => {
    return formatDuration(totalDuration);
  }, [totalDuration]);

  // Load existing data from secure storage and fetch bookings on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load services and datetime from storage
        const serviceSteps = getStepsByType('service');
        const datetimeSteps = getStepsByType('datetime');
        const barberSteps = getStepsByType('barber');
        
        console.log('Debug - Calendar services from storage:', serviceSteps);
        console.log('Debug - Service durations:', serviceSteps.map(s => ({ name: s.name, duration: s.duration })));
        console.log('Debug - Selected barber from storage:', barberSteps);
        
        setSelectedServices(serviceSteps);
        
        if (barberSteps.length > 0) {
          console.log('Debug - Selected barber from storage:', barberSteps[0]);
          console.log('Debug - Barber ID type:', typeof barberSteps[0].id);
          setSelectedBarber(barberSteps[0]);
        }
        
        if (datetimeSteps.length > 0) {
          console.log('Debug - Loading datetime from storage:', datetimeSteps[0].datetime);
          const datetime = parseEasternTime(datetimeSteps[0].datetime);
          console.log('Debug - Parsed datetime:', {
            original: datetimeSteps[0].datetime,
            parsed: datetime,
            parsedISO: datetime?.toISOString(),
            parsedLocal: datetime?.toString()
          });
          setSelectedDate(datetime);
          setSelectedTime(format(datetime, 'HH:mm'));
        }

        // Fetch existing bookings from API
        try {
          console.log('Debug - Calling getBookingAvailability...');
          const bookings = await bookingAPI.getBookingAvailability();
          console.log('Debug - Fetched existing bookings:', bookings);
          console.log('Debug - Sample booking data:', bookings[0]);
          console.log('Debug - Booking barber IDs:', bookings.map(b => ({ 
            date: b.booking_date, 
            time: b.booking_time, 
            barber: b.barber,
            barberType: typeof b.barber,
            duration: b.service_duration
          })));
          setExistingBookings(bookings);
        } catch (bookingError) {
          console.error('Error fetching bookings:', bookingError);
          console.error('Booking error details:', {
            message: bookingError.message,
            stack: bookingError.stack,
            response: bookingError.response
          });
          // Continue without bookings - assume no conflicts
          setExistingBookings([]);
        }
      } catch (error) {
        console.error('Error loading calendar data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Generate available time slots for a given date with booking conflict detection
  const generateTimeSlots = useCallback((date) => {
    if (!date || !totalDuration) {
      console.log('Debug - Cannot generate slots:', { date: !!date, totalDuration });
      return [];
    }

    console.log('Debug - Generating slots for date:', date, 'with duration:', totalDuration);
    console.log('Debug - Existing bookings count:', existingBookings.length);
    console.log('Debug - Selected barber for conflicts:', selectedBarber);
    console.log('Debug - All existing bookings:', existingBookings);
    
    const selectedDateString = date.toISOString().split('T')[0]; // YYYY-MM-DD
    console.log('Debug - Selected date string:', selectedDateString);
    
    const slots = [];
    const startHour = BUSINESS_HOURS.start;
    const endHour = BUSINESS_HOURS.end;
    
    // Check if the selected date is excluded (e.g., Sunday)
    if (BUSINESS_HOURS.excludedDays.includes(date.getDay())) {
      console.log('Debug - Date is excluded (business day)');
      return [];
    }
    
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += SLOT_INTERVAL) {
        const slotTime = new Date(date);
        slotTime.setHours(hour, minute, 0, 0);
        
        // Skip past times for today
        if (isToday && slotTime <= new Date(now.getTime() + BOOKING_CONSTRAINTS.minimumAdvanceHours * 60 * 60 * 1000)) {
          continue;
        }
        
        // Check if there's enough time for the service before business hours end
        const serviceEndTime = new Date(slotTime.getTime() + totalDuration * 60 * 1000);
        const businessEndTime = new Date(date);
        businessEndTime.setHours(endHour, 0, 0, 0);
        
        if (serviceEndTime > businessEndTime) {
          continue;
        }

        // Check for booking conflicts with existing bookings for the same barber
        const hasConflict = existingBookings.some(booking => {
          if (!booking.booking_date || !booking.booking_time) {
            console.log('Debug - Invalid booking data:', booking);
            return false;
          }
          
          // First check if this booking is for the selected date (simple string comparison)
          if (booking.booking_date !== selectedDateString) {
            console.log('Debug - Different date, skipping:', {
              bookingDate: booking.booking_date,
              selectedDate: selectedDateString
            });
            return false; // Different date, no conflict
          }
          
          // Only check conflicts with the same barber
          if (selectedBarber && booking.barber && booking.barber !== selectedBarber.id) {
            console.log('Debug - Same date, different barber, no conflict:', {
              bookingBarber: booking.barber,
              selectedBarber: selectedBarber.id,
              bookingDate: booking.booking_date,
              bookingTime: booking.booking_time
            });
            return false; // Different barber, no conflict
          }
          
          console.log('Debug - Same date AND same barber - checking time conflict:', {
            bookingBarber: booking.barber,
            selectedBarber: selectedBarber.id,
            bookingDate: booking.booking_date,
            bookingTime: booking.booking_time,
            serviceDuration: booking.service_duration,
            slotTime: format(slotTime, 'HH:mm')
          });
          
          try {
            // Parse service duration - handle both number and string formats
            let durationMinutes = 60; // Default fallback
            if (typeof booking.service_duration === 'number') {
              durationMinutes = booking.service_duration;
            } else if (typeof booking.service_duration === 'string') {
              // Extract number from strings like "025 mins", "60 minutes", etc.
              const match = booking.service_duration.match(/\d+/);
              if (match) {
                durationMinutes = parseInt(match[0], 10);
              }
            }
            
            console.log('Debug - Parsed duration:', {
              original: booking.service_duration,
              parsed: durationMinutes
            });
            
            // Simple comparison - both booking and slot times are now in consistent format
            const bookingDateTime = new Date(`${booking.booking_date}T${booking.booking_time}:00`); // Local time
            
            // Validate the created date
            if (isNaN(bookingDateTime.getTime())) {
              console.log('Debug - Invalid booking datetime:', {
                booking_date: booking.booking_date,
                booking_time: booking.booking_time,
                combined: `${booking.booking_date}T${booking.booking_time}:00`
              });
              return false; // Skip invalid dates
            }
            
            const bookingEndTime = new Date(bookingDateTime.getTime() + durationMinutes * 60 * 1000);
            
            // Check if the proposed slot START TIME falls within an existing booking's time range
            // This prevents new appointments from starting during an existing appointment
            const slotStartsWithinBooking = (slotTime >= bookingDateTime && slotTime < bookingEndTime);
            
            // Also check if the existing booking would start during our proposed appointment
            const bookingStartsWithinSlot = (bookingDateTime >= slotTime && bookingDateTime < serviceEndTime);
            
            // Either condition means there's a conflict
            const overlap = slotStartsWithinBooking || bookingStartsWithinSlot;
            
            console.log('Debug - TIME CONFLICT CHECK (CORRECTED LOGIC):', {
              slotStart: format(slotTime, 'HH:mm'),
              slotEnd: format(serviceEndTime, 'HH:mm'),
              bookingStart: format(bookingDateTime, 'HH:mm'),
              bookingEnd: format(bookingEndTime, 'HH:mm'),
              durationMinutes: durationMinutes,
              slotStartsWithinBooking: slotStartsWithinBooking,
              bookingStartsWithinSlot: bookingStartsWithinSlot,
              overlap: overlap,
              bookingDate: booking.booking_date,
              bookingTime: booking.booking_time
            });
            
            return overlap;
          } catch (dateError) {
            console.error('Debug - Error parsing booking date:', dateError, booking);
            return false; // Skip bookings with date parsing errors
          }
        });

        if (!hasConflict) {
          // Create available slot object with proper formatting
          const serviceEndTime = new Date(slotTime.getTime() + totalDuration * 60 * 1000);
          const slotObject = {
            time: format(slotTime, 'HH:mm'),
            displayTime: format(slotTime, 'h:mm aa'),
            endDisplayTime: format(serviceEndTime, 'h:mm aa'),
            available: true,
            dateTime: slotTime
          };
          console.log('Debug - Adding AVAILABLE slot:', slotObject.time);
          slots.push(slotObject);
        } else {
          // Create unavailable slot object to show as disabled
          const serviceEndTime = new Date(slotTime.getTime() + totalDuration * 60 * 1000);
          const slotObject = {
            time: format(slotTime, 'HH:mm'),
            displayTime: format(slotTime, 'h:mm aa'),
            endDisplayTime: format(serviceEndTime, 'h:mm aa'),
            available: false,
            dateTime: slotTime
          };
          console.log('Debug - Adding DISABLED slot:', slotObject.time);
          slots.push(slotObject);
        }
      }
    }
    
    console.log('Debug - Generated slots after conflict check:', slots.length);
    return slots;
  }, [totalDuration, existingBookings, selectedBarber]);

  // Update available slots when date changes
  useEffect(() => {
    if (selectedDate) {
      console.log('Debug - Date selected, generating slots for:', selectedDate);
      console.log('Debug - Total duration available:', totalDuration);
      console.log('Debug - Existing bookings available:', existingBookings.length);
      const slots = generateTimeSlots(selectedDate);
      console.log('Debug - Generated slots count:', slots.length);
      setAvailableSlots(slots);
      setSelectedTime(null); // Clear selected time when date changes
    } else {
      setAvailableSlots([]);
    }
  }, [selectedDate, generateTimeSlots]);

  // Handle date selection with one week limit and minimum advance time
  const handleDateChange = useCallback((date) => {
    if (date) {
      const now = new Date();
      const minimumAdvanceTime = addMinutes(now, BOOKING_CONSTRAINTS.minimumAdvanceHours * 60);
      const startOfToday = startOfDay(now);
      const startOfSelectedDay = startOfDay(date);
      const maxDate = addDays(startOfToday, BOOKING_CONSTRAINTS.maxDaysInFuture);
      
      // Validate that the date is not in the past
      if (isBefore(startOfSelectedDay, startOfToday)) {
        alert('Please select a future date');
        return;
      }
      
      // If selecting today, ensure it's at least 1 hour from now
      if (startOfSelectedDay.toDateString() === startOfToday.toDateString()) {
        // For today, we'll validate the time later when time is selected
        // But we allow the date selection
      }
      
      // Validate that the date is not more than two weeks in the future
      if (isAfter(startOfSelectedDay, maxDate)) {
        alert(`Bookings are only available up to ${BOOKING_CONSTRAINTS.maxDaysInFuture} days in advance`);
        return;
      }
    }
    setSelectedDate(date);
    setSelectedTime(null); // Reset time when date changes
  }, []);

  // Handle time selection with minimum advance time validation
  const handleTimeSelect = useCallback((timeSlot) => {
    if (!selectedDate) return;
    
    // Create the full appointment datetime
    const [hours, minutes] = timeSlot.time.split(':').map(Number);
    const appointmentDateTime = setMinutes(setHours(selectedDate, hours), minutes);
    const now = new Date();
    const minimumAdvanceTime = addMinutes(now, BOOKING_CONSTRAINTS.minimumAdvanceHours * 60);
    
    // Check if appointment is at least 1 hour from now
    if (isBefore(appointmentDateTime, minimumAdvanceTime)) {
      alert(`Appointments must be booked at least ${BOOKING_CONSTRAINTS.minimumAdvanceHours} hour(s) in advance. Please select a later time.`);
      return;
    }
    
    setSelectedTime(timeSlot.time);
  }, [selectedDate]);

  // Handle Next: validate and persist datetime
  const handleNext = useCallback(() => {
    if (selectedDate && selectedTime) {
      try {
        // Validate appointment using utility
        const validation = validateAppointmentTime(
          selectedDate, 
          selectedTime, 
          selectedServices, 
          BUSINESS_HOURS, 
          BOOKING_CONSTRAINTS.minimumAdvanceHours
        );
        
        if (!validation.isValid) {
          alert(`Validation errors:\n${validation.errors.join('\n')}`);
          return;
        }

        try {
          // Convert selectedTime to string format if it's a Date object
          let timeString;
          if (typeof selectedTime === 'string') {
            timeString = selectedTime;
          } else if (selectedTime instanceof Date) {
            timeString = format(selectedTime, 'HH:mm');
          } else {
            timeString = '00:00'; // fallback
          }

          // Create a simple datetime string without timezone complications
          const simpleDatetime = `${selectedDate.toISOString().split('T')[0]}T${timeString}:00`;

          const datetimeStep = { 
            type: 'datetime', 
            date: selectedDate.toISOString().split('T')[0], // YYYY-MM-DD
            time: timeString, // Always a string in HH:mm format
            datetime: simpleDatetime // Simple datetime string without timezone conversion
          };
          
          console.log('Debug - Saving datetime (SIMPLIFIED):', {
            selectedDate,
            selectedTime,
            selectedTimeType: typeof selectedTime,
            timeString,
            simpleDatetime,
            date: datetimeStep.date,
            time: datetimeStep.time
          });
          
          updateStepsByType('datetime', datetimeStep);
          nav('/page-4');
        } catch (error) {
          console.error('Error in handleSaveSelection:', error);
          console.error('Debug info:', {
            selectedDate,
            selectedTime,
            selectedTimeType: typeof selectedTime,
            selectedTimeValid: selectedTime instanceof Date,
            selectedServices
          });
          alert('Error saving your selection. Please try again.');
        }
      } catch (error) {
        console.error('Error saving datetime:', error);
        alert('Error saving your selection. Please try again.');
      }
    }
  }, [selectedDate, selectedTime, selectedServices, nav]);

  // Clear selection
  const handleClear = useCallback(() => {
    setSelectedDate(null);
    setSelectedTime(null);
    try {
      removeStepsByType('datetime');
    } catch (error) {
      console.error('Error clearing datetime:', error);
    }
  }, []);

  const goPrevious = useCallback(() => {
    nav(-1);
  }, [nav]);

  // Filter dates to exclude business closed days, past dates, and limit to two weeks
  const filterDates = useCallback((date) => {
    const day = date.getDay();
    const now = new Date();
    const startOfToday = startOfDay(now);
    const startOfSelectedDay = startOfDay(date);
    const maxDate = addDays(startOfToday, BOOKING_CONSTRAINTS.maxDaysInFuture);
    
    // Exclude past dates (before today)
    if (isBefore(startOfSelectedDay, startOfToday)) {
      return false;
    }
    
    // Exclude business closed days
    if (BUSINESS_HOURS.excludedDays.includes(day)) {
      return false;
    }
    
    // Exclude dates beyond two weeks
    if (isAfter(date, maxDate)) {
      return false;
    }
    
    return true;
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white" role="status" aria-live="polite">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600" aria-hidden="true"></div>
        <span className="sr-only">Loading calendar...</span>
      </div>
    );
  }

  if (selectedServices.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white px-4 py-6">
        <div className="text-center">
          <h2 className="text-3xl font-bold mb-6 text-gray-900">No Services Selected</h2>
          <p className="text-gray-700 text-lg mb-8 max-w-md">Please select at least one service before choosing a date and time.</p>
          <button
            onClick={() => nav('/page-2')}
            className="px-8 py-4 bg-blue-600 text-white text-lg rounded-lg font-semibold hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-300 transition-colors"
            aria-label="Go to service selection page"
          >
            Select Services
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Main Content Container */}
      <div className="flex-1 flex flex-col items-center justify-start px-2 sm:px-4 lg:px-6 py-4 sm:py-6 pb-20 sm:pb-24">
        <div className="w-full max-w-xs sm:max-w-sm md:max-w-4xl lg:max-w-6xl">
          {/* Header */}
          <div className="text-center mb-4 sm:mb-6 lg:mb-8">
            <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-3 sm:mb-4 lg:mb-6 text-gray-900">
              Choose Date & Time
            </h1>
          
          {/* Business Hours Information */}
          {/* <BusinessHoursInfo /> */}
          
          {selectedServices.length > 0 && (
            <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-3 sm:p-4 lg:p-6 mb-4 sm:mb-6 lg:mb-8">
              <h2 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900 mb-2 sm:mb-3 lg:mb-4">Selected Services:</h2>
              <div className="flex flex-wrap gap-1 sm:gap-2 lg:gap-3 justify-center mb-2 sm:mb-3 lg:mb-4">
                {selectedServices.map((service, index) => (
                  <span
                    key={index}
                    className="bg-blue-100 text-blue-900 border border-blue-300 px-2 sm:px-3 lg:px-4 py-1 sm:py-1.5 lg:py-2 rounded-lg text-xs sm:text-sm lg:text-base font-medium"
                  >
                    {service.name} ({service.duration})
                  </span>
                ))}
              </div>
              <p className="text-blue-700 text-sm sm:text-base lg:text-lg font-bold mb-2 sm:mb-3 lg:mb-4">
                Total Duration: {formattedDuration}
              </p>
              <div className="text-xs sm:text-sm lg:text-base text-gray-700 space-y-1 sm:space-y-2">
                <p>📅 Bookings available up to 2 weeks in advance</p>
                <p>🕘 Business hours: 9:00 AM - 8:00 PM (Monday-Saturday)</p>
                <p>⏰ Minimum 1 hour advance booking required</p>
              </div>
            </div>
          )}
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 lg:gap-8 mb-4 sm:mb-6 lg:mb-8">
          {/* Date Picker Section */}
          <div className="bg-white border-2 border-gray-300 rounded-lg p-3 sm:p-4 lg:p-6 shadow-sm">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-3 sm:mb-4 lg:mb-6">Select Date</h2>
            <div className="flex justify-center overflow-x-auto">
              <DatePicker
                selected={selectedDate}
                onChange={handleDateChange}
                inline
                minDate={new Date()}
                maxDate={addDays(new Date(), BOOKING_CONSTRAINTS.maxDaysInFuture)}
                filterDate={filterDates}
                calendarClassName="accessible-calendar responsive-calendar"
                ariaLabel="Choose appointment date"
                dayClassName={(date) => {
                  const now = new Date();
                  const startOfToday = startOfDay(now);
                  const startOfSelectedDay = startOfDay(date);
                  const isSelected = selectedDate && 
                    date.toDateString() === selectedDate.toDateString();
                  const isToday = date.toDateString() === new Date().toDateString();
                  const isPast = isBefore(startOfSelectedDay, startOfToday);
                  const isBeyondWeek = isAfter(date, addDays(startOfToday, BOOKING_CONSTRAINTS.maxDaysInFuture));
                  const isClosedDay = BUSINESS_HOURS.excludedDays.includes(date.getDay());
                  const isDisabled = isPast || isBeyondWeek || isClosedDay;
                  
                  let classes = "hover:bg-blue-100 focus:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 ";
                  
                  if (isDisabled) {
                    classes += "text-gray-400 cursor-not-allowed bg-gray-100 ";
                    if (isPast) {
                      classes += "line-through ";
                    }
                  } else if (isSelected) {
                    classes += "bg-blue-600 text-white font-bold border-2 border-blue-800 ";
                  } else if (isToday) {
                    classes += "bg-blue-100 text-blue-900 font-semibold border border-blue-300 ";
                  } else {
                    classes += "text-gray-900 border border-gray-200 ";
                  }
                  
                  return classes;
                }}
              />
            </div>
          </div>

          {/* Time Slots Section */}
          <div className="bg-white border-2 border-gray-300 rounded-lg p-3 sm:p-4 lg:p-6 shadow-sm">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-3 sm:mb-4 lg:mb-6">
              {selectedDate ? (() => {
                const formattedDate = format(selectedDate, 'MMM d, yyyy');
                console.log('Debug - Display date:', {
                  selectedDate,
                  formattedDate,
                  selectedDateISO: selectedDate.toISOString(),
                  selectedDateLocal: selectedDate.toString()
                });
                return `Available Times for ${formattedDate}`;
              })() : 'Select a Date First'}
            </h2>
            
            {selectedDate ? (
              <div className="max-h-64 sm:max-h-80 lg:max-h-96 overflow-y-auto" role="region" aria-label="Available appointment times">
                {availableSlots.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot.time}
                        onClick={() => handleTimeSelect(slot)}
                        disabled={!slot.available}
                        aria-pressed={selectedTime === slot.time}
                        aria-describedby={`time-${slot.time}-desc`}
                        className={`p-2 sm:p-3 lg:p-4 rounded-lg text-sm sm:text-base font-medium transition-all duration-200 focus:outline-none focus:ring-4 ${
                          selectedTime === slot.time
                            ? 'bg-blue-600 text-white border-2 border-blue-800 focus:ring-blue-300'
                            : slot.available
                            ? 'bg-gray-50 text-gray-900 border-2 border-gray-300 hover:bg-blue-50 hover:border-blue-300 focus:ring-blue-300'
                            : 'bg-gray-200 text-gray-500 border-2 border-gray-300 cursor-not-allowed'
                        }`}
                      >
                        <div className="font-bold text-sm sm:text-base lg:text-lg">{slot.displayTime}</div>
                        <div className="text-xs sm:text-sm mt-1" id={`time-${slot.time}-desc`}>
                          Ends at {slot.endDisplayTime}
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-gray-600 py-6 sm:py-8 lg:py-12">
                    <p className="text-base sm:text-lg lg:text-xl mb-2 lg:mb-3">No available slots for this date</p>
                    <p className="text-sm sm:text-base">
                      Our hours are 9:00 AM - 8:00 PM. Please select a different date or reduce service duration.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-gray-600 py-6 sm:py-8 lg:py-12">
                <div className="text-4xl sm:text-5xl lg:text-6xl mb-3 sm:mb-4 lg:mb-6" aria-hidden="true">📅</div>
                <p className="text-base sm:text-lg lg:text-xl">Select a date to see available time slots</p>
              </div>
            )}
          </div>
        </div>

        {/* Selected Appointment Summary */}
        {selectedDate && selectedTime && (
          <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-3 sm:p-4 lg:p-6 mb-4 sm:mb-6 lg:mb-8" role="region" aria-label="Appointment summary">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold mb-3 sm:mb-4 text-blue-900">📋 Appointment Summary</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6 text-gray-900">
              <div>
                <p className="font-bold text-sm sm:text-base lg:text-lg mb-1 sm:mb-2">Date:</p>
                <p className="text-sm sm:text-base lg:text-lg">{format(selectedDate, 'EEE, MMM d, yyyy')}</p>
              </div>
              <div>
                <p className="font-bold text-sm sm:text-base lg:text-lg mb-1 sm:mb-2">Time:</p>
                <p className="text-sm sm:text-base lg:text-lg">
                  {format(setMinutes(setHours(selectedDate, parseInt(selectedTime.split(':')[0])), parseInt(selectedTime.split(':')[1])), 'h:mm aa')}
                  {' - '}
                  {format(addMinutes(setMinutes(setHours(selectedDate, parseInt(selectedTime.split(':')[0])), parseInt(selectedTime.split(':')[1])), totalDuration), 'h:mm aa')}
                </p>
              </div>
              <div>
                <p className="font-bold text-sm sm:text-base lg:text-lg mb-1 sm:mb-2">Duration:</p>
                <p className="text-sm sm:text-base lg:text-lg">{formattedDuration}</p>
              </div>
            </div>
          </div>
        )}

        </div>
      </div>

      {/* Sticky Footer with Navigation Buttons */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-gray-300 p-2 sm:p-3 lg:p-4 shadow-lg z-50">
        <div className="max-w-xs sm:max-w-sm md:max-w-4xl lg:max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 lg:gap-4 justify-center">
            <button
              onClick={goPrevious}
              className="px-3 sm:px-6 lg:px-8 py-2 sm:py-3 lg:py-4 rounded-lg text-sm sm:text-base lg:text-lg font-bold bg-gray-200 text-gray-900 border-2 border-gray-400 hover:bg-gray-300 focus:outline-none focus:ring-4 focus:ring-gray-300 transition-colors duration-200 shadow-sm"
              aria-label="Go to previous step"
            >
              ← Previous
            </button>

            <button
              onClick={handleClear}
              disabled={!selectedDate && !selectedTime}
              aria-label="Clear selected date and time"
              className={`px-3 sm:px-6 lg:px-8 py-2 sm:py-3 lg:py-4 rounded-lg text-sm sm:text-base lg:text-lg font-bold border-2 transition-colors duration-200 shadow-sm focus:outline-none focus:ring-4 ${
                selectedDate || selectedTime
                  ? 'bg-red-100 text-red-900 border-red-400 hover:bg-red-200 focus:ring-red-300'
                  : 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
              }`}
            >
              🗑️ Clear
            </button>

            <button
              onClick={handleNext}
              disabled={!selectedDate || !selectedTime}
              aria-label="Continue to confirmation page"
              className={`px-3 sm:px-6 lg:px-8 py-2 sm:py-3 lg:py-4 rounded-lg text-sm sm:text-base lg:text-lg font-bold border-2 transition-all duration-200 shadow-sm focus:outline-none focus:ring-4 ${
                selectedDate && selectedTime
                  ? 'bg-blue-600 text-white border-blue-800 hover:bg-blue-700 focus:ring-blue-300'
                  : 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
              }`}
            >
              Next → 
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

CalendarPage.displayName = 'CalendarPage';

export default CalendarPage;
