import { toBanglaDigits } from "./banglaDigits";

const BN_MONTHS = [
  "বৈশাখ",
  "জ্যৈষ্ঠ",
  "আষাঢ়",
  "শ্রাবণ",
  "ভাদ্র",
  "আশ্বিন",
  "কার্তিক",
  "অগ্রহায়ণ",
  "পৌষ",
  "মাঘ",
  "ফাল্গুন",
  "চৈত্র",
];

const GREG_MONTHS_BN = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Converts a Gregorian date (ISO string or Date) into the revised Bangladesh
 * Bangla Calendar (বঙ্গাব্দ) format, e.g. "৭ পৌষ ১৪৩৩".
 */
export function toBanglaDate(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "";

  const gYear = date.getFullYear();
  const gMonth = date.getMonth(); // 0-indexed
  const gDay = date.getDate();

  // Bangla New Year (1 Boishakh) starts on 14 April in Bangladesh
  const pohelaBoishakh = new Date(gYear, 3, 14);
  const bYear = date >= pohelaBoishakh ? gYear - 593 : gYear - 594;

  const refYear = date >= pohelaBoishakh ? gYear : gYear - 1;
  const startOfBYear = new Date(refYear, 3, 14);
  const diffDays = Math.floor(
    (Date.UTC(gYear, gMonth, gDay) -
      Date.UTC(startOfBYear.getFullYear(), startOfBYear.getMonth(), startOfBYear.getDate())) /
      86_400_000,
  );

  // Revised BD calendar: first 6 months = 31 days, next 5 = 30 days, Falgun = 30 in leap year
  const falgunDays = isLeapYear(refYear + 1) ? 30 : 29;
  const monthLengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunDays, 30];

  let remaining = diffDays;
  let bMonthIdx = 0;
  for (let i = 0; i < 12; i++) {
    if (remaining < monthLengths[i]) {
      bMonthIdx = i;
      break;
    }
    remaining -= monthLengths[i];
  }
  const bDay = remaining + 1;

  return `${toBanglaDigits(bDay)} ${BN_MONTHS[bMonthIdx]} ${toBanglaDigits(bYear)}`;
}

export function formatGregorianDateBn(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "";
  return `${toBanglaDigits(date.getDate())} ${GREG_MONTHS_BN[date.getMonth()]} ${toBanglaDigits(date.getFullYear())}`;
}

export function formatShortDate(input: string | Date, language: "en" | "bn" = "en"): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "";
  if (language === "bn") return formatGregorianDateBn(date);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDualGovtDate(input: string | Date): {
  bangla: string;
  gregorianBn: string;
  gregorianEn: string;
} {
  return {
    bangla: toBanglaDate(input),
    gregorianBn: formatGregorianDateBn(input),
    gregorianEn: formatShortDate(input, "en"),
  };
}
