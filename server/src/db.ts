import { Pool } from "pg";
import { ENV } from "./env.js";

console.log("\nDatabase Configuration:");
console.log(
  "Connection String:",
  ENV.DATABASE_URL ? `${ENV.DATABASE_URL.substring(0, 20)}...` : "NOT SET"
);
console.log("SSL Enabled:", ENV.DB_SSL);

export const pool = new Pool({
  connectionString: ENV.DATABASE_URL,
  ssl: ENV.DB_SSL ? { rejectUnauthorized: false } : undefined,
});

// Log successful connections
pool.on("connect", (client) => {
  console.log("[DB] New database connection established");
});

// Log connection errors
pool.on("error", (err, client) => {
  console.error("[DB] Unexpected error on idle client:", err);
});

// Log when connections are removed
pool.on("remove", (client) => {
  console.log("[DB] Database connection removed from pool");
});

// Test database connection on startup
pool.query("SELECT NOW()", (err, res) => {
  if (err) {
    console.error("[DB] Initial connection test FAILED:", err.message);
  } else {
    console.log("[DB] Initial connection test successful");
    console.log("[DB] Server time:", res.rows[0].now);
  }
});

// Wrapper function to log queries (optional - can be used for debugging)
export const queryWithLogging = async (text: string, params?: any[]) => {
  const start = Date.now();
  const queryId = Math.random().toString(36).substring(7);

  console.log(`\n[DB Query ${queryId}] Starting:`);
  console.log(
    `  SQL: ${text.substring(0, 100)}${text.length > 100 ? "..." : ""}`
  );
  console.log(`  Params:`, params);

  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log(`[DB Query ${queryId}] Success (${duration}ms)`);
    console.log(`  Rows returned: ${result.rowCount}`);
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    console.error(`[DB Query ${queryId}] FAILED (${duration}ms)`);
    console.error(`  Error:`, error);
    throw error;
  }
};

export default pool;
