import { useEffect, useState } from "react";
import { Sun, Cloud, CloudRain, Snowflake, CloudSun, CloudFog, MapPin } from 'lucide-react';

interface WeatherData {
  temperature: number;
  weathercode: number;
  location: string;
}

const WeatherIcon = ({ code }: { code: number }) => {
  switch (code) {
    case 0:
      return <Sun className="w-16 h-16 text-yellow-400" />;
    case 1:
    case 2:
      return <CloudSun className="w-16 h-16 text-gray-400" />;
    case 3:
      return <Cloud className="w-16 h-16 text-gray-500" />;
    case 45:
    case 48:
        return <CloudFog className="w-16 h-16 text-gray-400" />;
    case 61:
    case 63:
    case 65:
      return <CloudRain className="w-16 h-16 text-blue-500" />;
    case 71:
    case 73:
    case 75:
    case 77:
      return <Snowflake className="w-16 h-16 text-blue-200" />;
    default:
      return <Sun className="w-16 h-16 text-yellow-400" />;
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

const BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:8080";

const WeatherWidget = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unit, setUnit] = useState<'C' | 'F'>(() => getDeviceTemperatureUnit());
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [useDeviceLocation, setUseDeviceLocation] = useState<boolean | null>(null);
  const [locationName, setLocationName] = useState("College Station, TX");

  // Get device location once if enabled
  useEffect(() => {
    const useDeviceLoc = localStorage.getItem('useDeviceLocation');
    if (useDeviceLoc === 'true') {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            setLocation({ lat: latitude, lon: longitude });
            setLocationName(`${latitude.toFixed(2)}, ${longitude.toFixed(2)}`);
          },
          (error) => {
            console.error('Geolocation error:', error);
            // Fall back to College Station if geolocation fails
            setUseDeviceLocation(false);
            localStorage.setItem('useDeviceLocation', 'false');
          }
        );
      }
    }
  }, []);

  // Fetch weather data
  useEffect(() => {
    const fetchWeather = async () => {
      try {
        let url = `${BASE_URL}/api/weather`;
        if (location) {
          url += `?lat=${location.lat}&lon=${location.lon}`;
        }
        
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error("Failed to fetch weather data");
        }
        const data = await response.json();
        setWeather(data);
        // Update location name from API response
        if (data.location) {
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
  }, [location]);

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
          {useDeviceLocation && <MapPin className="w-3 h-3" />}
          {locationName}
        </p>
      </div>
    </div>
  );
};

export default WeatherWidget;
