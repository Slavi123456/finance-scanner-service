import { ChatBedrockConverse } from "@langchain/aws";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { ZodError } from "zod";
import { AppError } from "../utils/app-error.js";
import { ExtractionSchema } from "./check.schema.js";
import type { Extractor } from "./extractor.interface.js";
import { SYSTEM_PROMPT, USER_PROMPT } from "./prompt.js";

interface Options {
  region: string;
  modelId: string;
  timeoutMs: number;
}

const MAX_OUTPUT_TOKENS = 500;

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  const name = error instanceof Error ? error.name : "";

  if (name === "TimeoutError" || name === "AbortError") {
    return new AppError(504, "The scan took too long, please try again");
  }
  if (name === "ThrottlingException") {
    return new AppError(503, "The scanner is busy, please try again in a minute");
  }

  if (error instanceof ZodError) {
    console.error("Model returned an invalid structure:", error.issues);
    return new AppError(502, "The scanner returned an unreadable answer");
  }

  console.error("Bedrock error:", name, error instanceof Error ? error.message : error);
  return new AppError(502, "The scanner is temporarily unavailable");
}

export function createBedrockExtractor({ region, modelId, timeoutMs }: Options): Extractor {
  // Credentials не се подават: AWS SDK ги намира сам (профил, променливи на средата или IAM роля).
  const model = new ChatBedrockConverse({
    model: modelId, // ID или inference profile ID от конзолата
    region,
    temperature: 0,
    maxTokens: MAX_OUTPUT_TOKENS,
  }).withStructuredOutput(ExtractionSchema, { name: "extract_check" });

  return {
    async extract(image) {
      const messages = [
        new SystemMessage(SYSTEM_PROMPT),
        new HumanMessage({
          content: [
            { type: "text", text: USER_PROMPT },
            {
              type: "image_url",
              image_url: { url: `data:image/jpeg;base64,${image.toString("base64")}` },
            },
          ],
        }),
      ];

      try {
        const raw = await model.invoke(messages, { signal: AbortSignal.timeout(timeoutMs) });

        return ExtractionSchema.parse(raw);
      } catch (error) {
        throw toAppError(error);
      }
    },
  };
}
