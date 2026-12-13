import express, { Express, Request, Response } from "express";

// Builds the Express app without calling listen() so Supertest can test it directly.
export function createApp(): Express {
  const app = express();
  app.use(express.json());

  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({ status: "ok" });
  });

  return app;
}