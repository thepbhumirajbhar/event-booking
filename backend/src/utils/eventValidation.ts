import { AppError } from "../errors/AppError";
import {
  CreateEventInput,
  EVENT_CATEGORIES,
  EventCategory,
} from "../types/event";
import { EventSearchFilters } from "../types/event";
import { UpdateEventInput } from "../types/event";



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


function parseOptionalDate(value: unknown, field: string): Date | undefined {
  if (value === undefined || value === "") return undefined;
  if (typeof value !== "string") {
    throw new AppError(400, "VALIDATION_ERROR", `Invalid ${field}`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, "VALIDATION_ERROR", `Invalid ${field}`);
  }
  return date;
}

function parseOptionalPriceCents(
  value: unknown,
  field: string
): number | undefined {
  if (value === undefined || value === "") return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      `${field} must be a non-negative number`
    );
  }
  return Math.round(num * 100);
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function assertValidUuid(value: string, field = "id"): string {
  if (!UUID_REGEX.test(value)) {
    throw new AppError(400, "VALIDATION_ERROR", `Invalid ${field}`);
  }
  return value;
}

export function parseUpdateEventInput(
  raw: Record<string, unknown>
): UpdateEventInput {
  const data: UpdateEventInput = {};

  if (raw.eventCode !== undefined) {
    data.eventCode = requireNonEmptyString(raw.eventCode, "eventCode");
  }
  if (raw.name !== undefined) {
    data.name = requireNonEmptyString(raw.name, "name");
  }
  if (raw.venue !== undefined) {
    data.venue = requireNonEmptyString(raw.venue, "venue");
  }
  if (raw.category !== undefined) {
    data.category = parseCategory(raw.category);
  }
  if (raw.dateTime !== undefined) {
    data.dateTime = parseFutureDate(raw.dateTime);
  }
  if (raw.ticketPrice !== undefined) {
    data.priceCents = parsePriceCents(raw.ticketPrice);
  }

  if (Object.keys(data).length === 0) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "At least one updatable field is required"
    );
  }

  return data;
}

export function parseEventSearchQuery(
  query: Record<string, unknown>
): EventSearchFilters {
  const qRaw = query.q ?? query.name;
  const q = typeof qRaw === "string" && qRaw.trim() ? qRaw.trim() : undefined;
  const venue =
    typeof query.venue === "string" && query.venue.trim()
      ? query.venue.trim()
      : undefined;

  const category =
    query.category !== undefined && query.category !== ""
      ? parseCategory(query.category)
      : undefined;

  const dateFrom = parseOptionalDate(query.dateFrom, "dateFrom");
  const dateTo = parseOptionalDate(query.dateTo, "dateTo");
  if (dateFrom && dateTo && dateFrom.getTime() > dateTo.getTime()) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "dateFrom cannot be after dateTo"
    );
  }

  const minPriceCents = parseOptionalPriceCents(query.minPrice, "minPrice");
  const maxPriceCents = parseOptionalPriceCents(query.maxPrice, "maxPrice");
  if (
    minPriceCents !== undefined &&
    maxPriceCents !== undefined &&
    minPriceCents > maxPriceCents
  ) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "minPrice cannot exceed maxPrice"
    );
  }

  return { q, venue, category, dateFrom, dateTo, minPriceCents, maxPriceCents };
}