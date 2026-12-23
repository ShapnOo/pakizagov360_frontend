import type { PriorityLevel } from "@/components/shared/feedback/PriorityBadge";
import type { EOfficeRole } from "@/stores/useAppStore";

export type DateRangeKey = "7d" | "30d" | "90d" | "1y";
export type ScopeKey = "MY_DESK" | "MY_SECTION" | "FULL_OFFICE";

export interface StuckQueueRow {
  id: string;
  refNo: string;
  itemType: "NOTHI" | "DAK";
  subjectEn: string;
  subjectBn: string;
  sectionId: string;
  sectionEn: string;
  sectionBn: string;
  holderNameEn: string;
  holderNameBn: string;
  holderPostEn: string;
  holderPostBn: string;
  daysStuck: number;
  priority: PriorityLevel;
  to: string;
}

export const WING_SECTIONS = [
  { id: "ALL", labelEn: "All Sections", labelBn: "সকল শাখা" },
  { id: "admin-1", labelEn: "Administration-1", labelBn: "প্রশাসন-১" },
  { id: "establishment", labelEn: "Establishment", labelBn: "সংস্থাপন" },
  { id: "budget", labelEn: "Budget & Audit", labelBn: "বাজেট ও নিরীক্ষা" },
  { id: "procurement", labelEn: "Procurement", labelBn: "ক্রয় শাখা" },
  { id: "ict", labelEn: "ICT & e-Gov", labelBn: "আইসিটি ও ই-গভ" },
  { id: "legal", labelEn: "Legal Affairs", labelBn: "আইন শাখা" },
];

export const TREND_SERIES_BY_RANGE: Record<
  Exclude<DateRangeKey, "7d">,
  { label: string; inflow: number; disposed: number }[]
> = {
  "30d": [
    { label: "23 Nov", inflow: 42, disposed: 38 },
    { label: "27 Nov", inflow: 51, disposed: 44 },
    { label: "01 Dec", inflow: 48, disposed: 46 },
    { label: "05 Dec", inflow: 63, disposed: 55 },
    { label: "09 Dec", inflow: 57, disposed: 59 },
    { label: "13 Dec", inflow: 66, disposed: 61 },
    { label: "17 Dec", inflow: 54, disposed: 58 },
    { label: "22 Dec", inflow: 60, disposed: 57 },
  ],
  "90d": [
    { label: "W1 Oct", inflow: 215, disposed: 198 },
    { label: "W3 Oct", inflow: 242, disposed: 229 },
    { label: "W1 Nov", inflow: 268, disposed: 244 },
    { label: "W3 Nov", inflow: 251, disposed: 262 },
    { label: "W1 Dec", inflow: 289, disposed: 271 },
    { label: "W3 Dec", inflow: 274, disposed: 280 },
  ],
  "1y": [
    { label: "Jan", inflow: 420, disposed: 395 },
    { label: "Feb", inflow: 390, disposed: 378 },
    { label: "Mar", inflow: 465, disposed: 442 },
    { label: "Apr", inflow: 440, disposed: 430 },
    { label: "May", inflow: 488, disposed: 461 },
    { label: "Jun", inflow: 530, disposed: 518 },
    { label: "Jul", inflow: 495, disposed: 472 },
    { label: "Aug", inflow: 512, disposed: 498 },
    { label: "Sep", inflow: 548, disposed: 521 },
    { label: "Oct", inflow: 526, disposed: 534 },
    { label: "Nov", inflow: 562, disposed: 545 },
    { label: "Dec", inflow: 584, disposed: 568 },
  ],
};

export const AGING_BUCKETS_BASE = [
  { nameEn: "0–3 Days", nameBn: "০–৩ দিন", value: 46, color: "var(--chart-2)" },
  { nameEn: "4–7 Days", nameBn: "৪–৭ দিন", value: 29, color: "var(--chart-1)" },
  { nameEn: "8–15 Days", nameBn: "৮–১৫ দিন", value: 18, color: "var(--chart-3)" },
  { nameEn: "16–30 Days", nameBn: "১৬–৩০ দিন", value: 11, color: "var(--chart-4)" },
  { nameEn: ">30 Days", nameBn: "৩০+ দিন", value: 8, color: "var(--chart-5)" },
];

export const SECTION_PENDING_BASE = [
  { id: "admin-1", nameEn: "Admin-1", nameBn: "প্রশাসন-১", pending: 28 },
  { id: "establishment", nameEn: "Estab.", nameBn: "সংস্থাপন", pending: 24 },
  { id: "budget", nameEn: "Budget", nameBn: "বাজেট", pending: 19 },
  { id: "procurement", nameEn: "Procure.", nameBn: "ক্রয়", pending: 16 },
  { id: "ict", nameEn: "ICT Cell", nameBn: "আইসিটি", pending: 14 },
  { id: "legal", nameEn: "Legal", nameBn: "আইন", pending: 11 },
];

export const STUCK_QUEUE_ROWS: StuckQueueRow[] = [
  {
    id: "st-1",
    refNo: "05.00.0000.130.08.0042.26",
    itemType: "NOTHI",
    subjectEn: "Inter-district transfer & joining approval proposal",
    subjectBn: "আন্তঃজেলা বদলি ও যোগদান অনুমোদনের প্রস্তাব",
    sectionId: "admin-1",
    sectionEn: "Administration-1",
    sectionBn: "প্রশাসন-১",
    holderNameEn: "Dr. Farhana Rahman",
    holderNameBn: "ড. ফারহানা রহমান",
    holderPostEn: "Joint Secretary",
    holderPostBn: "যুগ্ম সচিব",
    daysStuck: 34,
    priority: "TOP_PRIORITY",
    to: "/e-office/nothi/running",
  },
  {
    id: "st-2",
    refNo: "DAK-2026-00142",
    itemType: "DAK",
    subjectEn: "Audit objection reply regarding FY25 office equipment",
    subjectBn: "অর্থবছর ২৫-এর অফিস সরঞ্জাম সংক্রান্ত অডিট আপত্তির জবাব",
    sectionId: "budget",
    sectionEn: "Budget & Audit",
    sectionBn: "বাজেট ও নিরীক্ষা",
    holderNameEn: "Md. Kamrul Hasan",
    holderNameBn: "মোঃ কামরুল হাসান",
    holderPostEn: "Senior Assistant Secretary",
    holderPostBn: "সিনিয়র সহকারী সচিব",
    daysStuck: 26,
    priority: "IMMEDIATE",
    to: "/e-office/dak/official",
  },
  {
    id: "st-3",
    refNo: "05.00.0000.130.07.0119.26",
    itemType: "NOTHI",
    subjectEn: "Procurement tender evaluation for archive shelving units",
    subjectBn: "আর্কাইভ শেলফ ক্রয় দরপত্র মূল্যায়ন নথি",
    sectionId: "procurement",
    sectionEn: "Procurement",
    sectionBn: "ক্রয় শাখা",
    holderNameEn: "Nusrat Jahan",
    holderNameBn: "নুসরাত জাহান",
    holderPostEn: "Administrative Officer",
    holderPostBn: "প্রশাসনিক কর্মকর্তা",
    daysStuck: 19,
    priority: "URGENT",
    to: "/e-office/nothi/running",
  },
  {
    id: "st-4",
    refNo: "DAK-2026-00188",
    itemType: "DAK",
    subjectEn: "Citizen petition for pension sanction revision",
    subjectBn: "পেনশন মঞ্জুরি পুনর্বিবেচনার নাগরিক আবেদন",
    sectionId: "establishment",
    sectionEn: "Establishment",
    sectionBn: "সংস্থাপন",
    holderNameEn: "Sadia Afrin",
    holderNameBn: "সাদিয়া আফরিন",
    holderPostEn: "Audit Officer",
    holderPostBn: "নিরীক্ষা কর্মকর্তা",
    daysStuck: 14,
    priority: "REMINDER",
    to: "/e-office/dak/citizen",
  },
  {
    id: "st-5",
    refNo: "05.00.0000.130.04.0067.26",
    itemType: "NOTHI",
    subjectEn: "High Court writ compliance report & legal opinion",
    subjectBn: "উচ্চ আদালতের রিট বাস্তবায়ন প্রতিবেদন ও আইনগত মতামত",
    sectionId: "legal",
    sectionEn: "Legal Affairs",
    sectionBn: "আইন শাখা",
    holderNameEn: "Md. Kamrul Hasan",
    holderNameBn: "মোঃ কামরুল হাসান",
    holderPostEn: "Senior Assistant Secretary",
    holderPostBn: "সিনিয়র সহকারী সচিব",
    daysStuck: 9,
    priority: "URGENT",
    to: "/e-office/nothi/running",
  },
  {
    id: "st-6",
    refNo: "05.00.0000.130.20.0091.26",
    itemType: "NOTHI",
    subjectEn: "D-Nothi integration gateway SSL certificate renewal",
    subjectBn: "ডি-নথি ইন্টিগ্রেশন গেটওয়ে এসএসএল সনদ নবায়ন",
    sectionId: "ict",
    sectionEn: "ICT & e-Gov",
    sectionBn: "আইসিটি ও ই-গভ",
    holderNameEn: "Tahmid Afsar Shapno",
    holderNameBn: "তাহমিদ আফসার স্বপ্ন",
    holderPostEn: "System Administrator",
    holderPostBn: "সিস্টেম অ্যাডমিনিস্ট্রেটর",
    daysStuck: 5,
    priority: "ORDINARY",
    to: "/e-office/nothi/running",
  },
];

export const ROLE_SCOPE_MULTIPLIER: Record<EOfficeRole, number> = {
  SUPER_ADMIN: 1.0,
  ADMIN: 1.0,
  AUTH: 0.85,
  SO: 0.45,
  DA: 0.28,
  REG: 0.35,
  AUD: 0.9,
  INSP: 0.3,
  UDC: 0.25,
  RK: 0.4,
  SURV: 0.3,
  LEGAL: 0.5,
  FIN: 0.45,
  FIELD: 0.35,
  GRO: 0.7,
  CO: 0.45,
  INV: 0.35,
  APP_AUTH: 0.85,
};

export const SCOPE_MULTIPLIER: Record<ScopeKey, number> = {
  MY_DESK: 0.25,
  MY_SECTION: 0.55,
  FULL_OFFICE: 1.0,
};
