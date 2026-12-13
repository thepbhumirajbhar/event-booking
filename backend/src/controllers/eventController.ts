import { NextFunction, Request, Response } from "express";
import { EventService } from "../services/eventService";

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const event = await this.eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  list = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const events = await this.eventService.listUpcoming();
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const events = await this.eventService.searchEvents(
        req.query as Record<string, unknown>
      );
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };
}