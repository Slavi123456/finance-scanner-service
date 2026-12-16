import type { Request, Response } from "express";
import type { ScanService } from "../services/scan.service.js";
import { AppError } from "../utils/app-error.js";

export function createScanController(service: ScanService) {
  return {
    scan: async (req: Request, res: Response) => {
      const file = req.file;
      if (!file) throw new AppError(400, "Attach an image in the 'image' field");

      res.json(await service.scan(file.buffer));
    },
  };
}

export type ScanController = ReturnType<typeof createScanController>;
