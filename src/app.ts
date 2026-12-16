import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { createScanController } from "./controllers/scan.controller.js";
import { mountDocs } from "./docs/swagger.js";
import type { Extractor } from "./llm/extractor.interface.js";
import { errorHandler } from "./middleware/error-handler.js";
import { createScanLimiter } from "./middleware/scan-limiter.js";
import { preprocessImage } from "./preprocessing/image.js";
import { createV1Router } from "./routes/v1/index.js";
import { createScanService } from "./services/scan.service.js";
import { AppError } from "./utils/app-error.js";

interface AppDeps {
  extractor: Extractor;
  scanLimitPerHour?: number;
}

export function createApp({ extractor, scanLimitPerHour }: AppDeps) {
  const app = express();
  app.disable("x-powered-by");

  app.use(cors({ origin: env.CORS_ORIGIN }));

  app.get("/health", (_req, res) => res.json({ status: "ok" })); // без версия: за инфраструктурата

  const service = createScanService({ extractor, prepareImage: preprocessImage });
  app.use(
    "/api/v1",
    createV1Router({
      scan: createScanController(service),
      limiter: createScanLimiter(scanLimitPerHour ?? env.SCAN_LIMIT_PER_HOUR),
    }),
  );
  mountDocs(app);

  app.use((_req, _res, next) => next(new AppError(404, "Route not found")));
  app.use(errorHandler);
  return app;
}
