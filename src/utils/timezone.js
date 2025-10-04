/**
 * Timezone utility functions for Ontario, Canada (Eastern Time)
 */

/**
 * Convert a local date/time selection to a consistent format for storage
 * This keeps the local date/time as selected by the user
 * @param {Date} date - Selected date
 * @param {string} time - Selected time in HH:mm format
 * @returns {string} - ISO string representing the local date/time
 */
export function createEasternDateTime(date, time) {
  if (!date || !time) return null;
  
  // Parse the time
  const [hours, minutes] = time.split(':').map(Number);
  
  // Create the date with selected time in local timezone
  const localDateTime = new Date(date);
  localDateTime.setHours(hours, minutes, 0, 0);
  
  // Return as ISO string but treat it as local time (not UTC)
  // We'll store the user's intended local time
  return localDateTime.toISOString();
}

/**
 * Parse a datetime string and treat it as local time
 * @param {string} dateTimeString - ISO string 
 * @returns {Date} - Date object in local time
 */
export function parseEasternTime(dateTimeString) {
  if (!dateTimeString) return null;
  
  // Parse the datetime but interpret it as local time, not UTC
  const date = new Date(dateTimeString);
  
  // If the string ends with Z (UTC), we need to adjust it to local time
  if (dateTimeString.endsWith('Z')) {
    // Remove the timezone offset to get the local interpretation
    const offset = date.getTimezoneOffset() * 60000; // offset in milliseconds
    return new Date(date.getTime() + offset);
  }
  
  return date;
}
