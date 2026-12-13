export const EVENT_CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventRow {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  date_time: Date;
  price_cents: number;
  seats_available: number;
  created_at: Date;
  updated_at: Date;
}

export interface PublicEvent {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  priceCents: number;
  seatsAvailable: number;
}

export interface EventSearchFilters {
  q?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: Date;
  dateTo?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateTime?: Date;
  priceCents?: number;
}