import request from "supertest";
import { createApp } from "../src/app";
import { runMigrations } from "../src/db/migrate";
import { createPool } from "../src/db/pool";
import {
  registerAndLoginUser,
  resetDb,
  seedAndLoginAdmin,
} from "./helpers/testAuth";

const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

describe("GET /api/events & GET /api/events/search", () => {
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

  it("requires authentication (401 without token)", async () => {
    const listRes = await request(app).get("/api/events");
    const searchRes = await request(app).get("/api/events/search?q=rock");

    expect(listRes.status).toBe(401);
    expect(searchRes.status).toBe(401);
  });

  it("lists only upcoming events sorted soonest-first and hides past events", async () => {
    const { token: adminToken } = await seedAndLoginAdmin(app, pool);
    const { token: userToken } = await registerAndLoginUser(app);

    // Insert a past event directly into DB to verify filtering
    await pool.query(
      `INSERT INTO events (code, name, venue, category, date_time, price_cents, seats_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      ["PAST-01", "Old Show", "Old Hall", "concert", daysFromNow(-2), 2500, 10]
    );

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "LATER-01",
        name: "Later Conference",
        venue: "Hall B",
        category: "conference",
        dateTime: daysFromNow(10),
        ticketPrice: 99,
        seatsAvailable: 100,
      });

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "SOON-01",
        name: "Sooner Concert",
        venue: "Hall A",
        category: "concert",
        dateTime: daysFromNow(2),
        ticketPrice: 40,
        seatsAvailable: 50,
      });

    const res = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(2);
    expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      "SOON-01",
      "LATER-01",
    ]);
  });

  it("filters events by name/q, venue, category, date range, and price range", async () => {
    const { token: adminToken } = await seedAndLoginAdmin(app, pool);
    const { token: userToken } = await registerAndLoginUser(app);

    const sampleEvents = [
      {
        eventCode: "EV-1",
        name: "Rock Fest Live",
        venue: "Madison Arena",
        category: "concert",
        dateTime: daysFromNow(3),
        ticketPrice: 60,
        seatsAvailable: 80,
      },
      {
        eventCode: "EV-2",
        name: "Jazz Evening",
        venue: "Blue Note Club",
        category: "concert",
        dateTime: daysFromNow(12),
        ticketPrice: 120,
        seatsAvailable: 40,
      },
      {
        eventCode: "EV-3",
        name: "AI Dev Conference",
        venue: "Madison Center",
        category: "conference",
        dateTime: daysFromNow(5),
        ticketPrice: 50,
        seatsAvailable: 200,
      },
    ];

    for (const ev of sampleEvents) {
      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(ev);
    }

    // By name (q)
    const byName = await request(app)
      .get("/api/events/search?q=rock")
      .set("Authorization", `Bearer ${userToken}`);
    expect(byName.status).toBe(200);
    expect(byName.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(["EV-1"]);

    // By venue + category
    const byVenueCat = await request(app)
      .get("/api/events/search?venue=madison&category=conference")
      .set("Authorization", `Bearer ${userToken}`);
    expect(byVenueCat.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(["EV-3"]);

    // By price range + date range
    const byRange = await request(app)
      .get(
        `/api/events/search?minPrice=55&maxPrice=100&dateFrom=${encodeURIComponent(
          daysFromNow(1)
        )}&dateTo=${encodeURIComponent(daysFromNow(6))}`
      )
      .set("Authorization", `Bearer ${userToken}`);
    expect(byRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(["EV-1"]);
  });

  it("returns 400 VALIDATION_ERROR for invalid search query parameters", async () => {
    const { token: userToken } = await registerAndLoginUser(app);

    const badCat = await request(app)
      .get("/api/events/search?category=invalid")
      .set("Authorization", `Bearer ${userToken}`);
    const badPrice = await request(app)
      .get("/api/events/search?minPrice=100&maxPrice=20")
      .set("Authorization", `Bearer ${userToken}`);
    const badDate = await request(app)
      .get("/api/events/search?dateFrom=not-a-date")
      .set("Authorization", `Bearer ${userToken}`);

    expect(badCat.status).toBe(400);
    expect(badPrice.status).toBe(400);
    expect(badDate.status).toBe(400);
  });
});