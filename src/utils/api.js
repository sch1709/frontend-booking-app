/**
 * API utility functions for frontend-backend communication
 */

// Use environment variable for API base URL, with different configurations for dev and production
const isDevelopment = import.meta.env.DEV;
const API_BASE_URL = isDevelopment 
  ? '/api' // Use proxy in development
  : (import.meta.env.VITE_API_BASE_URL || 'https://backend-booking-app-production.up.railway.app/api');

/**
 * Make HTTP request with error handling
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  console.log('API Request Debug:', {
    endpoint,
    url,
    method: options.method || 'GET',
    hasBody: !!options.body
  });
  
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  try {
    console.log('Making request to:', url);
    const response = await fetch(url, config);
    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers);
    
    const contentType = response.headers.get('content-type');
    console.log('Content-Type:', contentType);
    
    if (!contentType || !contentType.includes('application/json')) {
      const textResponse = await response.text();
      console.log('Non-JSON response:', textResponse.substring(0, 200));
      throw new Error(`Expected JSON response but got: ${contentType}. Response: ${textResponse.substring(0, 100)}...`);
    }
    
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `HTTP error! status: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
}

/**
 * User-related API calls
 */
export const userAPI = {
  // Get all users (barbers)
  getAllUsers: async () => {
    const response = await apiRequest('/users');
    return response.data || [];
  },

  // Get user by ID
  getUserById: async (id) => {
    const response = await apiRequest(`/users/${id}`);
    return response.data;
  },
};

/**
 * Service-related API calls
 */
export const serviceAPI = {
  // Get all available services
  getAllServices: async () => {
    const response = await apiRequest('/services');
    return response.data || [];
  },

  // Get available services (from my_services - services that barbers have selected)
  getAvailableServices: async () => {
    const response = await apiRequest('/services');
    return response.data || [];
  },

  // Get services for a specific barber
  getBarberServices: async (barberId) => {
    const response = await apiRequest(`/my-services/barber/${barberId}`);
    return response.data || [];
  },

  // Get user's selected services (requires authentication)
  getUserServices: async (token) => {
    const response = await apiRequest('/my-services', {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return response.data || [];
  },
};

/**
 * Booking-related API calls
 */
export const bookingAPI = {
  // Create a new booking
  createBooking: async (bookingData) => {
    const response = await apiRequest('/orders', {
      method: 'POST',
      body: JSON.stringify(bookingData),
    });
    return response.data;
  },

  // Get all bookings (requires authentication)
  getAllBookings: async (token) => {
    const response = await apiRequest('/orders', {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return response.data || [];
  },

  // Get bookings by date (requires authentication)
  getBookingsByDate: async (date, token) => {
    const response = await apiRequest(`/orders/${date}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return response.data || [];
  },

  // Get booking availability (public for calendar display)
  getBookingAvailability: async () => {
    const response = await apiRequest('/orders/availability');
    return response.data || [];
  },
};

/**
 * Authentication API calls
 */
export const authAPI = {
  // Login
  login: async (credentials) => {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    return response;
  },

  // Register
  register: async (userData) => {
    const response = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return response;
  },
};

/**
 * Customer API calls
 */
export const customerAPI = {
  // Create customer
  createCustomer: async (customerData) => {
    const response = await apiRequest('/customers', {
      method: 'POST',
      body: JSON.stringify(customerData),
    });
    return response.data;
  },
};
