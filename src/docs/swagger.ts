import type { Express } from "express";
import swaggerUi from "swagger-ui-express";
import { OpenAPIRegistry, OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";
import { ScanResponseSchema } from "../llm/check.schema.js";

const registry = new OpenAPIRegistry();

const bearerAuth = registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

registry.registerPath({
  method: "post",
  path: "/scan",
  tags: ["scan"],
  summary: "Extract check data from a photo",
  security: [{ [bearerAuth.name]: [] }],
  request: {
    body: {
      required: true,
      content: {
        "multipart/form-data": {
          schema: {
            type: "object",
            properties: { image: { type: "string", format: "binary" } },
            required: ["image"],
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Extracted fields. Unreadable fields are null and explained in warnings.",
      content: { "application/json": { schema: ScanResponseSchema } },
    },
    400: { description: "Missing, invalid or unsupported image" },
    401: { description: "Missing or invalid access token" },
    413: { description: "Image too large" },
    429: { description: "Too many scans" },
    502: { description: "The model could not be reached or returned an unreadable answer" },
    503: { description: "The model is throttling requests" },
    504: { description: "The scan timed out" },
  },
});

export function mountDocs(app: Express) {
  const document = new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: "3.0.0",
    info: { title: "Finance Scanner Service", version: "1.0.0" },
    servers: [{ url: "/api/v1" }],
  });

  app.get("/docs.json", (_req, res) => res.json(document));
  if (process.env.NODE_ENV !== "production") {
    app.use("/docs", swaggerUi.serve, swaggerUi.setup(document));
  }
}
