/**
 * Calendar utility functions for booking management
 */
import { setHours, setMinutes, addMinutes, addDays, format, isAfter, isBefore } from 'date-fns';

/**
 * Parse duration string or number and return minutes
 */
export function parseDuration(duration) {
  if (!duration) return 0;
  
  // If it's already a number, return it
  if (typeof duration === 'number') return duration;
  
  // If it's a string, extract number from duration string (e.g., "25 mins" -> 25)
  if (typeof duration === 'string') {
    const match = duration.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  }
  
  return 0;
}

/**
 * Calculate total duration from multiple services
 */
export function calculateTotalDuration(services) {
  return services.reduce((total, service) => {
    return total + parseDuration(service.duration);
  }, 0);
}

/**
 * Format duration in a human-readable way
 */
export function formatDuration(minutes) {
  if (minutes < 60) {
    return `${minutes} mins`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (remainingMinutes === 0) {
    return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  }
  
  return `${hours}h ${remainingMinutes}m`;
}

/**
 * Check if a time slot conflicts with business hours or existing appointments
 */
export function isSlotAvailable(startTime, durationMinutes, businessHours, bookedAppointments = []) {
  const endTime = addMinutes(startTime, durationMinutes);
  
  // Check business hours
  const businessStart = setHours(setMinutes(startTime, 0), businessHours.start);
  const businessEnd = setHours(setMinutes(startTime, 0), businessHours.end);
  
  if (isBefore(startTime, businessStart) || isAfter(endTime, businessEnd)) {
    return false;
  }
  
  // Check for conflicts with existing appointments
  return !bookedAppointments.some(appointment => {
    const appointmentStart = new Date(appointment.startTime);
    const appointmentEnd = new Date(appointment.endTime);
    
    // Check if the new slot overlaps with existing appointment
    return (
      (isAfter(startTime, appointmentStart) && isBefore(startTime, appointmentEnd)) ||
      (isAfter(endTime, appointmentStart) && isBefore(endTime, appointmentEnd)) ||
      (isBefore(startTime, appointmentStart) && isAfter(endTime, appointmentEnd))
    );
  });
}

/**
 * Generate time slots for a given date with buffer time between appointments
 */
export function generateOptimizedTimeSlots(date, duration, businessHours, bookedAppointments = [], bufferMinutes = 5) {
  const slots = [];
  const slotInterval = 15; // 15-minute intervals
  
  const startTime = setHours(setMinutes(date, 0), businessHours.start);
  const endTime = setHours(setMinutes(date, 0), businessHours.end);
  
  let currentTime = startTime;
  
  while (isBefore(addMinutes(currentTime, duration), endTime)) {
    const slotEndTime = addMinutes(currentTime, duration);
    const available = isSlotAvailable(currentTime, duration + bufferMinutes, businessHours, bookedAppointments);
    
    slots.push({
      startTime: currentTime,
      endTime: slotEndTime,
      time: format(currentTime, 'HH:mm'),
      displayTime: format(currentTime, 'h:mm aa'),
      endDisplayTime: format(slotEndTime, 'h:mm aa'),
      available,
      duration,
    });
    
    currentTime = addMinutes(currentTime, slotInterval);
  }
  
  return slots;
}

/**
 * Get next available slot for emergency bookings
 */
export function getNextAvailableSlot(startDate, duration, businessHours, bookedAppointments = [], daysToCheck = 7) {
  for (let day = 0; day < daysToCheck; day++) {
    const checkDate = addDays(startDate, day);
    
    // Skip excluded days
    if (businessHours.excludedDays && businessHours.excludedDays.includes(checkDate.getDay())) {
      continue;
    }
    
    const slots = generateOptimizedTimeSlots(checkDate, duration, businessHours, bookedAppointments);
    const availableSlot = slots.find(slot => slot.available);
    
    if (availableSlot) {
      return {
        date: checkDate,
        slot: availableSlot,
      };
    }
  }
  
  return null;
}

/**
 * Validate appointment time against business rules
 */
export function validateAppointmentTime(date, time, services, businessHours, minimumAdvanceHours = 1) {
  const errors = [];
  
  if (!date) {
    errors.push('Please select a date');
    return { isValid: false, errors };
  }
  
  if (!time) {
    errors.push('Please select a time');
    return { isValid: false, errors };
  }
  
  if (!services || services.length === 0) {
    errors.push('Please select at least one service');
    return { isValid: false, errors };
  }
  
  // Check if date is in the past
  const now = new Date();
  const appointmentDateTime = setMinutes(
    setHours(date, parseInt(time.split(':')[0])), 
    parseInt(time.split(':')[1])
  );
  
  if (isBefore(appointmentDateTime, now)) {
    errors.push('Appointment time cannot be in the past');
  }
  
  // Check minimum advance time requirement
  const minimumAdvanceTime = addMinutes(now, minimumAdvanceHours * 60);
  if (isBefore(appointmentDateTime, minimumAdvanceTime)) {
    errors.push(`Appointments must be booked at least ${minimumAdvanceHours} hour(s) in advance`);
  }
  
  // Check if it's within business hours
  const totalDuration = calculateTotalDuration(services);
  const endTime = addMinutes(appointmentDateTime, totalDuration);
  const businessStart = setHours(setMinutes(date, 0), businessHours.start);
  const businessEnd = setHours(setMinutes(date, 0), businessHours.end);
  
  if (isBefore(appointmentDateTime, businessStart)) {
    errors.push(`Appointment cannot start before ${businessHours.start}:00 AM`);
  }
  
  if (isAfter(endTime, businessEnd)) {
    const endHour = businessHours.end > 12 ? businessHours.end - 12 : businessHours.end;
    const ampm = businessHours.end >= 12 ? 'PM' : 'AM';
    errors.push(`Appointment would extend beyond business hours (${endHour}:00 ${ampm})`);
  }
  
  // Check if it's on an excluded day
  if (businessHours.excludedDays && businessHours.excludedDays.includes(date.getDay())) {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    errors.push(`${dayNames[date.getDay()]} is not available for appointments`);
  }
  
  // Check if it's more than the allowed booking window
  const maxBookingDate = addDays(new Date(), 7); // 1 week in advance
  if (isAfter(date, maxBookingDate)) {
    errors.push('Bookings are only available up to 1 week in advance');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    appointmentDateTime,
    endTime,
    totalDuration,
  };
}
