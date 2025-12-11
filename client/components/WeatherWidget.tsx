/**
 * @fileoverview Weather widget component displaying current conditions.
 * Fetches weather from API and displays temperature with icon.
 * @module components/WeatherWidget
 */

import { useEffect, useState } from "react";
import { Sun, Cloud, CloudRain, Snowflake, CloudSun, CloudFog } from 'lucide-react';
import { API_BASE_URL, API_ENDPOINTS } from '../config';

/**
 * Weather data from the API.
 * @interface WeatherData
 */
interface WeatherData {
  /** Current temperature. */
  temperature: number;
  /** Weather condition code. */
  weathercode: number;
  /** Location display name. */
  location: string;
}

/**
 * Renders the appropriate weather icon based on weather code.
 * @param {Object} props - Component props.
 * @param {number} props.code - Weather condition code.
 * @param {boolean} [props.compact] - Whether to render in compact mode.
 * @returns {JSX.Element} The weather icon.
 */
const WeatherIcon = ({ code, compact }: { code: number; compact?: boolean }) => {
  const baseClass = compact ? "w-6 h-6" : "w-16 h-16";
  switch (code) {
    case 0:
      return <Sun className={`${baseClass} text-yellow-400`} />;
    case 1:
    case 2:
      return <CloudSun className={`${baseClass} text-gray-400`} />;
    case 3:
      return <Cloud className={`${baseClass} text-gray-500`} />;
    case 45:
    case 48:
      return <CloudFog className={`${baseClass} text-gray-400`} />;
    case 61:
    case 63:
    case 65:
      return <CloudRain className={`${baseClass} text-blue-500`} />;
    case 71:
    case 73:
    case 75:
    case 77:
      return <Snowflake className={`${baseClass} text-blue-200`} />;
    default:
      return <Sun className={`${baseClass} text-yellow-400`} />;
  }
};

// Helper function to detect device locale temperature unit
const getDeviceTemperatureUnit = (): 'C' | 'F' => {
  // Check localStorage first
  const stored = localStorage.getItem('temperatureUnit');
  if (stored === 'C' || stored === 'F') {
    return stored;
  }

  // Auto-detect based on locale
  const locale = navigator.language || 'en-US';
  // US, Bahamas, Cayman Islands, Palau use Fahrenheit
  if (locale.endsWith('-US') || locale === 'en-BS' || locale === 'en-KY' || locale === 'en-PW') {
    return 'F';
  }
  // Most other countries use Celsius
  return 'C';
};

// Convert Celsius to Fahrenheit
const celsiusToFahrenheit = (celsius: number): number => {
  return (celsius * 9/5) + 32;
};

const WeatherWidget = ({ compact = false }: { compact?: boolean }) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unit, setUnit] = useState<'C' | 'F'>(() => getDeviceTemperatureUnit());
  const [location, setLocation] = useState<{ lat: string; lon: string } | null>(null);
  const [locationName, setLocationName] = useState("College Station, TX");
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Fetch weather location from system settings (set by manager)
  useEffect(() => {
    const fetchSystemSettings = async () => {
      try {
        const response = await fetch(API_ENDPOINTS.SYSTEM_SETTINGS.ALL);
        if (response.ok) {
          const settings = await response.json();
          if (settings.weather_lat && settings.weather_lon) {
            setLocation({
              lat: settings.weather_lat,
              lon: settings.weather_lon,
            });
            if (settings.weather_city) {
              setLocationName(settings.weather_city);
            }
          }
        }
      } catch (err) {
        console.error('Failed to fetch system settings for weather:', err);
        // Fall back to default College Station location (handled by weather API)
      } finally {
        setSettingsLoaded(true);
      }
    };

    fetchSystemSettings();
  }, []);

  // Fetch weather data after settings are loaded
  useEffect(() => {
    if (!settingsLoaded) return;

    const fetchWeather = async () => {
      try {
        let url = `${API_BASE_URL}/api/weather`;
        if (location) {
          url += `?lat=${location.lat}&lon=${location.lon}`;
        }

        const response = await fetch(url);
        if (!response.ok) {
          throw new Error("Failed to fetch weather data");
        }
        const data = await response.json();
        setWeather(data);
        // Update location name from API response if not already set
        if (data.location && !location) {
          setLocationName(data.location);
        }
      } catch (err) {
        if (err instanceof Error) {
            setError(err.message);
          } else {
            setError("An unknown error occurred");
          }
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 600000); // Update every 10 minutes

    return () => clearInterval(interval);
  }, [location, settingsLoaded]);

  const handleUnitToggle = () => {
    const newUnit = unit === 'C' ? 'F' : 'C';
    setUnit(newUnit);
    localStorage.setItem('temperatureUnit', newUnit);
  };

  const displayTemp = weather
    ? unit === 'F'
      ? Math.round(celsiusToFahrenheit(weather.temperature))
      : Math.round(weather.temperature)
    : null;

  if (error) {
    return <div className="text-red-500 text-sm">Error: {error}</div>;
  }

  if (!weather) {
    return <div className="text-sm">Loading weather...</div>;
  }

  // Compact (top-bar) variant: smaller icon and condensed text
  if (compact) {
    return (
      <div className="flex items-center gap-3 px-3 py-2 bg-white/10 backdrop-blur-sm rounded-lg">
        <WeatherIcon code={weather.weathercode} compact />
        <div className="flex flex-col leading-tight">
          <button
            onClick={handleUnitToggle}
            className="text-lg font-semibold hover:opacity-80 transition-opacity cursor-pointer"
            title="Click to toggle between Celsius and Fahrenheit"
          >
            {displayTemp}°{unit}
          </button>
          <div className="text-xs text-white/90 flex items-center gap-1">
            <span className="truncate max-w-[160px]">{locationName}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-4 p-4 bg-white/20 backdrop-blur-md rounded-lg shadow-lg">
      <WeatherIcon code={weather.weathercode} />
      <div>
        <button
          onClick={handleUnitToggle}
          className="text-4xl font-bold hover:opacity-80 transition-opacity cursor-pointer"
          title="Click to toggle between Celsius and Fahrenheit"
        >
          {displayTemp}°{unit}
        </button>
        <p className="text-sm flex items-center gap-1">
          {locationName}
        </p>
      </div>
    </div>
  );
};

export default WeatherWidget;
