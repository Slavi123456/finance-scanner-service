import type { Extraction } from "./check.schema.js";

export interface Extractor {
  extract(image: Buffer): Promise<Extraction>;
}
