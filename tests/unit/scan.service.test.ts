import { describe, expect, it } from "vitest";
import type { Extractor } from "../../src/llm/extractor.interface.js";
import { createScanService } from "../../src/services/scan.service.js";

describe("scan service", () => {
  it("prepares the image, extracts and validates", async () => {
    let received: Buffer | undefined;

    const extractor: Extractor = {
      extract: (image) => {
        received = image;
        return Promise.resolve({
          payee: "  Lidl  ",
          amount: 12.5,
          amountInWords: null,
          amountsAgree: null,
          date: "2026-05-20",
          checkNumber: "1042",
        });
      },
    };
    const prepared = Buffer.from("prepared");
    const service = createScanService({
      extractor,
      prepareImage: () => Promise.resolve(prepared),
    });

    const result = await service.scan(Buffer.from("raw"));

    expect(received).toBe(prepared);
    expect(result.payee).toBe("Lidl");
  });
});
