import { AppError } from "../errors/AppError";
import { EventRepository } from "../repositories/eventRepository";
import { PublicEvent } from "../types/event";
import { parseCreateEventInput } from "../utils/eventValidation";
import { parseEventSearchQuery } from "../utils/eventValidation";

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
}