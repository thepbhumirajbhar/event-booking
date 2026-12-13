import { Pool } from "pg";
import { CreateEventInput, EventRow, PublicEvent } from "../types/event";
import { EventSearchFilters } from "../types/event";


export function toPublicEvent(row: EventRow): PublicEvent {
  return {
    id: row.id,
    eventCode: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.price_cents / 100,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class EventRepository {
  constructor(private readonly pool: Pool) {}

  async findByCode(eventCode: string): Promise<EventRow | null> {
    const result = await this.pool.query<EventRow>(
      `SELECT * FROM events WHERE lower(code) = lower($1) LIMIT 1`,
      [eventCode]
    );
    return result.rows[0] ?? null;
  }

  async create(data: CreateEventInput): Promise<PublicEvent> {
    const result = await this.pool.query<EventRow>(
      `INSERT INTO events (code, name, venue, category, date_time, price_cents, seats_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        data.eventCode,
        data.name,
        data.venue,
        data.category,
        data.dateTime,
        data.priceCents,
        data.seatsAvailable,
      ]
    );
    return toPublicEvent(result.rows[0]);
  }

    async findUpcoming(): Promise<PublicEvent[]> {
    const result = await this.pool.query<EventRow>(
      `SELECT * FROM events
       WHERE date_time >= NOW()
       ORDER BY date_time ASC`
    );
    return result.rows.map(toPublicEvent);
  }

  async searchUpcoming(filters: EventSearchFilters): Promise<PublicEvent[]> {
    const conditions: string[] = ["date_time >= NOW()"];
    const values: unknown[] = [];

    const addParam = (val: unknown): string => {
      values.push(val);
      return `$${values.length}`;
    };

    if (filters.q) {
      conditions.push(`name ILIKE '%' || ${addParam(filters.q)} || '%'`);
    }
    if (filters.venue) {
      conditions.push(`venue ILIKE '%' || ${addParam(filters.venue)} || '%'`);
    }
    if (filters.category) {
      conditions.push(`category = ${addParam(filters.category)}`);
    }
    if (filters.dateFrom) {
      conditions.push(`date_time >= ${addParam(filters.dateFrom)}`);
    }
    if (filters.dateTo) {
      conditions.push(`date_time <= ${addParam(filters.dateTo)}`);
    }
    if (filters.minPriceCents !== undefined) {
      conditions.push(`price_cents >= ${addParam(filters.minPriceCents)}`);
    }
    if (filters.maxPriceCents !== undefined) {
      conditions.push(`price_cents <= ${addParam(filters.maxPriceCents)}`);
    }

    const result = await this.pool.query<EventRow>(
      `SELECT * FROM events
       WHERE ${conditions.join(" AND ")}
       ORDER BY date_time ASC`,
      values
    );
    return result.rows.map(toPublicEvent);
  }
}