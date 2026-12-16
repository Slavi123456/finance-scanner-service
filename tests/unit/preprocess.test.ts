import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { preprocessImage } from "../../src/preprocessing/image.js";

describe("preprocessImage", () => {
  it("shrinks a large image to a JPEG of at most 1568 px", async () => {
    const big = await sharp({
      create: { width: 4000, height: 3000, channels: 3, background: "#ffffff" },
    })
      .png()
      .toBuffer();

    const output = await preprocessImage(big);
    const meta = await sharp(output).metadata();

    expect(meta.format).toBe("jpeg");
    expect(Math.max(meta.width ?? 0, meta.height ?? 0)).toBeLessThanOrEqual(1568);
  });

  it("rejects a file that is not an image", async () => {
    await expect(preprocessImage(Buffer.from("this is not an image"))).rejects.toMatchObject({
      status: 400,
    });
  });
});
