// Сравнение на модели върху измислени тестови чекове.
// Пускане (един или повече модела, подадени като аргументи):
//   npx tsx scripts/eval.ts <model-id-1> <model-id-2>
// ВНИМАНИЕ: праща реални заявки към Bedrock и струва пари. Първо пусни с 3 снимки.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { env } from "../src/config/env.js";
import type { Extraction } from "../src/llm/check.schema.js";
import { createBedrockExtractor } from "../src/llm/bedrock.extractor.js";
import { preprocessImage } from "../src/preprocessing/image.js";

type Truth = Pick<Extraction, "payee" | "amount" | "date" | "checkNumber">;
type Field = keyof Truth;

const modelIds = process.argv.slice(2);
if (modelIds.length === 0) throw new Error("Usage: eval.ts <model-id> [<model-id> ...]");

const DIR = "tests/fixtures/checks";
const files = (await readdir(DIR)).filter((f) => f.endsWith(".jpg")).sort();

const norm = (s: string | null) => (s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

const same: Record<Field, (got: Truth, want: Truth) => boolean> = {
  payee: (g, w) => norm(g.payee) === norm(w.payee),
  amount: (g, w) => g.amount !== null && w.amount !== null && Math.abs(g.amount - w.amount) < 0.005,
  date: (g, w) => g.date === w.date,
  checkNumber: (g, w) => norm(g.checkNumber) === norm(w.checkNumber),
};
const fields = Object.keys(same) as Field[];

console.log("| Model | Payee | Amount | Date | Check no. | All 4 | Failures | Avg s |");
console.log("|---|---|---|---|---|---|---|---|");

for (const modelId of modelIds) {
  const extractor = createBedrockExtractor({
    region: env.AWS_REGION,
    modelId,
    timeoutMs: env.BEDROCK_TIMEOUT_MS,
  });

  const hits: Record<Field, number> = { payee: 0, amount: 0, date: 0, checkNumber: 0 };
  let allCorrect = 0;
  let failures = 0;
  let totalMs = 0;

  for (const file of files) {
    const want = JSON.parse(
      await readFile(join(DIR, file.replace(".jpg", ".json")), "utf8"),
    ) as Truth;
    // същата подготовка като в продукция
    const image = await preprocessImage(await readFile(join(DIR, file)));

    const started = performance.now();
    try {
      const got = await extractor.extract(image);
      let correct = 0;
      for (const field of fields) {
        if (same[field](got, want)) {
          hits[field]++;
          correct++;
        } else {
          console.error(
            `  [${modelId}] ${file}: ${field} expected ${String(want[field])}, got ${String(got[field])}`,
          );
        }
      }
      if (correct === fields.length) allCorrect++;
    } catch (error) {
      failures++;
      console.error(
        `  [${modelId}] ${file}: failed`,
        error instanceof Error ? error.message : error,
      );
    }
    totalMs += performance.now() - started;
  }

  const n = files.length;
  const pct = (x: number) => `${Math.round((x / n) * 100)}%`;
  console.log(
    `| ${modelId} | ${pct(hits.payee)} | ${pct(hits.amount)} | ${pct(hits.date)} | ` +
      `${pct(hits.checkNumber)} | ${pct(allCorrect)} | ${failures} | ${(totalMs / n / 1000).toFixed(1)} |`,
  );
}
