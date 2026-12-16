import { Router } from "express";
import type { RequestHandler } from "express";
import type { ScanController } from "../../controllers/scan.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { createScanRouter } from "./scan.routes.js";

interface Deps {
  scan: ScanController;
  limiter: RequestHandler;
}

export function createV1Router({ scan, limiter }: Deps) {
  const router = Router();

  router.use(authenticate);
  router.use("/scan", createScanRouter(scan, limiter));
  return router;
}
