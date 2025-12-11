import { Platform } from 'react-native';

/**
 * Mobile apps cannot talk to `localhost` on your computer.
 * Set EXPO_PUBLIC_API_URL to your backend URL in a `.env` file:
 *
 *   EXPO_PUBLIC_API_URL=http://192.168.1.10:8080
 *
 * (replace 192.168.1.10 with your computer's local IP address)
 */
const envBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

const defaultBaseUrl =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:8080' // Android emulator loopback
    : 'http://localhost:8080';

export const API_BASE_URL = envBaseUrl && envBaseUrl.length > 0 ? envBaseUrl : defaultBaseUrl;

export const API_ENDPOINTS = {
  WEATHER: '/api/weather',
  QR_CLAIM: '/api/customer/qr-login/claim',
} as const;

