import multer from "multer";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_UPLOAD_MB * 1024 * 1024,
    files: 1,
    fields: 0,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_TYPES.has(file.mimetype)) cb(null, true);
    else cb(new AppError(400, "Only JPEG, PNG or WebP images are allowed"));
  },
});
