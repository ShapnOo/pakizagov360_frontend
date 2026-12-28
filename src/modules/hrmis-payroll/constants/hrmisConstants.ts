export const HRMIS_STORAGE_KEY = "pakiza_gov360_hrmis_v1";

export const HRMIS_MAIN_USER = {
  id: "usr-tahmid",
  name: "Tahmid Afsar Shapno",
  nameBn: "তাহমিদ আফসার স্বপ্ন",
  initials: "TS",
  designation: "Cabinet Super Administrator & Chief HR Oversight",
  designationBn: "ক্যাবিনেট সুপার অ্যাডমিনিস্ট্রেটর ও প্রধান মানবসম্পদ তদারকি",
  officeId: "OFF-HQ-01",
  role: "SUPER_ADMIN",
} as const;

export type InstitutionType =
  | "MINISTRY_DIVISION"
  | "DIRECTORATE_DEPARTMENT"
  | "AUTONOMOUS_STATUTORY"
  | "DEVELOPMENT_PROJECT";

export type PensionSchemeType =
  | "GOVT_PENSION_GPF"
  | "CPF_GRATUITY"
  | "UNIVERSAL_PENSION_PROTTOY";

export type HrmisRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "HR"
  | "EST"
  | "ACC"
  | "RO"
  | "LEGAL"
  | "AUTH"
  | "FIELD"
  | "UDC"
  | "AUD";

/**
 * National Pay Scale (NPS 2015) — Grade 1 to 20 Starting Basic Pay (BDT)
 */
export const NPS_2015_BASE_PAY: Record<number, { min: number; max: number; classLabel: string }> = {
  1: { min: 78000, max: 78000, classLabel: "Class I" },
  2: { min: 66000, max: 76490, classLabel: "Class I" },
  3: { min: 56500, max: 74400, classLabel: "Class I" },
  4: { min: 50000, max: 71200, classLabel: "Class I" },
  5: { min: 43000, max: 69850, classLabel: "Class I" },
  6: { min: 35500, max: 67010, classLabel: "Class I" },
  7: { min: 29000, max: 63410, classLabel: "Class I" },
  8: { min: 23000, max: 55470, classLabel: "Class I" },
  9: { min: 22000, max: 53060, classLabel: "Class I" },
  10: { min: 16000, max: 38640, classLabel: "Class II" },
  11: { min: 12500, max: 30230, classLabel: "Class III" },
  12: { min: 11300, max: 27300, classLabel: "Class III" },
  13: { min: 11000, max: 26590, classLabel: "Class III" },
  14: { min: 10200, max: 24680, classLabel: "Class III" },
  15: { min: 9700, max: 23490, classLabel: "Class III" },
  16: { min: 9300, max: 22490, classLabel: "Class III" },
  17: { min: 9000, max: 21800, classLabel: "Class IV" },
  18: { min: 8800, max: 21310, classLabel: "Class IV" },
  19: { min: 8500, max: 20570, classLabel: "Class IV" },
  20: { min: 8250, max: 20010, classLabel: "Class IV" },
};

export type HouseRentTier = "DHAKA_METRO" | "CITY_CORP_DIV" | "DISTRICT_OTHER";

export const HOUSE_RENT_TIER_LABELS: Record<HouseRentTier, string> = {
  DHAKA_METRO: "Dhaka Metropolitan",
  CITY_CORP_DIV: "City Corp / Divisional HQ",
  DISTRICT_OTHER: "District / Upazila / Other",
};

/**
 * MoPA July 2024 Revised Recruitment Quota Split (Supreme Court Appellate Division / Gazette)
 */
export const MOPA_QUOTA_JULY_2024 = [
  { code: "MERIT", labelEn: "Merit (Open)", labelBn: "মেধা (উন্মুক্ত)", pct: 93 },
  { code: "FF_CHILDREN", labelEn: "Freedom Fighter Children", labelBn: "মুক্তিযোদ্ধার সন্তান", pct: 5 },
  { code: "ETHNIC_MINORITY", labelEn: "Small Ethnic Groups", labelBn: "ক্ষুদ্র নৃ-গোষ্ঠী", pct: 1 },
  { code: "DISABLED_THIRD_GENDER", labelEn: "Physically Challenged & Third Gender", labelBn: "প্রতিবন্ধী ও তৃতীয় লিঙ্গ", pct: 1 },
] as const;

/**
 * GPF Configurable Slab-Based Profit Rates (FY 2025–26 / 2026–27)
 */
export const DEFAULT_GPF_PROFIT_SLABS = [
  { upToBdt: 1_500_000, ratePct: 13 },
  { upToBdt: 3_000_000, ratePct: 12 },
  { upToBdt: null, ratePct: 11 }, // Above 30 lakh
] as const;

/**
 * Statutory Payroll Defaults (BDT / %)
 */
export const PAYROLL_STATUTORY_DEFAULTS = {
  MEDICAL_ALLOWANCE_BDT: 1500,
  EDUCATION_ALLOWANCE_PER_CHILD_BDT: 500,
  EDUCATION_MAX_CHILDREN: 2,
  TIFFIN_ALLOWANCE_BDT: 200,
  WASHING_ALLOWANCE_BDT: 100,
  WELFARE_FUND_PCT: 1, // capped ~150 BDT
  WELFARE_FUND_MAX_BDT: 150,
  GROUP_INSURANCE_BDT: 100,
  CHARGE_ALLOWANCE_PCT: 10,
  CHARGE_ALLOWANCE_CAP_BDT: 1500,
  MIN_CHARGE_DAYS: 15,
  BOISHAKHI_PCT: 20,
  PENSION_SURRENDER_RATE: 230, // configurable 230–265 Tk per 1 BDT surrendered
  PENSION_COMMUTATION_SHARE: 0.5,
  GPF_MIN_PCT: 5,
  GPF_MAX_PCT: 25,
  GPF_REFUNDABLE_CAP_PCT: 75,
  GPF_HOUSE_BUILDING_CAP_PCT: 80,
  GPF_NON_REFUNDABLE_AGE: 52,
  RETIREMENT_AGE_GENERAL: 59,
  RETIREMENT_AGE_FF: 60,
  RETIREMENT_AGE_AUTONOMOUS: 65,
  PRL_MAX_MONTHS: 12,
  LUMP_GRANT_MAX_MONTHS: 18,
  CASUAL_LEAVE_ANNUAL_MAX: 20,
  CASUAL_LEAVE_CONTINUOUS_MAX: 10,
  CASUAL_LEAVE_CHT_MAX: 15,
  MATERNITY_LEAVE_MONTHS: 6,
  RR_LEAVE_DAYS: 15,
  RR_CYCLE_YEARS: 3,
} as const;

/**
 * Ex-Bangladesh Leave GO — 5 Mandatory Statutory Conditions
 */
export const EX_BD_GO_CONDITIONS = [
  "No financial involvement of the Government of Bangladesh in this travel.",
  "All pay and allowances shall be drawn in local currency (BDT) only.",
  "The officer must not overstay abroad beyond the sanctioned leave period.",
  "Mandatory departure and return joining reports must be submitted to the authority.",
  "Passport must remain valid beyond the intended return date.",
] as const;

/**
 * Discipline & Appeal Rules 2018 — Statutory Penalties
 */
export const RULES_2018_MINOR_PENALTIES = [
  "CENSURE",
  "WITHHOLDING_PROMOTION_OR_INCREMENT",
  "RECOVERY_OF_PECUNIARY_LOSS",
  "REDUCTION_TO_LOWER_STAGE",
] as const;

export const RULES_2018_MAJOR_PENALTIES = [
  "REDUCTION_IN_RANK",
  "COMPULSORY_RETIREMENT_PENALTY",
  "REMOVAL_FROM_SERVICE",
  "DISMISSAL_FROM_SERVICE",
] as const;

export const FAMILY_PENSION_CHECKLIST = [
  "Death Certificate (মৃত্যু সনদ)",
  "Warishan / Succession Certificate (ওয়ারিশান সনদ)",
  "Non-Marriage Certificate (পুনর্বিবাহ না করার প্রত্যয়ন)",
  "Pension Application Form-3",
  "Last Pay Certificate (LPC — Form ATC 5A)",
  "GPF Final Account Statement",
  "Verified Service Book (Form B)",
] as const;

export const ACR_GRADE_BANDS = [
  { min: 90, label: "Outstanding", labelBn: "অসাধারণ", legacyScale: 4 },
  { min: 80, label: "Very Good", labelBn: "অত্যন্ত উত্তম", legacyScale: 3 },
  { min: 70, label: "Good", labelBn: "উত্তম", legacyScale: 2 },
  { min: 60, label: "Average", labelBn: "চলতি মান", legacyScale: 1 },
  { min: 0, label: "Below Average", labelBn: "নিম্নমান", legacyScale: 0 },
] as const;

export function scoreToAcrGrade(scoreNumeric: number): string {
  return ACR_GRADE_BANDS.find((b) => scoreNumeric >= b.min)?.label ?? "Below Average";
}
