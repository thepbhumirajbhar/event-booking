import { Express } from "express";
import { Pool } from "pg";
import request from "supertest";
import { seedAdmin } from "../../src/db/seedAdmin";

export async function resetDb(pool: Pool): Promise<void> {
  await pool.query("TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE");
}

export async function registerAndLoginUser(
  app: Express,
  email = "user@example.com"
): Promise<{ token: string; userId: string }> {
  await request(app).post("/api/auth/register").send({
    name: "Regular User",
    email,
    password: "Password123!",
  });

  const loginRes = await request(app).post("/api/auth/login").send({
    email,
    password: "Password123!",
  });

  return { token: loginRes.body.token, userId: loginRes.body.user.id };
}

export async function seedAndLoginAdmin(
  app: Express,
  pool: Pool,
  email = "admin@eventsphere.dev"
): Promise<{ token: string; userId: string }> {
  const password = "AdminPassword123!";
  await seedAdmin(pool, { name: "Admin", email, password });

  const loginRes = await request(app).post("/api/auth/login").send({
    email,
    password,
  });

  return { token: loginRes.body.token, userId: loginRes.body.user.id };
}