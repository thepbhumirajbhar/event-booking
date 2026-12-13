import { Pool } from "pg";
import { config } from "../config";

// Creates a pg Pool bound to the active environment's DATABASE_URL.
export function createPool(): Pool {
  return new Pool({
    connectionString: config.databaseUrl,
  });
}