import axios from 'axios';
import { API_BASE_URL } from '@/constants/api';

console.log('[API] Using base URL:', API_BASE_URL);

let authToken: string | null = null;

export function setApiAuthToken(token: string | null) {
  authToken = token;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${authToken}`,
    };
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Normalise network errors so the UI can show a friendly message
    if (error.code === 'ECONNABORTED' || error.message === 'Network Error') {
      error.message =
        'Unable to reach the Panda API. Check that your computer and phone are on the same WiFi and that EXPO_PUBLIC_API_URL is set to your computer IP.';
    }
    return Promise.reject(error);
  }
);

