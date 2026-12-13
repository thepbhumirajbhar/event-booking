import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { config } from "../src/config";
import { errorHandler } from "../src/middleware/errorHandler";
import { authenticate, requireAdmin } from "../src/middleware/authMiddleware";
import { signAuthToken } from "../src/utils/jwt";

function buildMiddlewareTestApp() {
  const app = express();
  app.get("/protected", authenticate, (req, res) => {
    res.status(200).json({ user: req.user });
  });
  app.get("/admin-only", authenticate, requireAdmin, (_req, res) => {
    res.status(200).json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe("Auth middleware (authenticate & requireAdmin)", () => {
  const app = buildMiddlewareTestApp();

  it("returns 401 when Authorization header is missing or malformed", async () => {
    const noHeader = await request(app).get("/protected");
    const badScheme = await request(app)
      .get("/protected")
      .set("Authorization", "Basic abc123");
    const badToken = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer invalid.token.here");

    expect(noHeader.status).toBe(401);
    expect(noHeader.body.error.code).toBe("UNAUTHORIZED");
    expect(badScheme.status).toBe(401);
    expect(badToken.status).toBe(401);
  });

  it("returns 401 for an expired JWT token", async () => {
    const expired = jwt.sign(
      { sub: "user-1", email: "a@b.com", role: "user" },
      config.jwtSecret,
      { expiresIn: -10 }
    );

    const res = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("attaches req.user and passes /protected for a valid token", async () => {
    const token = signAuthToken({
      sub: "user-1",
      email: "bhumi@example.com",
      role: "user",
    });

    const res = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      sub: "user-1",
      email: "bhumi@example.com",
      role: "user",
    });
  });

  it("returns 403 FORBIDDEN on /admin-only for a normal user, and 200 for admin", async () => {
    const userToken = signAuthToken({
      sub: "user-1",
      email: "user@example.com",
      role: "user",
    });
    const adminToken = signAuthToken({
      sub: "admin-1",
      email: "admin@example.com",
      role: "admin",
    });

    const denied = await request(app)
      .get("/admin-only")
      .set("Authorization", `Bearer ${userToken}`);
    const allowed = await request(app)
      .get("/admin-only")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe("FORBIDDEN");
    expect(allowed.status).toBe(200);
    expect(allowed.body).toEqual({ ok: true });
  });
});