import { Router } from "express";
import { EventController } from "../controllers/eventController";
import { authenticate, requireAdmin } from "../middleware/authMiddleware";

export function createEventRoutes(controller: EventController): Router {
  const router = Router();

  router.use(authenticate);
  router.post("/", requireAdmin, controller.create);

  return router;
}
