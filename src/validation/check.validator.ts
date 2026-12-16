import type { Extraction, ScanResponse } from "../llm/check.schema.js";

const MAX_AMOUNT = 1_000_000;
const MAX_PAYEE_LENGTH = 100;
const DAY_MS = 86_400_000;
const DAYS_IN_YEAR = 365;

const isoDay = (d: Date) => d.toISOString().slice(0, 10); // "2026-03-05"
const addDays = (d: Date, days: number) => new Date(d.getTime() + days * DAY_MS);

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && isoDay(parsed) === value;
}

export function validateCheck(extraction: Extraction, today = new Date()): ScanResponse {
  const warnings: string[] = [];

  const payee = extraction.payee?.trim().slice(0, MAX_PAYEE_LENGTH) || null;
  if (!payee) warnings.push("The payee was not read");

  let amount: number | null = null;
  if (extraction.amount === null) {
    warnings.push("The amount was not read");
  } else if (
    !Number.isFinite(extraction.amount) ||
    extraction.amount <= 0 ||
    extraction.amount > MAX_AMOUNT
  ) {
    warnings.push("The amount looks implausible, please enter it manually");
  } else {
    amount = Math.round(extraction.amount * 100) / 100;
  }

  if (extraction.amountsAgree === false) {
    warnings.push("The amount in digits and in words differ, check the check carefully");
  }

  let date: string | null = null;
  if (extraction.date === null) {
    warnings.push("The date was not read");
  } else if (!isRealDate(extraction.date)) {
    warnings.push("The date was not valid, please enter it manually");
  } else {
    date = extraction.date;
    if (date > isoDay(addDays(today, 1))) warnings.push("The date is in the future");
    else if (date < isoDay(addDays(today, -DAYS_IN_YEAR))) {
      warnings.push("The date is more than a year ago");
    }
  }

  const checkNumber = extraction.checkNumber?.trim() || null;

  return { payee, amount, date, checkNumber, warnings };
}
