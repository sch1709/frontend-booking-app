import React from 'react';

const LoadingSpinner = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-black">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-yellow-500"></div>
    </div>
  );
};

export default LoadingSpinner;
