import request from "supertest";
import { createApp } from "../src/app";
import { runMigrations } from "../src/db/migrate";
import { createPool } from "../src/db/pool";
import {
  registerAndLoginUser,
  resetDb,
  seedAndLoginAdmin,
} from "./helpers/testAuth";

const futureDateIso = () =>
  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

describe("POST /api/events", () => {
  const pool = createPool();
  const app = createApp(pool);

  beforeAll(async () => {
    await runMigrations(pool);
  });

  beforeEach(async () => {
    await resetDb(pool);
  });

  afterAll(async () => {
    await pool.end();
  });

  it("returns 401 when unauthenticated and 403 for a normal user", async () => {
    const { token: userToken } = await registerAndLoginUser(app);
    const payload = {
      eventCode: "CONF-2026",
      name: "Tech Summit",
      venue: "Main Hall",
      category: "conference",
      dateTime: futureDateIso(),
      ticketPrice: 49.99,
      seatsAvailable: 100,
    };

    const unauthRes = await request(app).post("/api/events").send(payload);
    const userRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send(payload);

    expect(unauthRes.status).toBe(401);
    expect(userRes.status).toBe(403);
    expect(userRes.body.error.code).toBe("FORBIDDEN");
  });

  it("creates an event and returns 201 for an admin", async () => {
    const { token: adminToken } = await seedAndLoginAdmin(app, pool);
    const dateTime = futureDateIso();

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "CONCERT-101",
        name: "Indie Night Live",
        venue: "City Arena",
        category: "concert",
        dateTime,
        ticketPrice: 49.99,
        seatsAvailable: 150,
      });

    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({
      eventCode: "CONCERT-101",
      name: "Indie Night Live",
      venue: "City Arena",
      category: "concert",
      ticketPrice: 49.99,
      seatsAvailable: 150,
    });
    expect(res.body.event.id).toBeDefined();
  });

  it("returns 409 EVENT_CODE_TAKEN for duplicate event code (case-insensitive)", async () => {
    const { token: adminToken } = await seedAndLoginAdmin(app, pool);
    const baseEvent = {
      eventCode: "SPORT-01",
      name: "Championship Final",
      venue: "National Stadium",
      category: "sports",
      dateTime: futureDateIso(),
      ticketPrice: 75,
      seatsAvailable: 200,
    };

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(baseEvent);

    const dupRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...baseEvent, eventCode: "sport-01" });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe("EVENT_CODE_TAKEN");
  });

  it("returns 400 VALIDATION_ERROR for invalid fields, fractional/negative seats, or past date", async () => {
    const { token: adminToken } = await seedAndLoginAdmin(app, pool);
    const valid = {
      eventCode: "THEATRE-01",
      name: "Hamlet",
      venue: "Grand Theatre",
      category: "theatre",
      dateTime: futureDateIso(),
      ticketPrice: 30,
      seatsAvailable: 50,
    };

    const badPayloads = [
      { ...valid, eventCode: "" },
      { ...valid, category: "magic-show" },
      { ...valid, ticketPrice: -5 },
      { ...valid, seatsAvailable: -1 },
      { ...valid, seatsAvailable: 12.5 },
      { ...valid, seatsAvailable: "50" },
      { ...valid, dateTime: new Date(Date.now() - 60_000).toISOString() },
    ];

    for (const payload of badPayloads) {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }
  });
});