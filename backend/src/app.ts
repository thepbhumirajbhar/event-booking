import express, { Express, Request, Response } from "express";
import { Pool } from "pg";
import { createPool } from "./db/pool";
import { errorHandler } from "./middleware/errorHandler";
import { UserRepository } from "./repositories/userRepository";
import { AuthService } from "./services/authService";
import { AuthController } from "./controllers/authController";
import { createAuthRoutes } from "./routes/authRoutes";
import { EventRepository } from "./repositories/eventRepository";
import { EventService } from "./services/eventService";
import { EventController } from "./controllers/eventController";
import { createEventRoutes } from "./routes/eventRoutes";

// Builds the Express app without calling listen() so Supertest can test it directly.
export function createApp(pool: Pool = createPool()): Express {
  const app = express();
  app.use(express.json());

  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({ status: "ok" });
  });

  const eventRepo = new EventRepository(pool);
  const eventService = new EventService(eventRepo);
  const eventController = new EventController(eventService);
  app.use("/api/events", createEventRoutes(eventController));

  const userRepo = new UserRepository(pool);
  const authService = new AuthService(userRepo);
  const authController = new AuthController(authService);

  app.use("/api/auth", createAuthRoutes(authController));
  app.use(errorHandler);

  return app;
}