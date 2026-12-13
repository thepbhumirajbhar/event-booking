import { AppError } from "../errors/AppError";
import { EventRepository } from "../repositories/eventRepository";
import { PublicEvent } from "../types/event";
import { parseCreateEventInput } from "../utils/eventValidation";
import { parseEventSearchQuery } from "../utils/eventValidation";
import { assertValidUuid } from "../utils/eventValidation";
import { parseUpdateEventInput } from "../utils/eventValidation";
import { parseWholeNumber } from "../utils/eventValidation";

export class EventService {
  constructor(private readonly eventRepo: EventRepository) {}

  async createEvent(rawInput: Record<string, unknown>): Promise<PublicEvent> {
    const data = parseCreateEventInput(rawInput);

    const existing = await this.eventRepo.findByCode(data.eventCode);
    if (existing) {
      throw new AppError(
        409,
        "EVENT_CODE_TAKEN",
        `Event code '${data.eventCode}' already exists`
      );
    }

    return this.eventRepo.create(data);
  }

  async listUpcoming(): Promise<PublicEvent[]> {
    return this.eventRepo.findUpcoming();
  }

  async searchEvents(query: Record<string, unknown>): Promise<PublicEvent[]> {
    const filters = parseEventSearchQuery(query);
    return this.eventRepo.searchUpcoming(filters);
  }

    async updateEvent(
    id: string,
    rawInput: Record<string, unknown>
  ): Promise<PublicEvent> {
    assertValidUuid(id, "eventId");
    const data = parseUpdateEventInput(rawInput);

    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new AppError(404, "EVENT_NOT_FOUND", "Event not found");
    }

    if (data.eventCode !== undefined) {
      const owner = await this.eventRepo.findByCode(data.eventCode);
      if (owner && owner.id !== id) {
        throw new AppError(
          409,
          "EVENT_CODE_TAKEN",
          `Event code '${data.eventCode}' already exists`
        );
      }
    }

    const updated = await this.eventRepo.update(id, data);
    if (!updated) {
      throw new AppError(404, "EVENT_NOT_FOUND", "Event not found");
    }
    return updated;
  }

  async addSeats(id: string, rawSeats: unknown): Promise<PublicEvent> {
    assertValidUuid(id, "eventId");
    const seats = parseWholeNumber(rawSeats, "seats", 1);

    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new AppError(404, "EVENT_NOT_FOUND", "Event not found");
    }
    if (existing.date_time.getTime() <= Date.now()) {
      throw new AppError(
        409,
        "EVENT_STARTED",
        "Cannot add seats to an event that has already started"
      );
    }

    const updated = await this.eventRepo.addSeats(id, seats);
    if (!updated) {
      throw new AppError(404, "EVENT_NOT_FOUND", "Event not found");
    }
    return updated;
  }

  async deleteEvent(id: string): Promise<void> {
    assertValidUuid(id, "eventId");
    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new AppError(404, "EVENT_NOT_FOUND", "Event not found");
    }
    await this.eventRepo.deleteById(id);
  }
}