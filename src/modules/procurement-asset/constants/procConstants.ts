export const PROCUREMENT_METHODS = [
  "OTM",
  "LTM",
  "RFQ",
  "DPM",
  "TWO_STAGE",
  "ONE_STAGE_TWO_ENVELOPE",
  "REVERSE_AUCTION",
  "FRAMEWORK",
  "QCBS",
  "FBS",
  "LCS",
  "QBS",
  "SSS",
  "IC",
] as const;
export type ProcurementMethod = (typeof PROCUREMENT_METHODS)[number];

export const PPR_RULE_78_4_WINDOWS = [
  { maxValueBdt: 10_000_000, minDays: 10, label: "≤ BDT 1 Cr → 10 days" },
  { maxValueBdt: 50_000_000, minDays: 14, label: "BDT 1–5 Cr → 14 days" },
  { maxValueBdt: 300_000_000, minDays: 21, label: "BDT 5–30 Cr → 21 days" },
  { maxValueBdt: Infinity, minDays: 28, label: "> BDT 30 Cr → 28 days" },
] as const;

export const PPR_2025_THRESHOLDS = {
  rfqGoodsMaxBdt: 1_000_000,       // 10 Lakh
  ltmGoodsMaxBdt: 5_000_000,       // 50 Lakh
  ltmWorksMaxBdt: 50_000_000,      // 5 Crore
  validityMinDays: 60,
  validityMaxDays: 150,
  altThresholdRatio: 0.8,          // < 80% of sealed Official Cost Estimate triggers ALT check
  capitalizationThresholdBdt: 25_000,
} as const;

export const NBR_VDS_SCHEDULE = [
  { code: "PROCUREMENT_10", label: "Procurement Provider (10%)", ratePct: 10 },
  { code: "WORKS_10", label: "Construction / Works (10%)", ratePct: 10 },
  { code: "ITES_5", label: "IT Enabled Services / Software (5%)", ratePct: 5 },
  { code: "STANDARD_15", label: "Standard Service / Supply (15%)", ratePct: 15 },
  { code: "STARTUP_EXEMPT", label: "Registered Start-up Exempt (Jul 2026 Rule)", ratePct: 0 },
  { code: "UTILITY_MEDICINE_EXEMPT", label: "Utility / Medicine Trader Exempt (0%)", ratePct: 0 },
] as const;
export type VdsCategoryCode = (typeof NBR_VDS_SCHEDULE)[number]["code"];

export const MOPA_FUEL_CEILINGS = {
  ADMIN_POOL: { label: "General Admin Pool", liquidLiters: 140, cngCubicM: 210 },
  ENTITLED_OFFICER: { label: "Entitled Officer (JS/DS+)", liquidLiters: 200, cngCubicM: 300 },
  FIELD_UNO: { label: "Field / UNO / Inspection", liquidLiters: 230, cngCubicM: 320 },
  austerityCutPct: 20,
} as const;

export const PACKAGE_STAGE_META: Record<
  string,
  { labelEn: string; labelBn: string; className: string }
> = {
  APP_PLANNED: { labelEn: "APP Planned", labelBn: "এপিপি পরিকল্পিত", className: "bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/20" },
  REQUISITION_APPROVED: { labelEn: "Req. Approved", labelBn: "চাহিদা অনুমোদিত", className: "bg-info/12 text-info border-info/25" },
  DOCUMENT_READY: { labelEn: "Doc Ready", labelBn: "দলিল প্রস্তুত", className: "bg-primary/10 text-primary border-primary/25" },
  PUBLISHED_EGP: { labelEn: "Published (e-GP)", labelBn: "ই-জিপি প্রকাশিত", className: "bg-blue-500/12 text-blue-700 dark:text-blue-400 border-blue-500/25" },
  OPENED_TOC: { labelEn: "Opened (TOC)", labelBn: "উন্মুক্ত (টিওসি)", className: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-400 border-indigo-500/25" },
  UNDER_EVALUATION: { labelEn: "Evaluating (TEC)", labelBn: "মূল্যায়ন (টিইসি)", className: "bg-warning/15 text-amber-800 dark:text-warning border-warning/30" },
  AWARD_APPROVED: { labelEn: "Award Approved", labelBn: "অনুমোদিত", className: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25" },
  NOA_ISSUED: { labelEn: "NOA Issued", labelBn: "এনওএ জারি", className: "bg-teal-500/12 text-teal-700 dark:text-teal-400 border-teal-500/25" },
  CONTRACT_SIGNED: { labelEn: "Contract Signed", labelBn: "চুক্তি স্বাক্ষরিত", className: "bg-violet/12 text-violet border-violet/25" },
  IN_EXECUTION: { labelEn: "In Execution", labelBn: "চলমান", className: "bg-sky-500/12 text-sky-700 dark:text-sky-400 border-sky-500/25" },
  COMPLETED: { labelEn: "Completed", labelBn: "সম্পন্ন", className: "bg-success/15 text-success border-success/25" },
  CLOSED: { labelEn: "Closed", labelBn: "বন্ধ", className: "bg-muted text-muted-foreground border-border" },
  COMPLAINT_PAUSED: { labelEn: "Complaint Paused", labelBn: "অভিযোগে স্থগিত", className: "bg-destructive/15 text-destructive border-destructive/25" },
  CANCELLED_RETENDER: { labelEn: "Cancelled / Retender", labelBn: "বাতিল / পুনঃদরপত্র", className: "bg-rose/15 text-rose border-rose/25" },
};
