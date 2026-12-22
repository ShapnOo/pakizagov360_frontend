import type { PriorityLevel } from "@/components/shared/feedback/PriorityBadge";
import type { SecurityLevel } from "@/components/shared/feedback/SecurityBadge";
import type { PotroType, RetentionClass } from "@/modules/e-office/types/eOfficeTypes";

export const PRIORITY_SLA_DAYS: Record<PriorityLevel, number> = {
  TOP_PRIORITY: 1,
  IMMEDIATE: 2,
  URGENT: 3,
  REMINDER: 3,
  ORDINARY: 7,
};

export const PRIORITY_OPTIONS: { value: PriorityLevel; labelEn: string; labelBn: string }[] = [
  { value: "TOP_PRIORITY", labelEn: "Top Priority (1 Day)", labelBn: "সর্বোচ্চ অগ্রাধিকার (১ দিন)" },
  { value: "IMMEDIATE", labelEn: "Immediate (2 Days)", labelBn: "অবিলম্বে (২ দিন)" },
  { value: "URGENT", labelEn: "Urgent (3 Days)", labelBn: "জরুরি (৩ দিন)" },
  { value: "REMINDER", labelEn: "Reminder (Flagged)", labelBn: "তাগিদপত্র" },
  { value: "ORDINARY", labelEn: "Ordinary (7 Days)", labelBn: "সাধারণ (৭ দিন)" },
];

export const SECURITY_OPTIONS: { value: SecurityLevel; labelEn: string; labelBn: string }[] = [
  { value: "ORDINARY", labelEn: "Ordinary", labelBn: "সাধারণ" },
  { value: "RESTRICTED", labelEn: "Restricted", labelBn: "সীমিত" },
  { value: "CONFIDENTIAL", labelEn: "Confidential", labelBn: "একান্ত গোপনীয়" },
  { value: "SECRET", labelEn: "Secret", labelBn: "গোপনীয়" },
  { value: "TOP_SECRET", labelEn: "Top Secret", labelBn: "অতি গোপনীয়" },
  { value: "SPECIAL_SECRET", labelEn: "Special Secret", labelBn: "বিশেষ গোপনীয়" },
];

export const RETENTION_META: Record<
  RetentionClass,
  { labelEn: string; labelBn: string; years: number | null }
> = {
  CLASS_A: { labelEn: "Class A — Permanent", labelBn: "ক শ্রেণি — চিরস্থায়ী", years: null },
  CLASS_B: { labelEn: "Class B — 12 Years", labelBn: "খ শ্রেণি — ১২ বছর", years: 12 },
  CLASS_C: { labelEn: "Class C — 5 Years", labelBn: "গ শ্রেণি — ৫ বছর", years: 5 },
  CLASS_D: { labelEn: "Class D — 3 Years", labelBn: "ঘ শ্রেণি — ৩ বছর", years: 3 },
};

export const POTRO_TYPE_OPTIONS: { value: PotroType; labelEn: string; labelBn: string }[] = [
  { value: "OFFICIAL_LETTER", labelEn: "Official Letter", labelBn: "সরকারি পত্র" },
  { value: "OFFICE_MEMO", labelEn: "Office Memorandum", labelBn: "অফিস স্মারক" },
  { value: "OFFICE_ORDER", labelEn: "Office Order", labelBn: "অফিস আদেশ" },
  { value: "CIRCULAR", labelEn: "Circular", labelBn: "পরিপত্র" },
  { value: "NOTIFICATION", labelEn: "Notification / Gazette", labelBn: "প্রজ্ঞাপন" },
  { value: "DO_LETTER", labelEn: "DO Letter", labelBn: "আধা-সরকারি পত্র" },
  { value: "UO_NOTE", labelEn: "UO Note", labelBn: "ইউ.ও. নোট" },
  { value: "PUBLIC_NOTICE", labelEn: "Public Notice", labelBn: "বিজ্ঞপ্তি" },
  { value: "SUMMARY", labelEn: "Summary", labelBn: "সারসংক্ষেপ" },
  { value: "REMINDER", labelEn: "Reminder", labelBn: "তাগিদপত্র" },
];

export const SUBJECT_CODES: { code: string; labelEn: string; labelBn: string }[] = [
  { code: "01", labelEn: "General Administration", labelBn: "সাধারণ প্রশাসন" },
  { code: "04", labelEn: "Litigation & Legal", labelBn: "মামলা ও আইনগত" },
  { code: "07", labelEn: "Procurement & Tender", labelBn: "ক্রয় ও দরপত্র" },
  { code: "08", labelEn: "Leave & Transfer", labelBn: "ছুটি ও বদলি" },
  { code: "12", labelEn: "Training & Scholarship", labelBn: "প্রশিক্ষণ ও বৃত্তি" },
  { code: "13", labelEn: "Pension & Retirement", labelBn: "পেনশন ও অবসর" },
  { code: "20", labelEn: "Budget & Finance", labelBn: "বাজেট ও অর্থ" },
  { code: "25", labelEn: "ICT & e-Governance", labelBn: "আইসিটি ও ই-গভর্ন্যান্স" },
];

export const CANNED_REMARKS: { id: string; bn: string; en: string }[] = [
  { id: "r1", bn: "অনুমোদিত।", en: "Approved." },
  { id: "r2", bn: "নথিজাত করা হলো।", en: "Filed for record." },
  { id: "r3", bn: "মতামতের জন্য প্রেরণ করা হলো।", en: "Forwarded for opinion." },
  { id: "r4", bn: "খসড়া পত্র উপস্থাপন করুন।", en: "Please put up a draft letter." },
  { id: "r5", bn: "বিধি মোতাবেক ব্যবস্থা নিন।", en: "Take necessary action as per rules." },
  { id: "r6", bn: "আলোচনা করুন।", en: "Please discuss." },
];
