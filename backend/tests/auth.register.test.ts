import request from "supertest";
import { createApp } from "../src/app";
import { createPool } from "../src/db/pool";
import { runMigrations } from "../src/db/migrate";

describe("POST /api/auth/register", () => {
  const pool = createPool();
  const app = createApp(pool);

  beforeAll(async () => {
    await runMigrations(pool);
  });

  beforeEach(async () => {
    await pool.query("TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE");
  });

  afterAll(async () => {
    await pool.end();
  });

  it("creates a normal user, returns 201 without passwordHash, and ignores role injection", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Bhumi",
        email: "bhumi@example.com",
        password: "Password123!",
        role: "admin", // should be ignored; public registration always creates 'user'
      });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: "Bhumi",
      email: "bhumi@example.com",
      role: "user",
    });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it("returns 409 EMAIL_TAKEN for duplicate email (case-insensitive)", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Bhumi",
      email: "bhumi@example.com",
      password: "Password123!",
    });

    const res = await request(app).post("/api/auth/register").send({
      name: "Bhumi Two",
      email: "BHUMI@example.com",
      password: "Password123!",
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("returns 400 VALIDATION_ERROR for missing name, invalid email, or short password", async () => {
    const cases = [
      { name: "", email: "bhumi@example.com", password: "Password123!" },
      { name: "Bhumi", email: "not-an-email", password: "Password123!" },
      { name: "Bhumi", email: "bhumi@example.com", password: "123" },
    ];

    for (const payload of cases) {
      const res = await request(app).post("/api/auth/register").send(payload);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }
  });
});