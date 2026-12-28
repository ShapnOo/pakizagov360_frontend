export const SURVEY_TYPES = ["CS", "SA", "RS", "BS", "CITY", "BDS", "MUTATION"] as const;
export type SurveyType = (typeof SURVEY_TYPES)[number];

export const ACQUISITION_MODES = [
  { value: "PURCHASE", labelEn: "Purchase", labelBn: "ক্রয়" },
  { value: "ACQUISITION", labelEn: "Land Acquisition", labelBn: "ভূমি অধিগ্রহণ" },
  { value: "ALLOTMENT", labelEn: "Government Allotment", labelBn: "সরকারি বরাদ্দ" },
  { value: "TRANSFER", labelEn: "Inter-Office Transfer", labelBn: "দপ্তরান্তরে হস্তান্তর" },
  { value: "DONATION", labelEn: "Donation / Gift", labelBn: "দান / হেবা" },
  { value: "INHERITANCE", labelEn: "Inheritance / Vesting", labelBn: "উত্তরাধিকার / ন্যস্ত" },
  { value: "OTHER", labelEn: "Other", labelBn: "অন্যান্য" },
] as const;

export const LAND_CLASSES = [
  { value: "VITA", labelEn: "Vita (Homestead)", labelBn: "ভিটা / বাস্তু" },
  { value: "NAL", labelEn: "Nal (Agricultural)", labelBn: "নাল (কৃষি)" },
  { value: "COMMERCIAL", labelEn: "Commercial / Urban", labelBn: "বাণিজ্যিক / নগর" },
  { value: "INDUSTRIAL", labelEn: "Industrial", labelBn: "শিল্প" },
  { value: "PUKUR", labelEn: "Pukur (Waterbody)", labelBn: "পুকুর / জলাশয়" },
  { value: "INSTITUTIONAL", labelEn: "Institutional / Office", labelBn: "প্রাতিষ্ঠানিক / দাপ্তরিক" },
  { value: "KHAS", labelEn: "Khas / Road", labelBn: "খাস / রাস্তা" },
] as const;

export const LAND_DOC_TYPES = [
  { value: "DEED", labelEn: "Registered Deed (Dalil)", labelBn: "রেজিস্ট্রিকৃত দলিল" },
  { value: "KHATIAN", labelEn: "Khatian", labelBn: "খতিয়ান" },
  { value: "PORCHA", labelEn: "Porcha", labelBn: "পর্চা" },
  { value: "MOUZA_MAP", labelEn: "Mouza Map (Naksha)", labelBn: "মৌজা নকশা" },
  { value: "ALLOTMENT_ORDER", labelEn: "Allotment Order", labelBn: "বরাদ্দপত্র" },
  { value: "GAZETTE", labelEn: "Government Gazette", labelBn: "সরকারি গেজেট" },
  { value: "AGREEMENT", labelEn: "Lease / Agreement", labelBn: "চুক্তিপত্র / ইজারা" },
  { value: "DCR", labelEn: "DCR Receipt", labelBn: "ডিসিআর রসিদ" },
  { value: "DAKHILA", labelEn: "e-Dakhila / Tax Receipt", labelBn: "ই-দাখিলা / কর রসিদ" },
  { value: "COURT_ORDER", labelEn: "Court Order / Stay", labelBn: "আদালতের আদেশ / স্থগিতাদেশ" },
  { value: "OTHER", labelEn: "Other", labelBn: "অন্যান্য" },
] as const;

export const MUTATION_STATUS_META: Record<
  "COMPLETED" | "PENDING" | "IN_PROGRESS",
  { labelEn: string; labelBn: string; className: string }
> = {
  COMPLETED: {
    labelEn: "Mutated",
    labelBn: "নামজারি সম্পন্ন",
    className: "bg-success/15 text-success border-success/25",
  },
  IN_PROGRESS: {
    labelEn: "In Progress",
    labelBn: "চলমান",
    className: "bg-warning/15 text-amber-700 dark:text-warning border-warning/30",
  },
  PENDING: {
    labelEn: "Pending",
    labelBn: "বাকি",
    className: "bg-destructive/12 text-destructive border-destructive/25",
  },
};

export const POSSESSION_STATUS_META: Record<
  "OWN" | "LEASED" | "OTHER_OFFICE" | "ENCROACHED" | "VACANT",
  { labelEn: string; labelBn: string; className: string }
> = {
  OWN: {
    labelEn: "Own Use",
    labelBn: "নিজ দখলে",
    className: "bg-primary/12 text-primary border-primary/25",
  },
  LEASED: {
    labelEn: "Leased",
    labelBn: "ইজারাকৃত",
    className: "bg-violet/15 text-violet border-violet/25",
  },
  OTHER_OFFICE: {
    labelEn: "Other Office",
    labelBn: "অন্য দপ্তর",
    className: "bg-info/12 text-info border-info/25",
  },
  ENCROACHED: {
    labelEn: "Encroached",
    labelBn: "অবৈধ দখল",
    className: "bg-destructive/15 text-destructive border-destructive/25",
  },
  VACANT: {
    labelEn: "Vacant",
    labelBn: "খালি জমি",
    className: "bg-muted text-muted-foreground border-border",
  },
};

export const TAX_STATUS_META: Record<
  "UP_TO_DATE" | "DUE" | "EXEMPT",
  { labelEn: string; labelBn: string; className: string }
> = {
  UP_TO_DATE: {
    labelEn: "Paid",
    labelBn: "হালনাগাদ",
    className: "bg-success/15 text-success border-success/25",
  },
  DUE: {
    labelEn: "Tax Due",
    labelBn: "বকেয়া",
    className: "bg-rose/15 text-rose border-rose/25",
  },
  EXEMPT: {
    labelEn: "Exempt",
    labelBn: "মওকুফ",
    className: "bg-info/12 text-info border-info/25",
  },
};

export const EVICTION_RULES_1970 = {
  STANDARD_VACATE_DAYS: 30,
  PUBLIC_INTEREST_MIN_DAYS: 7,
  SECTION_10_APPEAL_DAYS: 30,
} as const;

export const KHATIAN_DISCLAIMER_EN =
  "Khatian is not a title deed of ownership — it is presumptive evidence of possession/right. Primary ownership deeds, allotment orders, or gazettes are preserved in the Document Vault.";
export const KHATIAN_DISCLAIMER_BN =
  "খতিয়ান মালিকানার দলিল নয় — এটি অধিকারের প্রামাণ্য রেকর্ড। মালিকানার মূল প্রমাণ হিসেবে দলিল, বরাদ্দপত্র বা গেজেট ডকুমেন্ট ভল্টে সংরক্ষিত থাকবে।";
