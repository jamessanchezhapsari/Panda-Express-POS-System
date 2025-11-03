import { Pool } from "pg";
import { ENV } from "./env.js";

export const pool = new Pool({
  connectionString: ENV.DATABASE_URL,
  ssl: ENV.DB_SSL ? { rejectUnauthorized: false } : undefined,
});

export default pool;
