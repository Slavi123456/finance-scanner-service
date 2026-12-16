import { z } from "zod";

export const ExtractionSchema = z.object({
  payee: z
    .string()
    .nullable()
    .describe(
      "Who the check is payable to (the 'pay to the order of' line), exactly as written, or null",
    ),
  amount: z
    .number()
    .nullable()
    .describe(
      "Amount in digits as a plain number with a dot as decimal separator, e.g. 1234.5, or null",
    ),
  amountInWords: z.string().nullable().describe("The amount written in words, or null if absent"),
  amountsAgree: z
    .boolean()
    .nullable()
    .describe(
      "true if the digits and the words agree, false if they differ, null if one is missing or unreadable",
    ),
  date: z.string().nullable().describe("The date as YYYY-MM-DD, or null if missing or ambiguous"),
  checkNumber: z.string().nullable().describe("The check number, or null"),
});
export type Extraction = z.infer<typeof ExtractionSchema>;

export const ScanResponseSchema = z.object({
  payee: z.string().nullable(),
  amount: z.number().nullable(),
  date: z.string().nullable(),
  checkNumber: z.string().nullable(),
  warnings: z.array(z.string()), // човешки текстове, които фронтендът показва
});
export type ScanResponse = z.infer<typeof ScanResponseSchema>;
