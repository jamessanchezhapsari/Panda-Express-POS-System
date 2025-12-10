/**
 * @fileoverview Environment configuration module.
 * Centralizes all environment variables and configuration settings.
 * @module env
 */

/**
 * Application environment configuration object.
 * Contains all environment variables with defaults for development.
 * @constant
 * @type {Object}
 * @property {number} PORT - Server port number (default: 8080).
 * @property {string} DATABASE_URL - PostgreSQL connection string.
 * @property {string} AUTH_SECRET - Secret key for JWT token signing.
 * @property {string} COOKIE_NAME - Name of the session cookie.
 * @property {boolean} COOKIE_SECURE - Whether cookies should be secure (HTTPS only).
 * @property {string[]} FRONTEND_ORIGINS - Allowed CORS origins for frontend.
 * @property {boolean} DB_SSL - Whether to use SSL for database connections.
 */
export const ENV = {
  PORT: Number(process.env.PORT || 8080),
  DATABASE_URL: process.env.DATABASE_URL || "",
  AUTH_SECRET: process.env.AUTH_SECRET || "dev-secret-change-me",
  COOKIE_NAME: "session",
  COOKIE_SECURE: process.env.NODE_ENV === "production",
  // Note: Cookie domain doesn't work on public suffix domains like onrender.com
  // We support Authorization header with Bearer token as primary auth method
  FRONTEND_ORIGINS: (
    process.env.FRONTEND_ORIGINS || "http://localhost:5173"
  ).split(","),
  DB_SSL: String(process.env.DB_SSL || "false") === "true",
} as const;
