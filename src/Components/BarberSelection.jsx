import { useState, useEffect, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getStepsByType, updateStepsByType, removeStepsByType } from '../utils/secureStorage';
import { userAPI } from '../utils/api';
import akoulImg from '../assets/Akoul.png';
import tetianaImg from '../assets/Tetiana.png';

// Default images for fallback
const defaultImages = {
  'Abdallah Akoul': akoulImg,
  'Tetiana Yashchenko': tetianaImg,
};

const BarberSelection = memo(() => {
  const nav = useNavigate();
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [loading, setLoading] = useState(true);
  const [barbers, setBarbers] = useState([]);
  const [error, setError] = useState(null);

  // Fetch barbers from API and initialize selectedBarber from storage
  useEffect(() => {
    const loadData = async () => {
      try {
        // Fetch barbers from API
        const barbersData = await userAPI.getAllUsers();
        console.log('Fetched barbers:', barbersData);
        
        // Transform data and add default images
        const transformedBarbers = barbersData.map(user => ({
          id: user.id,
          name: `${user.first_name} ${user.last_name}`,
          img: defaultImages[`${user.first_name} ${user.last_name}`] || akoulImg, // fallback image
          email: user.email
        }));
        
        setBarbers(transformedBarbers);

        // Load previously selected barber from storage
        const barberSteps = getStepsByType('barber');
        if (barberSteps.length > 0) {
          setSelectedBarber(barberSteps[0].id);
        }
      } catch (error) {
        console.error('Error loading barbers:', error);
        setError('Failed to load barbers. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const toggleBarber = useCallback((barber) => {
    try {
      console.log('Debug - Toggling barber:', barber);
      console.log('Debug - Barber ID type:', typeof barber.id);
      
      if (selectedBarber === barber.id) {
        // Unselect: remove barber step
        removeStepsByType('barber');
        setSelectedBarber(null);
      } else {
        // Select: update barber step
        const barberStep = { 
          type: 'barber', 
          id: barber.id, 
          name: barber.name 
        };
        console.log('Debug - Saving barber step:', barberStep);
        const saveResult = updateStepsByType('barber', barberStep);
        console.log('Debug - Save result:', saveResult);
        setSelectedBarber(barber.id);
        
        // Verify what was actually saved
        setTimeout(() => {
          const savedSteps = getStepsByType('barber');
          console.log('Debug - Verified saved barber steps:', savedSteps);
        }, 100);
      }
    } catch (error) {
      console.error('Error updating barber selection:', error);
    }
  }, [selectedBarber]);

  const goNext = useCallback(() => {
    if (selectedBarber) {
      nav('/page-2');
    }
  }, [selectedBarber, nav]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white" role="status" aria-live="polite">
        <div className="animate-spin rounded-full h-12 sm:h-16 w-12 sm:w-16 border-b-4 border-blue-600" aria-hidden="true"></div>
        <span className="sr-only">Loading barber selection...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-700 mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-300"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (barbers.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-700 mb-4">No Barbers Available</h2>
          <p className="text-gray-600">Please check back later.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-3 sm:px-4 lg:px-6 py-4 sm:py-6">
      <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-6 sm:mb-8 text-gray-900 text-center">
        Select Your Barber
      </h1>
      <ul className="w-full max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg space-y-4 sm:space-y-6 lg:space-y-8">
        {barbers.map((b) => (
          <BarberCard
            key={b.id}
            barber={b}
            isSelected={selectedBarber === b.id}
            onToggle={toggleBarber}
          />
        ))}
      </ul>

      <button
        onClick={goNext}
        disabled={!selectedBarber}
        aria-label="Continue to service selection"
        className={`mt-6 sm:mt-8 lg:mt-10 px-4 sm:px-6 lg:px-8 py-2 sm:py-3 rounded-lg text-sm sm:text-base lg:text-lg font-bold transition focus:outline-none focus:ring-4 
          ${selectedBarber 
            ? 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-300' 
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
      >
        Next
      </button>
    </div>
  );
});

// Memoized barber card component to prevent unnecessary re-renders
const BarberCard = memo(({ barber, isSelected, onToggle }) => {
  const handleClick = useCallback(() => {
    onToggle(barber);
  }, [barber, onToggle]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle(barber);
    }
  }, [barber, onToggle]);

  return (
    <li
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-pressed={isSelected}
      aria-label={`Select ${barber.name} as your barber`}
      className={`flex items-center space-x-3 sm:space-x-4 lg:space-x-6 p-3 sm:p-4 lg:p-6 border-2 rounded-xl shadow-sm cursor-pointer transition focus:outline-none focus:ring-4 
        ${isSelected 
          ? 'bg-blue-100 border-blue-600 text-blue-900 focus:ring-blue-300' 
          : 'bg-white border-gray-300 text-gray-900 hover:bg-blue-50 hover:border-blue-300 focus:ring-blue-300'}`}
    >
      <img
        src={barber.img}
        alt={`${barber.name} - Professional Barber`}
        className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-full object-cover border-2 border-blue-300"
        loading="lazy"
      />
      <span className="flex-1 text-lg sm:text-xl lg:text-2xl font-bold">
        {barber.name}
      </span>
      {isSelected && (
        <div className="text-blue-600 text-xl sm:text-2xl" aria-hidden="true">
          ✓
        </div>
      )}
    </li>
  );
});

BarberCard.displayName = 'BarberCard';
BarberSelection.displayName = 'BarberSelection';

export default BarberSelection;
