import jwt from "jsonwebtoken";
import request from "supertest";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import type { Extractor } from "../../src/llm/extractor.interface.js";

const secret = process.env.JWT_ACCESS_SECRET as string;
const token = jwt.sign({ sub: crypto.randomUUID() }, secret, { expiresIn: "5m" });
const auth = { Authorization: `Bearer ${token}` };

const fakeExtractor: Extractor = {
  extract: () =>
    Promise.resolve({
      payee: "Lidl",
      amount: 12.5,
      amountInWords: null,
      amountsAgree: null,
      date: "2026-03-05",
      checkNumber: "1042",
    }),
};

const png = () =>
  sharp({ create: { width: 800, height: 600, channels: 3, background: "#ffffff" } })
    .png()
    .toBuffer();

describe("POST /api/v1/scan", () => {
  const app = createApp({ extractor: fakeExtractor });

  it("returns 401 without a token", async () => {
    const res = await request(app).post("/api/v1/scan");
    expect(res.status).toBe(401);
  });

  it("returns 400 when no file is attached", async () => {
    const res = await request(app).post("/api/v1/scan").set(auth);
    expect(res.status).toBe(400);
  });

  it("returns the extracted fields for a valid image", async () => {
    const res = await request(app)
      .post("/api/v1/scan")
      .set(auth)
      .attach("image", await png(), { filename: "check.png", contentType: "image/png" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      payee: "Lidl",
      amount: 12.5,
      date: "2026-03-05",
      checkNumber: "1042",
    });
    expect(Array.isArray(res.body.warnings)).toBe(true);
  });

  it("returns 400 for a file that claims to be an image but is not", async () => {
    const res = await request(app)
      .post("/api/v1/scan")
      .set(auth)
      .attach("image", Buffer.from("not an image"), {
        filename: "x.png",
        contentType: "image/png",
      });

    expect(res.status).toBe(400);
  });

  it("returns 413 for a file over the limit", async () => {
    const res = await request(app)
      .post("/api/v1/scan")
      .set(auth)
      .attach("image", Buffer.alloc(1.5 * 1024 * 1024), {
        filename: "big.jpg",
        contentType: "image/jpeg",
      });

    expect(res.status).toBe(413);
  });

  it("returns 429 after the hourly limit", async () => {
    const limited = createApp({ extractor: fakeExtractor, scanLimitPerHour: 2 });
    const send = async () =>
      request(limited)
        .post("/api/v1/scan")
        .set(auth)
        .attach("image", await png(), { filename: "check.png", contentType: "image/png" });

    expect((await send()).status).toBe(200);
    expect((await send()).status).toBe(200);
    expect((await send()).status).toBe(429);
  });
});
