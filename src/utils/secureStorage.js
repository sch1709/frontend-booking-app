/**
 * Secure storage utility with validation and error handling
 */

const STORAGE_KEY = 'bookingSteps';
const MAX_STORAGE_SIZE = 10000; // 10KB limit

// Simple validation schemas
const schemas = {
  barber: (data) => data && (typeof data.id === 'number' || typeof data.id === 'string') && typeof data.name === 'string',
  service: (data) => data && typeof data.id === 'number' && typeof data.name === 'string' && typeof data.price === 'string',
  datetime: (data) => data && typeof data.datetime === 'string' && !isNaN(new Date(data.datetime).getTime())
};

/**
 * Sanitize string input to prevent XSS
 */
function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[<>]/g, '');
}

/**
 * Recursively sanitize an object
 */
function sanitizeObject(obj) {
  if (typeof obj !== 'object' || obj === null) {
    return typeof obj === 'string' ? sanitizeString(obj) : obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }
  
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    sanitized[sanitizeString(key)] = sanitizeObject(value);
  }
  return sanitized;
}

/**
 * Validate booking step data
 */
function validateStep(step) {
  if (!step || typeof step !== 'object' || !step.type) {
    return false;
  }
  
  const validator = schemas[step.type];
  return validator ? validator(step) : false;
}

/**
 * Get booking steps from storage with validation
 */
export function getBookingSteps() {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    
    // Validate and sanitize each step
    return parsed
      .map(sanitizeObject)
      .filter(validateStep);
  } catch (error) {
    console.error('Error reading booking steps:', error);
    return [];
  }
}

/**
 * Save booking steps to storage with validation
 */
export function saveBookingSteps(steps) {
  try {
    if (!Array.isArray(steps)) {
      throw new Error('Steps must be an array');
    }
    
    // Validate and sanitize steps
    const validSteps = steps
      .map(sanitizeObject)
      .filter(validateStep);
    
    const serialized = JSON.stringify(validSteps);
    
    // Check size limit
    if (serialized.length > MAX_STORAGE_SIZE) {
      throw new Error('Data too large for storage');
    }
    
    sessionStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch (error) {
    console.error('Error saving booking steps:', error);
    return false;
  }
}

/**
 * Clear booking steps from storage
 */
export function clearBookingSteps() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Error clearing booking steps:', error);
    return false;
  }
}

/**
 * Get steps of a specific type
 */
export function getStepsByType(type) {
  const steps = getBookingSteps();
  return steps.filter(step => step.type === type);
}

/**
 * Update steps of a specific type
 */
export function updateStepsByType(type, newSteps) {
  const allSteps = getBookingSteps();
  const otherSteps = allSteps.filter(step => step.type !== type);
  
  const updatedSteps = Array.isArray(newSteps) ? newSteps : [newSteps];
  return saveBookingSteps([...otherSteps, ...updatedSteps]);
}

/**
 * Remove steps of a specific type
 */
export function removeStepsByType(type) {
  const allSteps = getBookingSteps();
  const filteredSteps = allSteps.filter(step => step.type !== type);
  return saveBookingSteps(filteredSteps);
}
