import { Router } from "express";
import type { RequestHandler } from "express";
import type { ScanController } from "../../controllers/scan.controller.js";
import { upload } from "../../upload/multer.config.js";

export function createScanRouter(controller: ScanController, limiter: RequestHandler) {
  const router = Router();

  router.post("/", limiter, upload.single("image"), controller.scan);
  return router;
}
