import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../src/app";
import { config } from "../src/config";
import { runMigrations } from "../src/db/migrate";
import { createPool } from "../src/db/pool";

describe("POST /api/auth/login", () => {
  const pool = createPool();
  const app = createApp(pool);

  beforeAll(async () => {
    await runMigrations(pool);
  });

  beforeEach(async () => {
    await pool.query("TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE");
    await request(app).post("/api/auth/register").send({
      name: "Bhumi",
      email: "bhumi@example.com",
      password: "Password123!",
    });
  });

  afterAll(async () => {
    await pool.end();
  });

  it("returns 200 with JWT token and public user on valid credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "BHUMI@example.com",
      password: "Password123!",
    });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe("string");
    expect(res.body.user).toMatchObject({
      name: "Bhumi",
      email: "bhumi@example.com",
      role: "user",
    });
    expect(res.body.user.password_hash).toBeUndefined();

    const decoded = jwt.verify(res.body.token, config.jwtSecret) as jwt.JwtPayload;
    expect(decoded.sub).toBe(res.body.user.id);
    expect(decoded.role).toBe("user");
  });

  it("returns identical 401 INVALID_CREDENTIALS for wrong password or unknown email", async () => {
    const wrongPass = await request(app).post("/api/auth/login").send({
      email: "bhumi@example.com",
      password: "WrongPassword!",
    });
    const unknownEmail = await request(app).post("/api/auth/login").send({
      email: "nobody@example.com",
      password: "Password123!",
    });

    expect(wrongPass.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPass.body.error).toEqual(unknownEmail.body.error);
    expect(wrongPass.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("returns 400 VALIDATION_ERROR when email or password is missing/invalid", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "not-an-email",
      password: "",
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});