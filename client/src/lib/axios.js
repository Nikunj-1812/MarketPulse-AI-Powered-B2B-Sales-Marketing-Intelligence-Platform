import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'MarketPulseClient',
  },
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const apiErr = error.response?.data?.error;
    const normalized = new Error(
      apiErr?.message ||
        error.response?.data?.message ||
        error.message ||
        'An unexpected network error occurred.'
    );
    normalized.status = error.response?.status ?? 0;
    normalized.code = apiErr?.code || 'NETWORK_ERROR';
    normalized.details = apiErr?.details || null;
    return Promise.reject(normalized);
  }
);
