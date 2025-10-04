import React, { memo } from 'react';

const BusinessHoursInfo = memo(() => {
  return (
    <div 
      className="bg-blue-50 border-2 border-blue-200 rounded-lg p-3 sm:p-4 lg:p-6 mb-4 sm:mb-6 lg:mb-8" 
      role="region" 
      aria-labelledby="booking-info-title"
    >
      {/* <h2 
        id="booking-info-title" 
        className="text-base sm:text-lg lg:text-xl font-bold text-blue-900 mb-3 sm:mb-4 flex items-center"
      >
        <span className="mr-2" aria-hidden="true">ℹ️</span>
        Booking Information
      </h2> */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 lg:gap-6 text-gray-900">
        <div>
          <h3 className="font-bold text-blue-800 mb-2 sm:mb-3 text-sm sm:text-base lg:text-lg">Business Hours</h3>
          <ul className="space-y-1 sm:space-y-2 text-xs sm:text-sm lg:text-base">
            <li className="flex items-center">
              <span className="mr-2 text-xs sm:text-sm" aria-hidden="true">📅</span>
              <span>Monday - Saturday</span>
            </li>
            <li className="flex items-center">
              <span className="mr-2 text-xs sm:text-sm" aria-hidden="true">🕘</span>
              <span>9:00 AM - 8:00 PM</span>
            </li>
            <li className="flex items-center">
              <span className="mr-2 text-xs sm:text-sm" aria-hidden="true">❌</span>
              <span>Closed Sundays</span>
            </li>
          </ul>
        </div>
        {/* <div>
          <h3 className="font-bold text-blue-800 mb-2 sm:mb-3 text-sm sm:text-base lg:text-lg">Booking Policy</h3>
          <ul className="space-y-1 sm:space-y-2 text-xs sm:text-sm lg:text-base">
            <li className="flex items-center">
              <span className="mr-2 text-xs sm:text-sm" aria-hidden="true">📆</span>
              <span>Book up to 1 week ahead</span>
            </li>
            <li className="flex items-center">
              <span className="mr-2 text-xs sm:text-sm" aria-hidden="true">⏰</span>
              <span>Minimum 1 hour advance booking</span>
            </li>
            <li className="flex items-center">
              <span className="mr-2 text-xs sm:text-sm" aria-hidden="true">🕘</span>
              <span>15-minute time slots</span>
            </li>
            <li className="flex items-center">
              <span className="mr-2 text-xs sm:text-sm" aria-hidden="true">🔄</span>
              <span>5-minute buffer between appointments</span>
            </li>
          </ul>
        </div> */}
      </div>
    </div>
  );
});

BusinessHoursInfo.displayName = 'BusinessHoursInfo';

export default BusinessHoursInfo;
