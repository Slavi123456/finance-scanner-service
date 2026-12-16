import type { Response } from "express";
import { AppError } from "./app-error.js";

export function getUserId(res: Response): string {
  const id: unknown = res.locals.userId;
  if (typeof id !== "string") throw new AppError(401, "Not authenticated");
  return id;
}
