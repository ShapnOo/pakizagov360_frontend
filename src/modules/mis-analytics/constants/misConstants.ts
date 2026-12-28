export type DataClassification = "PUBLIC" | "INTERNAL" | "CONFIDENTIAL";

export type MisSourceModule =
  | "EOFFICE"
  | "CITIZEN_PORTAL"
  | "REVENUE"
  | "LAND"
  | "LICENSING"
  | "PROCUREMENT"
  | "HRMIS"
  | "BUDGET"
  | "GRIEVANCE"
  | "EXTERNAL";

export const MIS_FISCAL_YEARS = ["2026-27", "2025-26", "2024-25"] as const;

export const MIS_QUARTERS = [
  { code: "Q1", labelEn: "Q1 (Jul–Sep)", labelBn: "১ম প্রান্তিক (জুলাই–সেপ্টেম্বর)" },
  { code: "Q2", labelEn: "Q2 (Oct–Dec)", labelBn: "২য় প্রান্তিক (অক্টোবর–ডিসেম্বর)" },
  { code: "Q3", labelEn: "Q3 (Jan–Mar)", labelBn: "৩য় প্রান্তিক (জানুয়ারি–মার্চ)" },
  { code: "Q4", labelEn: "Q4 (Apr–Jun)", labelBn: "৪র্থ প্রান্তিক (এপ্রিল–জুন)" },
] as const;

export const MIS_SOURCE_MODULES: { code: MisSourceModule; labelEn: string; labelBn: string; route: string }[] = [
  { code: "EOFFICE", labelEn: "e-Office & e-File", labelBn: "ই-অফিস ও ই-ফাইল", route: "/e-office/dashboard" },
  { code: "CITIZEN_PORTAL", labelEn: "Citizen Services", labelBn: "নাগরিক সেবা", route: "/citizen-services/dashboard" },
  { code: "LAND", labelEn: "Land & Property", labelBn: "ভূমি ও সম্পত্তি", route: "/land-property/dashboard" },
  { code: "LICENSING", labelEn: "Licensing & Permit", labelBn: "লাইসেন্স ও পারমিট", route: "/licensing/dashboard" },
  { code: "GRIEVANCE", labelEn: "Grievance & GRS", labelBn: "অভিযোগ ও জিআরএস", route: "/grievance/dashboard" },
  { code: "REVENUE", labelEn: "Revenue & e-Payment", labelBn: "রাজস্ব ও ই-পেমেন্ট", route: "/revenue/dashboard" },
  { code: "BUDGET", labelEn: "Budget & ADP", labelBn: "বাজেট ও এডিপি", route: "/budget/dashboard" },
  { code: "PROCUREMENT", labelEn: "Procurement & Asset", labelBn: "ক্রয় ও সম্পদ", route: "/procurement/dashboard" },
  { code: "HRMIS", labelEn: "HRMIS & Payroll", labelBn: "এইচআরএমআইএস ও পে-রোল", route: "/hrmis/dashboard" },
  { code: "EXTERNAL", labelEn: "External National System", labelBn: "বাহ্যিক জাতীয় সিস্টেম", route: "/mis/governance/sources" },
];

export const CLASSIFICATION_RANK: Record<DataClassification, number> = {
  PUBLIC: 1,
  INTERNAL: 2,
  CONFIDENTIAL: 3,
};

export const CLASSIFICATION_META: Record<
  DataClassification,
  { labelEn: string; labelBn: string; className: string }
> = {
  PUBLIC: {
    labelEn: "Public",
    labelBn: "উন্মুক্ত",
    className: "bg-emerald-500/12 text-emerald-700 border-emerald-500/30",
  },
  INTERNAL: {
    labelEn: "Internal",
    labelBn: "অভ্যন্তরীণ",
    className: "bg-sky-500/12 text-sky-700 border-sky-500/30",
  },
  CONFIDENTIAL: {
    labelEn: "Confidential",
    labelBn: "গোপনীয়",
    className: "bg-destructive/12 text-destructive border-destructive/30",
  },
};

export const ROOT_CAUSE_CATEGORIES = [
  { value: "STAFF_SHORTAGE", label: "Staff Shortage / Vacancy" },
  { value: "PROCUREMENT_DELAY", label: "Procurement / Tender Delay" },
  { value: "BUDGET_RELEASE", label: "Budget Release / Fund Hold" },
  { value: "IT_DATA_GAP", label: "IT / Data Feed Gap" },
  { value: "LEGAL_STAY", label: "Court Stay / Legal Issue" },
  { value: "OTHER", label: "Other Operational Reason" },
] as const;

export const EXTERNAL_SYSTEMS = [
  "iBAS++",
  "e-GP / PROMIS",
  "GEMS",
  "D-Nothi",
  "GRS",
  "IMED",
] as const;

export const EXTERNAL_RECIPIENT_BODIES = [
  "Cabinet Division",
  "Finance Division",
  "IMED",
  "Planning Commission",
  "BBS",
  "Parliamentary Standing Committee",
] as const;

export const BD_DIVISIONS = [
  "Dhaka",
  "Chattogram",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Sylhet",
  "Rangpur",
  "Mymensingh",
] as const;

export const OPEN_DATA_TOPICS = [
  "Governance",
  "Finance",
  "Infrastructure",
  "Society",
  "Land",
  "Health",
  "Education",
] as const;

export const FIVE_ACCOUNTABILITY_TOOLS_LIST = [
  { key: "CHARTER", nameEn: "Citizen's Charter", nameBn: "সেবা প্রদান প্রতিশ্রুতি" },
  { key: "GRS", nameEn: "Grievance Redress System (GRS)", nameBn: "অভিযোগ প্রতিকার ব্যবস্থা" },
  { key: "NIS", nameEn: "National Integrity Strategy (NIS)", nameBn: "জাতীয় শুদ্ধাচার কৌশল" },
  { key: "RTI", nameEn: "RTI Proactive Disclosure", nameBn: "স্বপ্রণোদিত তথ্য প্রকাশ নির্দেশিকা" },
  { key: "EGOV", nameEn: "e-Governance & Innovation", nameBn: "ই-গভর্ন্যান্স ও উদ্ভাবন" },
] as const;

export const MIS_STORAGE_KEY = "pakiza_gov360_mis_v1";
