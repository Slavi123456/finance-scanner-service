import sharp from "sharp";
import { AppError } from "../utils/app-error.js";

const MAX_SIDE = 1568;
const MAX_BYTES = 3.5 * 1024 * 1024;
const MAX_INPUT_PIXELS = 50_000_000;

export async function preprocessImage(input: Buffer): Promise<Buffer> {
  try {
    const pipeline = () =>
      sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).rotate().resize({
        width: MAX_SIDE,
        height: MAX_SIDE,
        fit: "inside",
        withoutEnlargement: true,
      });

    let output = await pipeline().jpeg({ quality: 85 }).toBuffer();
    if (output.length > MAX_BYTES) {
      output = await pipeline().jpeg({ quality: 60 }).toBuffer();
    }
    return output;
  } catch {
    throw new AppError(400, "The file is not a valid image");
  }
}
