import { rateLimit } from "express-rate-limit";

export function createScanLimiter(limitPerHour: number) {
  return rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: limitPerHour,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (_req, res) => String(res.locals.userId),
    message: { error: "Too many scans, try again later" },
  });
}
