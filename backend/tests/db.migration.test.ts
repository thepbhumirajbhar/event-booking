import { createPool } from "../src/db/pool";
import { runMigrations } from "../src/db/migrate";

describe("Database migrations", () => {
  const pool = createPool();

  afterAll(async () => {
    await pool.end();
  });

  it("creates users, events, and bookings tables and is idempotent", async () => {
    await runMigrations(pool);
    await runMigrations(pool); // running twice should not fail

    const result = await pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name IN ('users', 'events', 'bookings')
       ORDER BY table_name`
    );

    expect(result.rows.map((r) => r.table_name)).toEqual([
      "bookings",
      "events",
      "users",
    ]);
  });
});