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

describe("Admin event management (PUT, add-seats, DELETE)", () => {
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

  async function createSampleEvent(adminToken: string, code = "EV-100") {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: code,
        name: "Original Event",
        venue: "Main Hall",
        category: "concert",
        dateTime: daysFromNow(5),
        ticketPrice: 40,
        seatsAvailable: 25,
      });
    return res.body.event;
  }

  it("PUT /api/events/:id updates details without changing seats and allows keeping own code", async () => {
    const { token: adminToken } = await seedAndLoginAdmin(app, pool);
    const event = await createSampleEvent(adminToken, "KEEP-01");

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "keep-01",
        name: "Updated Concert",
        ticketPrice: 55.5,
        seatsAvailable: 999, // must be ignored so add-seats is the sole seat adder
      });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({
      id: event.id,
      eventCode: "keep-01",
      name: "Updated Concert",
      ticketPrice: 55.5,
      seatsAvailable: 25,
    });
  });

  it("PUT /api/events/:id rejects duplicate code from another event (409), past date (400), and non-admin (403)", async () => {
    const { token: adminToken } = await seedAndLoginAdmin(app, pool);
    const { token: userToken } = await registerAndLoginUser(app);
    const first = await createSampleEvent(adminToken, "CODE-A");
    const second = await createSampleEvent(adminToken, "CODE-B");

    const forbidden = await request(app)
      .put(`/api/events/${first.id}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "Hack" });
    expect(forbidden.status).toBe(403);

    const conflict = await request(app)
      .put(`/api/events/${second.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ eventCode: "code-a" });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe("EVENT_CODE_TAKEN");

    const pastDate = await request(app)
      .put(`/api/events/${first.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ dateTime: daysFromNow(-1) });
    expect(pastDate.status).toBe(400);
  });

  it("POST /api/events/:id/add-seats adds whole seats (admin only) and rejects invalid counts or past events", async () => {
    const { token: adminToken } = await seedAndLoginAdmin(app, pool);
    const { token: userToken } = await registerAndLoginUser(app);
    const event = await createSampleEvent(adminToken, "SEATS-01");

    const forbidden = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(forbidden.status).toBe(403);

    for (const bad of [0, -5, 1.5, "50"]) {
      const invalid = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ seats: bad });
      expect(invalid.status).toBe(400);
    }

    const added = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(added.status).toBe(200);
    expect(added.body.event.seatsAvailable).toBe(75);

    // Past event cannot receive more seats
    const pastInsert = await pool.query<{ id: string }>(
      `INSERT INTO events (code, name, venue, category, date_time, price_cents, seats_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      ["PAST-SEAT", "Past Show", "Hall", "concert", daysFromNow(-1), 2000, 10]
    );
    const pastRes = await request(app)
      .post(`/api/events/${pastInsert.rows[0].id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(pastRes.status).toBe(409);
    expect(pastRes.body.error.code).toBe("EVENT_STARTED");
  });

  it("DELETE /api/events/:id deletes an event with no bookings (204) and returns 404 when missing", async () => {
    const { token: adminToken } = await seedAndLoginAdmin(app, pool);
    const event = await createSampleEvent(adminToken, "DEL-01");

    const delRes = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(delRes.status).toBe(204);

    const missingRes = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.error.code).toBe("EVENT_NOT_FOUND");
  });
});