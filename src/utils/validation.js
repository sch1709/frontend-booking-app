/**
 * Input validation utilities
 */

/**
 * Validate email format
 */
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 254;
}

/**
 * Validate phone number (flexible format)
 */
export function isValidPhone(phone) {
  // Remove all non-digit characters
  const digitsOnly = phone.replace(/\D/g, '');
  // Check if it's a reasonable length (10-15 digits)
  return digitsOnly.length >= 10 && digitsOnly.length <= 15;
}

/**
 * Validate name (only letters, spaces, hyphens, apostrophes)
 */
export function isValidName(name) {
  const nameRegex = /^[a-zA-Z\s\-']+$/;
  return nameRegex.test(name) && name.trim().length >= 2 && name.length <= 50;
}

/**
 * Sanitize user input to prevent XSS
 */
export function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocols
    .replace(/on\w+=/gi, ''); // Remove event handlers
}

/**
 * Validate and sanitize form data
 */
export function validateFormData(formData) {
  const errors = {};
  const sanitized = {};

  // Validate name
  const name = sanitizeInput(formData.name || '');
  if (!name) {
    errors.name = 'Name is required';
  } else if (!isValidName(name)) {
    errors.name = 'Name can only contain letters, spaces, hyphens, and apostrophes';
  } else {
    sanitized.name = name;
  }

  // Validate email
  const email = sanitizeInput(formData.email || '');
  if (!email) {
    errors.email = 'Email is required';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address';
  } else {
    sanitized.email = email.toLowerCase();
  }

  // Validate phone
  const phone = sanitizeInput(formData.phone || '');
  if (!phone) {
    errors.phone = 'Phone number is required';
  } else if (!isValidPhone(phone)) {
    errors.phone = 'Please enter a valid phone number';
  } else {
    sanitized.phone = phone;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized
  };
}

/**
 * Validate booking data integrity
 */
export function validateBookingData(bookingSteps) {
  const errors = [];
  
  const barberStep = bookingSteps.find(s => s.type === 'barber');
  const serviceSteps = bookingSteps.filter(s => s.type === 'service');
  const datetimeStep = bookingSteps.find(s => s.type === 'datetime');
  
  if (!barberStep) {
    errors.push('Please select a barber');
  }
  
  if (serviceSteps.length === 0) {
    errors.push('Please select at least one service');
  }
  
  if (!datetimeStep) {
    errors.push('Please select a date and time');
  } else {
    const appointmentDate = new Date(datetimeStep.datetime);
    const now = new Date();
    
    if (appointmentDate <= now) {
      errors.push('Appointment time must be in the future');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}
