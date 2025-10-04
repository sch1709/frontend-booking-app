import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBookingSteps, clearBookingSteps } from '../utils/secureStorage';
import { validateFormData, validateBookingData } from '../utils/validation';
import { bookingAPI } from '../utils/api';

const ConfirmationPage = memo(() => {
  const [barber, setBarber] = useState(null);
  const [serviceSteps, setServiceSteps] = useState([]);
  const [slot, setSlot] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [formErrors, setFormErrors] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    try {
      const steps = getBookingSteps();
      
      // Validate booking data integrity
      const validation = validateBookingData(steps);
      if (!validation.isValid) {
        console.error('Invalid booking data:', validation.errors);
        nav('/');
        return;
      }

      const barberStep = steps.find(s => s.type === 'barber');
      const serviceList = steps.filter(s => s.type === 'service');
      const datetimeStep = steps.find(s => s.type === 'datetime');

      setBarber(barberStep);
      setServiceSteps(serviceList);
      
      // Use the new date and time format if available, otherwise fallback to datetime
      if (datetimeStep.date && datetimeStep.time) {
        setSlot({
          date: datetimeStep.date,
          time: datetimeStep.time,
          datetime: `${datetimeStep.date}T${datetimeStep.time}:00` // For display purposes
        });
      } else {
        setSlot(new Date(datetimeStep.datetime));
      }
    } catch (error) {
      console.error('Error loading booking data:', error);
      nav('/');
    } finally {
      setLoading(false);
    }
  }, [nav]);

  // Memoize total price calculation
  const totalPrice = useMemo(() => {
    return serviceSteps.reduce((sum, svc) => {
      const price = parseFloat(String(svc.price).replace(/[^0-9.-]+/g, ''));
      return sum + (isNaN(price) ? 0 : price);
    }, 0);
  }, [serviceSteps]);

  // Memoize formatted date and time
  const { dateStr, timeStr } = useMemo(() => {
    if (!slot) return { dateStr: '', timeStr: '' };
    
    // Handle new slot format with separate date and time
    if (slot.date && slot.time) {
      // Create a Date object for formatting
      const dateObj = new Date(`${slot.date}T${slot.time}:00`);
      return {
        dateStr: dateObj.toLocaleDateString(undefined, {
          weekday: 'long', year: 'numeric', month: 'short', day: 'numeric'
        }),
        timeStr: dateObj.toLocaleTimeString(undefined, {
          hour: '2-digit', minute: '2-digit', hour12: true
        })
      };
    }
    
    // Fallback for old slot format (Date object)
    if (slot instanceof Date) {
      return {
        dateStr: slot.toLocaleDateString(undefined, {
          weekday: 'long', year: 'numeric', month: 'short', day: 'numeric'
        }),
        timeStr: slot.toLocaleTimeString(undefined, {
          hour: '2-digit', minute: '2-digit', hour12: true
        })
      };
    }
    
    return { dateStr: '', timeStr: '' };
  }, [slot]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    
    // Clear error for this field when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  }, [formErrors]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    
    // Validate form data
    const validation = validateFormData(form);
    if (!validation.isValid) {
      setFormErrors(validation.errors);
      return;
    }
    
    console.log('Service steps:', serviceSteps);
    console.log('Barber:', barber);
    
    setSubmitting(true);
    try {
      // Prepare booking data matching API expectations
      const bookingData = {
        barber: barber.id, // Use barber ID, not name
        services: serviceSteps.map(s => ({
          id: s.id,
          name: s.name,
          price: s.price,
          duration: s.duration
        })),
        datetime: slot.date && slot.time 
          ? `${slot.date}T${slot.time}:00` // Send as simple datetime string without timezone
          : slot instanceof Date 
            ? slot.toISOString() // Fallback for old Date format
            : slot.datetime || `${new Date().toISOString().split('T')[0]}T00:00:00`, // Final fallback
        customer: {
          name: form.name,
          phone: form.phone,
          email: form.email
        },
        validation: validation.isValid,
        totalPrice: totalPrice
      };
      
      console.log('ConformationPage - Sending booking data:', {
        datetime: bookingData.datetime,
        slot: slot,
        isNewFormat: !!(slot.date && slot.time)
      });
      
      console.log('Sending booking data:', bookingData);
      
      const response = await bookingAPI.createBooking(bookingData);
      
      console.log('Booking confirmed:', response);
      setShowModal(true);
    } catch (error) {
      console.error('Error submitting booking:', error);
      console.error('Error details:', {
        message: error.message,
        status: error.status,
        response: error.response,
        data: error.data
      });
      
      let errorMessage = 'Failed to confirm booking. Please try again.';
      if (error.response && error.response.error) {
        errorMessage = `Booking failed: ${error.response.error}`;
      } else if (error.message) {
        errorMessage = `Booking failed: ${error.message}`;
      }
      
      alert(errorMessage);
    } finally {
      setSubmitting(false);
    }
  }, [form, barber, serviceSteps, slot, totalPrice]);

  const handleFinish = useCallback(() => {
    clearBookingSteps();
    setShowModal(false);
    nav('/');
  }, [nav]);

  const goPrevious = useCallback(() => {
    nav(-1);
  }, [nav]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white" role="status" aria-live="polite">
        <div className="animate-spin rounded-full h-12 sm:h-16 w-12 sm:w-16 border-b-4 border-blue-600" aria-hidden="true"></div>
        <span className="sr-only">Loading booking confirmation...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-start bg-white px-3 sm:px-4 lg:px-6 py-4 sm:py-6 pb-20 sm:pb-24">
      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-6 sm:mb-8 text-center">
        Confirm Your Booking
      </h1>

      {/* Booking Details */}
      <div className="bg-blue-50 border-2 border-blue-200 p-4 sm:p-6 rounded-xl shadow-sm w-full max-w-xs sm:max-w-sm lg:max-w-md mb-6 sm:mb-8 space-y-3 sm:space-y-4">
        <h2 className="text-lg sm:text-xl font-bold text-blue-900 mb-3 sm:mb-4">Booking Details</h2>
        
        <div className="space-y-2 sm:space-y-3">
          <p className="text-gray-900 text-sm sm:text-base">
            <strong>Barber:</strong>{' '}
            <span className="text-blue-700 font-semibold">{barber?.name}</span>
          </p>
          
          <div>
            <p className="text-gray-900 font-bold text-sm sm:text-base mb-2">Services:</p>
            <ul className="space-y-1 text-sm sm:text-base">
              {serviceSteps.map((svc, idx) => (
                <li key={idx} className="bg-white border border-blue-200 p-2 sm:p-3 rounded-lg flex justify-between">
                  <span className="text-gray-900">{svc.name}</span>
                  <span className="text-blue-700 font-semibold">{svc.price}</span>
                </li>
              ))}
            </ul>
          </div>
          
          <p className="text-gray-900 text-sm sm:text-base">
            <strong>Total Price:</strong>{' '}
            <span className="text-green-600 font-bold text-lg">${totalPrice.toFixed(2)}</span>
          </p>
          
          <p className="text-gray-900 text-sm sm:text-base">
            <strong>Date:</strong>{' '}
            <span className="text-blue-700 font-semibold">{dateStr}</span>
          </p>
          
          <p className="text-gray-900 text-sm sm:text-base">
            <strong>Time:</strong>{' '}
            <span className="text-blue-700 font-semibold">{timeStr}</span>
          </p>
        </div>
      </div>

      {/* User Details Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border-2 border-gray-300 p-4 sm:p-6 rounded-xl shadow-sm w-full max-w-xs sm:max-w-sm lg:max-w-md space-y-3 sm:space-y-4"
        noValidate
      >
        <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 sm:mb-4">Your Information</h2>
        
        <div>
          <label htmlFor="name" className="block text-gray-900 font-semibold mb-1 text-sm sm:text-base">Name *</label>
          <input
            id="name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            required
            className={`w-full bg-white text-gray-900 p-2 sm:p-3 rounded-lg border-2 focus:outline-none focus:ring-2 text-sm sm:text-base ${
              formErrors.name ? 'border-red-500 focus:ring-red-300' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-300'
            }`}
            placeholder="Enter your full name"
            aria-describedby={formErrors.name ? "name-error" : undefined}
          />
          {formErrors.name && (
            <p id="name-error" className="text-red-600 text-xs sm:text-sm mt-1" role="alert">{formErrors.name}</p>
          )}
        </div>
        
        <div>
          <label htmlFor="phone" className="block text-gray-900 font-semibold mb-1 text-sm sm:text-base">Phone Number *</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            required
            className={`w-full bg-white text-gray-900 p-2 sm:p-3 rounded-lg border-2 focus:outline-none focus:ring-2 text-sm sm:text-base ${
              formErrors.phone ? 'border-red-500 focus:ring-red-300' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-300'
            }`}
            placeholder="(555) 123-4567"
            aria-describedby={formErrors.phone ? "phone-error" : undefined}
          />
          {formErrors.phone && (
            <p id="phone-error" className="text-red-600 text-xs sm:text-sm mt-1" role="alert">{formErrors.phone}</p>
          )}
        </div>
        
        <div>
          <label htmlFor="email" className="block text-gray-900 font-semibold mb-1 text-sm sm:text-base">Email *</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
            className={`w-full bg-white text-gray-900 p-2 sm:p-3 rounded-lg border-2 focus:outline-none focus:ring-2 text-sm sm:text-base ${
              formErrors.email ? 'border-red-500 focus:ring-red-300' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-300'
            }`}
            placeholder="your.email@example.com"
            aria-describedby={formErrors.email ? "email-error" : undefined}
          />
          {formErrors.email && (
            <p id="email-error" className="text-red-600 text-xs sm:text-sm mt-1" role="alert">{formErrors.email}</p>
          )}
        </div>
      </form>

      {/* Fixed Navigation Buttons */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-gray-300 p-2 sm:p-3 lg:p-4 shadow-lg z-50">
        <div className="max-w-xs sm:max-w-sm md:max-w-4xl lg:max-w-6xl mx-auto flex justify-center space-x-3 sm:space-x-4">
          <button
            onClick={goPrevious}
            className="px-3 sm:px-4 lg:px-6 py-2 sm:py-3 rounded-lg text-sm sm:text-base lg:text-lg font-bold bg-gray-200 text-gray-900 border-2 border-gray-400 hover:bg-gray-300 focus:outline-none focus:ring-4 focus:ring-gray-300 transition-colors"
            aria-label="Go back to calendar selection"
          >
            Previous
          </button>

          <button
            onClick={handleSubmit}
            disabled={submitting}
            className={`px-3 sm:px-4 lg:px-6 py-2 sm:py-3 rounded-lg text-sm sm:text-base lg:text-lg font-bold border-2 transition-all focus:outline-none focus:ring-4 ${
              submitting 
                ? 'bg-gray-300 text-gray-500 border-gray-400 cursor-not-allowed' 
                : 'bg-blue-600 text-white border-blue-800 hover:bg-blue-700 focus:ring-blue-300'
            }`}
            aria-label="Confirm booking"
          >
            {submitting ? 'Confirming...' : 'Confirm Booking'}
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white border-2 border-green-300 p-4 sm:p-6 rounded-xl shadow-xl max-w-xs sm:max-w-sm text-center">
            <div className="text-4xl sm:text-5xl mb-4" aria-hidden="true">✅</div>
            <h3 className="text-xl sm:text-2xl font-bold text-green-700 mb-3 sm:mb-4">Booking Confirmed!</h3>
            <p className="text-gray-900 text-sm sm:text-base mb-4 sm:mb-6">
              Thanks, <span className="font-bold text-blue-700">{form.name}</span>! Your appointment with{' '}
              <span className="font-bold text-blue-700">{barber?.name}</span> for{' '}
              {serviceSteps.map((svc, idx) => (
                <React.Fragment key={idx}>
                  <span className="font-bold text-blue-700">{svc.name}</span>
                  {idx < serviceSteps.length - 1 ? ', ' : ''}
                </React.Fragment>
              ))}{' '}
              on{' '}
              <span className="font-bold text-blue-700">{dateStr}</span> at{' '}
              <span className="font-bold text-blue-700">{timeStr}</span> is now confirmed.
            </p>
            <button
              onClick={handleFinish}
              className="px-4 sm:px-6 py-2 sm:py-3 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 focus:outline-none focus:ring-4 focus:ring-green-300 transition text-sm sm:text-base"
              aria-label="Close confirmation and return to home"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

ConfirmationPage.displayName = 'ConfirmationPage';

export default ConfirmationPage;
