import { AppError } from "../errors/AppError";
import {
  CreateEventInput,
  EVENT_CATEGORIES,
  EventCategory,
} from "../types/event";

function requireNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(400, "VALIDATION_ERROR", `${field} is required`);
  }
  return value.trim();
}

function parseCategory(value: unknown): EventCategory {
  if (typeof value !== "string") {
    throw new AppError(400, "VALIDATION_ERROR", "Valid category is required");
  }
  const normalized = value.trim().toLowerCase() as EventCategory;
  if (!EVENT_CATEGORIES.includes(normalized)) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      `category must be one of: ${EVENT_CATEGORIES.join(", ")}`
    );
  }
  return normalized;
}

function parseFutureDate(value: unknown): Date {
  if (typeof value !== "string") {
    throw new AppError(400, "VALIDATION_ERROR", "Valid dateTime is required");
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, "VALIDATION_ERROR", "Valid dateTime is required");
  }
  if (date.getTime() <= Date.now()) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Event dateTime must be in the future"
    );
  }
  return date;
}

function parsePriceCents(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "ticketPrice must be a non-negative number"
    );
  }
  return Math.round(value * 100);
}

export function parseWholeNumber(
  value: unknown,
  field: string,
  min: number
): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      `${field} must be a whole number of at least ${min}`
    );
  }
  return value;
}

export function parseCreateEventInput(raw: Record<string, unknown>): CreateEventInput {
  return {
    eventCode: requireNonEmptyString(raw.eventCode, "eventCode"),
    name: requireNonEmptyString(raw.name, "name"),
    venue: requireNonEmptyString(raw.venue, "venue"),
    category: parseCategory(raw.category),
    dateTime: parseFutureDate(raw.dateTime),
    priceCents: parsePriceCents(raw.ticketPrice),
    seatsAvailable: parseWholeNumber(raw.seatsAvailable, "seatsAvailable", 0),
  };
}