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
