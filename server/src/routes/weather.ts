/**
 * @fileoverview Weather API routes using Open-Meteo.
 * Provides current weather data with location reverse geocoding.
 * @module routes/weather
 */

import { Router } from "express";
import fetch from "node-fetch";

const r = Router();

/**
 * WMO Weather interpretation codes mapped to simple conditions.
 * @constant
 * @type {Object.<number, string>}
 */
const WEATHER_CODES: { [key: number]: string } = {
  0: "Sunny",
  1: "Cloudy",
  2: "Cloudy",
  3: "Cloudy",
  45: "Cloudy",
  48: "Cloudy",
  51: "Rain",
  53: "Rain",
  55: "Rain",
  56: "Rain",
  57: "Rain",
  61: "Rain",
  63: "Rain",
  65: "Rain",
  66: "Rain",
  67: "Rain",
  71: "Snow",
  73: "Snow",
  75: "Snow",
  77: "Snow",
  80: "Rain",
  81: "Rain",
  82: "Rain",
  85: "Snow",
  86: "Snow",
  95: "Thunderstorm",
  96: "Thunderstorm",
  99: "Thunderstorm",
};

/**
 * GET /api/weather
 * Retrieves current weather data for the specified coordinates.
 * Defaults to College Station, TX if no coordinates provided.
 *
 * @route GET /
 * @param {string} [req.query.lat='30.6280'] - Latitude coordinate.
 * @param {string} [req.query.lon='-96.3344'] - Longitude coordinate.
 * @returns {Object} 200 - Weather data with weathercode, condition, temperature, location.
 * @returns {Object} 500 - Failed to fetch weather data.
 */
r.get("/", async (req, res) => {
  const lat = (req.query.lat as string) || "30.6280"; // Default to College Station, TX
  const lon = (req.query.lon as string) || "-96.3344";

  try {
    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
    );
    const weatherData = (await weatherResponse.json()) as any;

    if (!weatherData.current_weather) {
      throw new Error("Could not fetch current weather");
    }

    const weatherCode = weatherData.current_weather.weathercode;
    const condition = WEATHER_CODES[weatherCode] || "Sunny"; // Default to Sunny if code is unknown

    // Reverse geocode coordinates to get city name
    let locationName = "College Station, TX";
    if (lat !== "30.6280" || lon !== "-96.3344") {
      try {
        const geoResponse = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
        );
        const geoData = (await geoResponse.json()) as any;

        if (geoData.address) {
          // Try to get city, town, or village name
          const city =
            geoData.address.city ||
            geoData.address.town ||
            geoData.address.village ||
            geoData.address.county;
          const state = geoData.address.state;
          locationName = state ? `${city}, ${state}` : city || locationName;
        }
      } catch (geoError) {
        console.error("Geolocation error:", geoError);
        // Fall back to coordinates if reverse geocoding fails
        locationName = `${parseFloat(lat).toFixed(2)}, ${parseFloat(
          lon
        ).toFixed(2)}`;
      }
    }

    res.json({
      weathercode: weatherCode,
      condition,
      temperature: weatherData.current_weather.temperature,
      location: locationName,
    });
  } catch (error) {
    console.error("Error fetching weather data:", error);
    res.status(500).json({ error: "Failed to fetch weather data" });
  }
});

export default r;
