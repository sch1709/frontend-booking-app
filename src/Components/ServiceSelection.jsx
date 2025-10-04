import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getStepsByType, updateStepsByType } from '../utils/secureStorage';
import { serviceAPI } from '../utils/api';

const ServiceSelection = memo(() => {
  const nav = useNavigate();
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState([]);
  const [error, setError] = useState(null);

  // Fetch services from API and load existing selections
  useEffect(() => {
    const loadData = async () => {
      try {
        // Get selected barber from storage first
        const barberSteps = getStepsByType('barber');
        console.log('Debug - Retrieved barber steps:', barberSteps);
        console.log('Debug - All booking steps:', JSON.parse(sessionStorage.getItem('bookingSteps') || '[]'));
        
        const selectedBarberId = barberSteps.length > 0 ? barberSteps[0].id : null;
        console.log('Debug - Selected barber ID:', selectedBarberId);
        console.log('Debug - Barber ID type:', typeof selectedBarberId);
        
        if (!selectedBarberId) {
          console.log('Debug - No barber found in storage, checking raw storage...');
          const rawStorage = sessionStorage.getItem('bookingSteps');
          console.log('Debug - Raw storage:', rawStorage);
          
          setError('No barber selected. Please go back and select a barber first.');
          setLoading(false);
          return;
        }

        // For now, let's fetch all available services since the API endpoint was reverted
        // Later we can implement proper filtering
        const servicesData = await serviceAPI.getBarberServices(selectedBarberId);
        console.log('Fetched barber services:', servicesData);
        console.log('Service durations from API:', servicesData.map(s => ({ name: s.name, duration: s.duration, type: typeof s.duration })));
        
        // Transform data to match expected format
        const transformedServices = servicesData.map(service => ({
          id: service.id,
          name: service.name,
          description: service.description,
          price: `$${service.price}`, // Add $ prefix if not present
          duration: typeof service.duration === 'number' ? `${service.duration} mins` : service.duration,
        }));
        
        console.log('Transformed services:', transformedServices);
        console.log('Transformed service durations:', transformedServices.map(s => ({ name: s.name, duration: s.duration, type: typeof s.duration })));
        setServices(transformedServices);

        // Load existing service selections from secure storage
        const serviceSteps = getStepsByType('service');
        const selectedIds = serviceSteps.map(s => s.id);
        setSelected(selectedIds);
      } catch (error) {
        console.error('Error loading services:', error);
        setError('Failed to load services. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Memoize selected services to prevent unnecessary recalculations
  const selectedServices = useMemo(() => {
    return selected.map(id => services.find(s => s.id === id)).filter(Boolean);
  }, [selected]);

  // Update storage whenever selection changes
  useEffect(() => {
    if (!loading) {
      try {
        const serviceSteps = selectedServices.map(svc => ({
          type: 'service',
          id: svc.id,
          name: svc.name,
          price: svc.price,
          duration: svc.duration,
          description: svc.description,
        }));
        console.log('Saving services:', serviceSteps);
        updateStepsByType('service', serviceSteps);
        
        // Debug: Verify what was actually saved
        const savedServices = getStepsByType('service');
        console.log('Verified saved services:', savedServices);
      } catch (error) {
        console.error('Error saving service selection:', error);
      }
    }
  }, [selectedServices, loading]);

  const toggleService = useCallback((id) => {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  }, []);

  const removeService = useCallback((id) => {
    setSelected(prev => prev.filter(x => x !== id));
  }, []);

  const goNext = useCallback(() => {
    nav('/page-3');
  }, [nav]);

  const goPrevious = useCallback(() => {
    nav('/');
  }, [nav]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white" role="status" aria-live="polite">
        <div className="animate-spin rounded-full h-12 sm:h-16 w-12 sm:w-16 border-b-4 border-blue-600" aria-hidden="true"></div>
        <span className="sr-only">Loading services...</span>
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

  if (services.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-700 mb-4">No Services Available</h2>
          <p className="text-gray-600 mb-6">The selected barber has not configured any services yet. Please try selecting a different barber.</p>
          <button
            onClick={goPrevious}
            className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 focus:outline-none focus:ring-4 focus:ring-gray-300"
          >
            Select Different Barber
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-start bg-white px-3 sm:px-4 lg:px-6 py-4 sm:py-6 pb-20 sm:pb-24">
      <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-6 sm:mb-8 text-gray-900 text-center">
        Pick Your Services
      </h1>

      {/* Services Grid */}
      <div className="w-full max-w-xs sm:max-w-2xl lg:max-w-4xl xl:max-w-6xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
        {services.map((service) => (
          <ServiceCard
            key={service.id}
            service={service}
            isSelected={selected.includes(service.id)}
            onToggle={toggleService}
          />
        ))}
      </div>

      {/* Selected Services List */}
      {selectedServices.length > 0 && (
        <SelectedServicesList
          services={selectedServices}
          onRemove={removeService}
        />
      )}

      {/* Fixed Navigation Buttons */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-gray-300 p-2 sm:p-3 lg:p-4 shadow-lg z-50">
        <div className="max-w-xs sm:max-w-sm md:max-w-4xl lg:max-w-6xl mx-auto flex justify-center space-x-3 sm:space-x-4">
          <button
            onClick={goPrevious}
            className="px-3 sm:px-4 lg:px-6 py-2 sm:py-3 rounded-lg text-sm sm:text-base lg:text-lg font-bold bg-gray-200 text-gray-900 border-2 border-gray-400 hover:bg-gray-300 focus:outline-none focus:ring-4 focus:ring-gray-300 transition-colors"
            aria-label="Go back to barber selection"
          >
            Previous
          </button>

          <button
            onClick={goNext}
            disabled={selected.length === 0}
            className="px-3 sm:px-4 lg:px-6 py-2 sm:py-3 rounded-lg text-sm sm:text-base lg:text-lg font-bold border-2 transition-all focus:outline-none focus:ring-4 disabled:opacity-50 disabled:cursor-not-allowed bg-blue-600 text-white border-blue-800 hover:bg-blue-700 focus:ring-blue-300"
            aria-label="Continue to calendar selection"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
});

// Memoized service card component
const ServiceCard = memo(({ service, isSelected, onToggle }) => {
  const handleClick = useCallback(() => {
    onToggle(service.id);
  }, [service.id, onToggle]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle(service.id);
    }
  }, [service.id, onToggle]);

  return (
    <div
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-pressed={isSelected}
      aria-label={`${isSelected ? 'Deselect' : 'Select'} ${service.name} service for ${service.price}`}
      className={`p-3 sm:p-4 lg:p-6 border-2 rounded-xl shadow-sm cursor-pointer transition focus:outline-none focus:ring-4 flex flex-col justify-between
        ${isSelected
          ? 'bg-blue-100 border-blue-600 text-blue-900 focus:ring-blue-300'
          : 'bg-white border-gray-300 text-gray-900 hover:bg-blue-50 hover:border-blue-300 focus:ring-blue-300'}`}
    >
      <div>
        <div className="flex justify-between items-start mb-2 sm:mb-3">
          <h3 className="text-base sm:text-lg lg:text-xl font-bold flex-1 pr-2">{service.name}</h3>
          {isSelected && (
            <div className="text-blue-600 text-lg sm:text-xl" aria-hidden="true">
              ✓
            </div>
          )}
        </div>
        <p className="text-xs sm:text-sm lg:text-base text-gray-700 mb-3 sm:mb-4 line-clamp-3">{service.description}</p>
      </div>
      <div className="flex justify-between font-bold text-sm sm:text-base">
        <span className="text-green-600">{service.price}</span>
        <span className="text-blue-600">{service.duration}</span>
      </div>
    </div>
  );
});

// Memoized selected services list component
const SelectedServicesList = memo(({ services, onRemove }) => {
  return (
    <div className="w-full max-w-xs sm:max-w-sm lg:max-w-lg mb-6 sm:mb-8">
      <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-3 sm:mb-4">
        Your Selection ({services.length})
      </h2>
      <ul className="space-y-2 sm:space-y-3">
        {services.map((service) => (
          <li
            key={service.id}
            className="flex justify-between items-center bg-gray-50 border border-gray-200 p-3 sm:p-4 rounded-lg"
          >
            <div className="flex-1 pr-3">
              <span className="font-medium text-sm sm:text-base text-gray-900">{service.name}</span>
              <div className="flex justify-between text-xs sm:text-sm text-gray-600 mt-1">
                <span>{service.price}</span>
                <span>{service.duration}</span>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRemove(service.id);
              }}
              className="px-2 sm:px-3 py-1 sm:py-1.5 bg-red-100 text-red-700 border border-red-300 rounded hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-red-300 text-xs sm:text-sm font-medium transition-colors"
              aria-label={`Remove ${service.name} from selection`}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
});

ServiceCard.displayName = 'ServiceCard';
SelectedServicesList.displayName = 'SelectedServicesList';
ServiceSelection.displayName = 'ServiceSelection';

export default ServiceSelection;
