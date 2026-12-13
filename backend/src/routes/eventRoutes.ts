import { Router } from "express";
import { EventController } from "../controllers/eventController";
import { authenticate, requireAdmin } from "../middleware/authMiddleware";

export function createEventRoutes(controller: EventController): Router {
  const router = Router();

  router.use(authenticate);
  router.get("/", controller.list);
  router.get("/search", controller.search);
  router.post("/", requireAdmin, controller.create);

  router.use(authenticate);
  router.post("/", requireAdmin, controller.create);

  return router;
}
