import axios from 'axios';
import { toast } from 'react-hot-toast'; // Assuming react-hot-toast or similar

const apiClient = axios.create({
  baseURL: process.env.VITE_API_URL || '/api',
  timeout: 10000,
});

apiClient.interceptors.request.use(
  (config) => {
    // Add token if needed
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => {
    // Standard response structure { success: true, data: {}, message: "" }
    return response.data;
  },
  (error) => {
    if (!error.response) {
      toast.error('Network error. Please check your connection.');
      return Promise.reject(error);
    }

    const { status, data, config } = error.response;
    const message = data?.message || 'An unexpected error occurred';
    const isIdempotent = config.method === 'get';

    // Handle specific status codes
    switch (status) {
      case 400:
        if (data?.errors?.length > 0) {
          // It's a validation error with multiple fields
          data.errors.forEach(err => toast.error(`${err.field}: ${err.message}`));
        } else {
          toast.error(message);
        }
        break;
      case 401:
        toast.error('Session expired. Please login again.');
        localStorage.removeItem('token');
        window.location.href = '/login'; // Redirect to login
        break;
      case 403:
        toast.error('Access denied.');
        window.location.href = '/forbidden'; // Optional redirect to 403 page
        break;
      case 404:
        toast.error(message || 'Resource not found.');
        break;
      case 409:
        toast.error(message || 'Conflict detected.');
        break;
      case 429:
        toast.error('Too many requests. Please slow down.');
        break;
      case 500:
      default:
        toast.error('Internal Server Error. Please try again later.');
        break;
    }

    // Smart Retry Strategy (only for idempotent GET requests)
    if (isIdempotent && (!config._retryCount || config._retryCount < 2) && (status >= 500 || status === 429)) {
      config._retryCount = config._retryCount || 0;
      config._retryCount += 1;
      // Exponential backoff or simple delay could be added here
      return apiClient(config);
    }

    return Promise.reject(error);
  }
);

export default apiClient;
