import { Pool } from "pg";
import { ENV } from "./env";

export const pool = new Pool({
  connectionString: ENV.DATABASE_URL,
  ssl: ENV.DB_SSL ? { rejectUnauthorized: false } : undefined,
});

export default pool;
