import { describe, expect, it } from "vitest";
import type { Extraction } from "../../src/llm/check.schema.js";
import { validateCheck } from "../../src/validation/check.validator.js";

const today = new Date("2026-06-01T12:00:00Z");

const good: Extraction = {
  payee: "Lidl",
  amount: 12.5,
  amountInWords: "twelve and 50/100",
  amountsAgree: true,
  date: "2026-05-20",
  checkNumber: "1042",
};

describe("validateCheck", () => {
  it("accepts a clean extraction without warnings", () => {
    expect(validateCheck(good, today)).toEqual({
      payee: "Lidl",
      amount: 12.5,
      date: "2026-05-20",
      checkNumber: "1042",
      warnings: [],
    });
  });

  it("warns when digits and words disagree but keeps the amount", () => {
    const result = validateCheck({ ...good, amountsAgree: false }, today);
    expect(result.amount).toBe(12.5);
    expect(result.warnings.join(" ")).toMatch(/digits and in words/);
  });

  it("drops an impossible date", () => {
    const result = validateCheck({ ...good, date: "2026-02-30" }, today);
    expect(result.date).toBeNull();
    expect(result.warnings.join(" ")).toMatch(/date/i);
  });

  it("warns about a date in the future but keeps it", () => {
    const result = validateCheck({ ...good, date: "2026-09-01" }, today);
    expect(result.date).toBe("2026-09-01");
    expect(result.warnings).toContain("The date is in the future");
  });

  it("drops a negative or huge amount", () => {
    expect(validateCheck({ ...good, amount: -5 }, today).amount).toBeNull();
    expect(validateCheck({ ...good, amount: 99_999_999 }, today).amount).toBeNull();
  });

  it("turns missing fields into warnings", () => {
    const result = validateCheck(
      {
        payee: null,
        amount: null,
        amountInWords: null,
        amountsAgree: null,
        date: null,
        checkNumber: null,
      },
      today,
    );
    expect(result.warnings).toHaveLength(3);
  });
});
