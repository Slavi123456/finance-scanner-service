import { config } from "dotenv";
import { z } from "zod";

config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3004),
  JWT_ACCESS_SECRET: z.string().min(32),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),

  AWS_REGION: z.string().default("eu-central-1"),
  BEDROCK_MODEL_ID: z.string().min(1),
  BEDROCK_TIMEOUT_MS: z.coerce.number().default(45_000),

  MAX_UPLOAD_MB: z.coerce.number().default(10),
  SCAN_LIMIT_PER_HOUR: z.coerce.number().default(20),
});

export const env = envSchema.parse(process.env);
