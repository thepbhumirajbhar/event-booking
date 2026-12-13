import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { createPool } from "./pool";
import { runMigrations } from "./migrate";
import { UserRepository } from "../repositories/userRepository";

export async function seedAdmin(
  pool: Pool,
  admin = {
    name: process.env.ADMIN_NAME ?? "Admin User",
    email: process.env.ADMIN_EMAIL ?? "admin@eventsphere.dev",
    password: process.env.ADMIN_PASSWORD ?? "Admin123!",
  }
): Promise<void> {
  const repo = new UserRepository(pool);
  const existing = await repo.findByEmail(admin.email);
  if (existing) return;

  const passwordHash = await bcrypt.hash(admin.password, 10);
  await repo.createUser({
    name: admin.name,
    email: admin.email.toLowerCase(),
    passwordHash,
    role: "admin",
  });
}

// Allow running directly via `npm run seed:admin`
if (require.main === module) {
  const pool = createPool();
  runMigrations(pool)
    .then(() => seedAdmin(pool))
    .then(() => {
      console.log("Admin user ensured.");
      return pool.end();
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}