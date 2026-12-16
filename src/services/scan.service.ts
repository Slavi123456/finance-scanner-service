import type { Extractor } from "../llm/extractor.interface.js";
import { validateCheck } from "../validation/check.validator.js";

interface Deps {
  extractor: Extractor; // Bedrock в продукция, фалшив обект в тест
  prepareImage: (input: Buffer) => Promise<Buffer>; // Sharp в продукция, подменим в тест
}

export function createScanService({ extractor, prepareImage }: Deps) {
  return {
    async scan(image: Buffer) {
      const started = performance.now();

      const prepared = await prepareImage(image);
      const extraction = await extractor.extract(prepared);
      const result = validateCheck(extraction);

      const ms = Math.round(performance.now() - started);
      console.info(`scan ok ms=${ms} warnings=${result.warnings.length}`);
      return result;
    },
  };
}

export type ScanService = ReturnType<typeof createScanService>;
