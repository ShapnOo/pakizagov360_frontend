import type { SensitivityLevel } from "@/components/shared/feedback/SensitivityBadge";

export const GRIEVANCE_STORAGE_KEY = "pakiza_gov360_grievance_v1";

export const GRIEVANCE_MAIN_USER = {
  id: "usr-tahmid",
  name: "Tahmid Afsar Shapno",
  nameBn: "তাহমিদ আফসার স্বপ্ন",
  initials: "TS",
  designation: "Cabinet Super Administrator & Chief GRO Oversight",
  designationBn: "ক্যাবিনেট সুপার অ্যাডমিনিস্ট্রেটর ও প্রধান জিআরও তদারকি",
  officeId: "OFF-HQ-01",
  role: "SUPER_ADMIN",
} as const;

export type GrievanceRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "GRO"
  | "CO"
  | "INV"
  | "LEGAL"
  | "APP_AUTH"
  | "AUTH"
  | "FIELD"
  | "UDC"
  | "REG"
  | "AUD";

export const GRIEVANCE_ROLE_LABELS: Record<GrievanceRole, { en: string; bn: string }> = {
  SUPER_ADMIN: { en: "Super Admin", bn: "সুপার অ্যাডমিন" },
  ADMIN: { en: "System Admin", bn: "সিস্টেম অ্যাডমিন" },
  GRO: { en: "Grievance Redress Officer (GRO)", bn: "অভিযোগ প্রতিকার কর্মকর্তা (GRO)" },
  CO: { en: "Case Officer", bn: "কেস অফিসার" },
  INV: { en: "Investigating Officer", bn: "তদন্তকারী কর্মকর্তা" },
  LEGAL: { en: "Legal / Whistleblower Focal", bn: "আইন ও সুরক্ষা ফোকাল" },
  APP_AUTH: { en: "Appellate Authority", bn: "আপিল কর্তৃপক্ষ" },
  AUTH: { en: "Approving Authority", bn: "অনুমোদনকারী কর্তৃপক্ষ" },
  FIELD: { en: "Field Officer", bn: "মাঠ কর্মকর্তা" },
  UDC: { en: "Helpdesk / Intake Desk", bn: "হেল্পডেস্ক / গ্রহণ ডেস্ক" },
  REG: { en: "Registry / Dak Clerk", bn: "রেজিস্ট্রি / ডাক করণিক" },
  AUD: { en: "Auditor / Oversight", bn: "নিরীক্ষক / তদারকি" },
};

export type ComplaintStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "TRIAGE"
  | "ASSIGNED"
  | "INVESTIGATING"
  | "HEARING_SCHEDULED"
  | "QUERY_SENT"
  | "INTERIM_REPLIED"
  | "DECISION_DRAFT"
  | "APPROVAL_PENDING"
  | "RETURNED"
  | "RESOLVED_REMEDY_PENDING"
  | "CLOSED"
  | "REJECTED_NON_MAINTAINABLE"
  | "APPEALED"
  | "REOPENED"
  | "TRANSFERRED"
  | "MERGED_DUPLICATE";

export const COMPLAINT_STATUS_META: Record<
  ComplaintStatus,
  { en: string; bn: string; tone: "neutral" | "info" | "warning" | "success" | "danger" }
> = {
  DRAFT: { en: "Draft", bn: "খসড়া", tone: "neutral" },
  SUBMITTED: { en: "Submitted", bn: "জমাকৃত", tone: "info" },
  TRIAGE: { en: "In Triage", bn: "ট্রায়াজাধীন", tone: "info" },
  ASSIGNED: { en: "Assigned", bn: "বণ্টনকৃত", tone: "info" },
  INVESTIGATING: { en: "Investigating", bn: "তদন্তাধীন", tone: "warning" },
  HEARING_SCHEDULED: { en: "Hearing Scheduled", bn: "শুনানি নির্ধারিত", tone: "warning" },
  QUERY_SENT: { en: "Query Sent", bn: "ব্যাখ্যা চাওয়া হয়েছে", tone: "warning" },
  INTERIM_REPLIED: { en: "Interim Replied", bn: "অন্তর্বর্তী জবাব প্রদত্ত", tone: "warning" },
  DECISION_DRAFT: { en: "Draft Decision", bn: "খসড়া সিদ্ধান্ত", tone: "info" },
  APPROVAL_PENDING: { en: "Approval Pending", bn: "অনুমোদনের অপেক্ষায়", tone: "warning" },
  RETURNED: { en: "Returned for Revision", bn: "সংশোধনের জন্য ফেরত", tone: "danger" },
  RESOLVED_REMEDY_PENDING: { en: "Resolved — Remedy Pending", bn: "প্রতিকার বাস্তবায়নাধীন", tone: "warning" },
  CLOSED: { en: "Closed", bn: "নিষ্পত্তিকৃত ও বন্ধ", tone: "success" },
  REJECTED_NON_MAINTAINABLE: { en: "Non-Maintainable", bn: "অগ্রহণযোগ্য / বাতিল", tone: "danger" },
  APPEALED: { en: "Appealed", bn: "আপিলকৃত", tone: "danger" },
  REOPENED: { en: "Reopened", bn: "পুনঃখোলা", tone: "warning" },
  TRANSFERRED: { en: "Transferred", bn: "স্থানান্তরিত", tone: "neutral" },
  MERGED_DUPLICATE: { en: "Merged Duplicate", bn: "একীভূত দ্বৈত", tone: "neutral" },
};

export type ComplaintPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT" | "LIFE_LIBERTY_24H";

export const PRIORITY_META: Record<
  ComplaintPriority,
  { en: string; bn: string; badgeClass: string }
> = {
  LOW: { en: "Low", bn: "নিম্ন", badgeClass: "bg-slate-100 text-slate-700 border-slate-300" },
  NORMAL: { en: "Normal", bn: "সাধারণ", badgeClass: "bg-blue-50 text-blue-700 border-blue-200" },
  HIGH: { en: "High", bn: "উচ্চ", badgeClass: "bg-amber-50 text-amber-800 border-amber-200" },
  URGENT: { en: "Urgent", bn: "জরুরি", badgeClass: "bg-orange-50 text-orange-800 border-orange-300" },
  LIFE_LIBERTY_24H: {
    en: "24h Life/Liberty",
    bn: "২৪ ঘণ্টা জরুরি",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300",
  },
};

export type IntakeChannel =
  | "CITIZEN_PORTAL"
  | "ANONYMOUS_PORTAL"
  | "HELPLINE_333"
  | "COUNTER_WALKIN"
  | "DAK_LETTER"
  | "EOFFICE_REFERRAL"
  | "EMAIL"
  | "ACC_106_REFERRAL";

export const INTAKE_CHANNEL_LABELS: Record<IntakeChannel, { en: string; bn: string }> = {
  CITIZEN_PORTAL: { en: "Citizen Portal", bn: "নাগরিক পোর্টাল" },
  ANONYMOUS_PORTAL: { en: "Anonymous Portal", bn: "বেনামী পোর্টাল" },
  HELPLINE_333: { en: "Helpline 333", bn: "হেল্পলাইন ৩৩৩" },
  COUNTER_WALKIN: { en: "Counter / Walk-in", bn: "কাউন্টার / সরাসরি" },
  DAK_LETTER: { en: "Dak / Postal Letter", bn: "ডাক / পত্র" },
  EOFFICE_REFERRAL: { en: "e-Office Referral", bn: "ই-অফিস রেফারেল" },
  EMAIL: { en: "Official Email", bn: "অফিসিয়াল ইমেইল" },
  ACC_106_REFERRAL: { en: "ACC (106) Referral", bn: "দুদক (১০৬) রেফারেল" },
};

export type RelatedModuleCode =
  | "NONE"
  | "E_OFFICE"
  | "CITIZEN_SERVICES"
  | "LAND"
  | "LICENSING"
  | "PROCUREMENT"
  | "HRMIS"
  | "MIS";

export const RELATED_MODULE_LABELS: Record<RelatedModuleCode, { en: string; bn: string }> = {
  NONE: { en: "General / Standalone", bn: "সাধারণ / স্বতন্ত্র" },
  E_OFFICE: { en: "e-Office (Nothi/Dak)", bn: "ই-অফিস (নথি/ডাক)" },
  CITIZEN_SERVICES: { en: "Citizen Portal Service", bn: "নাগরিক সেবা পোর্টাল" },
  LAND: { en: "Land & Property", bn: "ভূমি ও সম্পত্তি" },
  LICENSING: { en: "Licensing & Permits", bn: "লাইসেন্সিং ও পারমিট" },
  PROCUREMENT: { en: "Procurement & Asset", bn: "ক্রয় ও সম্পদ" },
  HRMIS: { en: "HRMIS & Payroll", bn: "মানবসম্পদ ও বেতন" },
  MIS: { en: "MIS & Analytics", bn: "এমআইএস ও বিশ্লেষণ" },
};

export const SENSITIVITY_OPTIONS: Array<{
  value: SensitivityLevel;
  labelEn: string;
  labelBn: string;
}> = [
  { value: "NORMAL", labelEn: "Normal", labelBn: "সাধারণ" },
  { value: "SENSITIVE", labelEn: "Sensitive (Restricted)", labelBn: "সংবেদনশীল (সীমাবদ্ধ)" },
  {
    value: "WHISTLEBLOWER_2011",
    labelEn: "Whistleblower Protected (Act 2011)",
    labelBn: "তথ্যপ্রকাশকারী সুরক্ষা (আইন ২০১১)",
  },
  {
    value: "SEA_SH_CONFIDENTIAL",
    labelEn: "SEA/SH Confidential Track",
    labelBn: "গোপনীয় SEA/SH ট্র্যাক",
  },
];

/**
 * Statutory Non-Maintainable Grounds under Cabinet Division GRS Guidelines (2015, rev. 2018)
 */
export const STATUTORY_NON_MAINTAINABLE_GROUNDS = [
  {
    code: "SUB_JUDICE",
    en: "Sub-judice / Pending before a Court of Law",
    bn: "বিচারাধীন / আদালতে মামলা চলমান",
  },
  {
    code: "OUTSIDE_JURISDICTION",
    en: "Outside Ministry / Directorate Jurisdiction",
    bn: "মন্ত্রণালয় / দপ্তরের এখতিয়ার বহির্ভূত",
  },
  {
    code: "DUPLICATE_ACTIVE",
    en: "Duplicate of an Active or Previously Decided Case",
    bn: "চলমান বা পূর্ব-নিষ্পত্তিকৃত অভিযোগের দ্বৈত",
  },
  {
    code: "POLICY_MATTER",
    en: "Government Policy Decision Outside GRS Scope",
    bn: "জিআরএস-এর আওতা বহির্ভূত নীতিগত সিদ্ধান্ত",
  },
  {
    code: "INSUFFICIENT_INFO",
    en: "Insufficient Actionable Information After Query",
    bn: "ব্যাখ্যা চাওয়ার পরও পর্যাপ্ত তথ্য না পাওয়া",
  },
  {
    code: "SEPARATE_TRIBUNAL",
    en: "Service Matter Covered by Administrative Tribunal",
    bn: "প্রশাসনিক ট্রাইব্যুনালের আওতাধীন চাকরি-সংক্রান্ত বিষয়",
  },
] as const;

/**
 * RTI Act 2009 (Act No. XX of 2009) Statutory Clocks
 */
export const RTI_STATUTORY_CLOCKS = {
  STANDARD_WORKING_DAYS: 20,
  MULTI_UNIT_WORKING_DAYS: 30,
  LIFE_LIBERTY_HOURS: 24,
  REFUSAL_NOTICE_WORKING_DAYS: 10,
  APPEAL_FILING_DAYS: 30,
  APPEAL_DECISION_DAYS: 15,
  INFO_COMMISSION_MIN_DAYS: 45,
  INFO_COMMISSION_MAX_DAYS: 75,
  WILLFUL_DELAY_PENALTY_PER_DAY_BDT: 50,
  WILLFUL_DELAY_MAX_PENALTY_BDT: 5000,
} as const;

export const GRIEVANCE_OFFICES = [
  { id: "OFF-HQ-01", name: "Ministry HQ — Secretariat, Dhaka", nameBn: "মন্ত্রণালয় সদর দপ্তর — সচিবালয়, ঢাকা", division: "Dhaka" },
  { id: "OFF-DHK-02", name: "Dhaka Divisional Office", nameBn: "ঢাকা বিভাগীয় কার্যালয়", division: "Dhaka" },
  { id: "OFF-CTG-01", name: "Chattogram Regional Office", nameBn: "চট্টগ্রাম আঞ্চলিক কার্যালয়", division: "Chattogram" },
  { id: "OFF-RAJ-01", name: "Rajshahi Regional Office", nameBn: "রাজশাহী আঞ্চলিক কার্যালয়", division: "Rajshahi" },
  { id: "OFF-KHL-01", name: "Khulna Regional Office", nameBn: "খুলনা আঞ্চলিক কার্যালয়", division: "Khulna" },
  { id: "OFF-SYL-01", name: "Sylhet Regional Office", nameBn: "সিলেট আঞ্চলিক কার্যালয়", division: "Sylhet" },
  { id: "OFF-BAR-01", name: "Barishal District Unit", nameBn: "বরিশাল জেলা ইউনিট", division: "Barishal" },
  { id: "OFF-RNG-01", name: "Rangpur District Unit", nameBn: "রংপুর জেলা ইউনিট", division: "Rangpur" },
  { id: "OFF-MYM-01", name: "Mymensingh District Unit", nameBn: "ময়মনসিংহ জেলা ইউনিট", division: "Mymensingh" },
] as const;

export const GRIEVANCE_OFFICERS = [
  { id: "usr-tahmid", name: "Tahmid Afsar Shapno", designation: "Super Admin / Chief Oversight", unitId: "OFF-HQ-01", role: "SUPER_ADMIN" as GrievanceRole },
  { id: "off-gro-01", name: "Farhana Rahman", designation: "Senior GRO (HQ)", unitId: "OFF-HQ-01", role: "GRO" as GrievanceRole },
  { id: "off-gro-02", name: "Mahbubul Alam", designation: "GRO — Chattogram Region", unitId: "OFF-CTG-01", role: "GRO" as GrievanceRole },
  { id: "off-co-01", name: "Nusrat Jahan", designation: "Case Officer (Service Delivery)", unitId: "OFF-DHK-02", role: "CO" as GrievanceRole },
  { id: "off-co-02", name: "Kamrul Hasan", designation: "Case Officer (Land & Mutation)", unitId: "OFF-RAJ-01", role: "CO" as GrievanceRole },
  { id: "off-inv-01", name: "Md. Rafiqul Islam", designation: "Lead Investigating Officer", unitId: "OFF-HQ-01", role: "INV" as GrievanceRole },
  { id: "off-inv-02", name: "Shirin Akter", designation: "Field Investigator", unitId: "OFF-KHL-01", role: "INV" as GrievanceRole },
  { id: "off-leg-01", name: "Adv. Sabina Yasmin", designation: "Legal & SEA/SH Focal Point", unitId: "OFF-HQ-01", role: "LEGAL" as GrievanceRole },
  { id: "off-app-01", name: "Dr. Ashraful Haque", designation: "Additional Secretary (Appellate)", unitId: "OFF-HQ-01", role: "APP_AUTH" as GrievanceRole },
  { id: "off-auth-01", name: "Nazmul Karim", designation: "Joint Secretary (Approver)", unitId: "OFF-HQ-01", role: "AUTH" as GrievanceRole },
  { id: "off-fld-01", name: "Sajjad Hossain", designation: "Field Verification Officer", unitId: "OFF-SYL-01", role: "FIELD" as GrievanceRole },
  { id: "off-udc-01", name: "Rima Sultana", designation: "Helpdesk / 333 Intake Operator", unitId: "OFF-HQ-01", role: "UDC" as GrievanceRole },
  { id: "off-aud-01", name: "A.K.M. Zaman", designation: "Internal Audit Officer", unitId: "OFF-HQ-01", role: "AUD" as GrievanceRole },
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

export const SEA_SH_ALLOWED_ROLES = ["SUPER_ADMIN", "GRO", "LEGAL"] as const;

/**
 * Spec §1.2.3 & §5.6: Hides SEA/SH confidential complaints from general queues (DESK/FIELD/UDC/REG).
 */
export function canRoleViewComplaint(sensitivity: SensitivityLevel, role: string): boolean {
  if (sensitivity === "SEA_SH_CONFIDENTIAL") {
    return (SEA_SH_ALLOWED_ROLES as readonly string[]).includes(role);
  }
  return true;
}

export function getMaskedComplainantExport(
  complainant: { isAnonymous?: boolean; isWhistleblowerProtected?: boolean; fullName?: string },
  role: string,
): string {
  if (complainant.isWhistleblowerProtected) {
    return role === "SUPER_ADMIN" || role === "GRO" || role === "LEGAL"
      ? "[PROTECTED — ACT 2011]"
      : "[PROTECTED — ACT 2011]";
  }
  if (complainant.isAnonymous) return "[ANONYMOUS]";
  return complainant.fullName ?? "—";
}

export const DEFAULT_GRIEVANCE_CATEGORIES = [
  { code: "SERVICE_DELAY", en: "Service Delivery Delay", bn: "সেবা প্রদানে বিলম্ব" },
  { code: "STAFF_CONDUCT", en: "Officer Misconduct / Harassment", bn: "কর্মকর্তার অসদাচরণ / হয়রানি" },
  { code: "CORRUPTION", en: "Corruption / Bribery Allegation", bn: "দুর্নীতি / ঘুষের অভিযোগ" },
  { code: "LAND_MUTATION", en: "Land / Mutation / Khatian Dispute", bn: "ভূমি / নামজারি / খতিয়ান বিরোধ" },
  { code: "LICENSING", en: "License / Permit Delay or Rejection", bn: "লাইসেন্স / পারমিট বিলম্ব বা বাতিল" },
  { code: "PROCUREMENT", en: "Tender / Procurement Grievance", bn: "দরপত্র / ক্রয় সংক্রান্ত অভিযোগ" },
  { code: "SEA_SH", en: "SEA/SH (Gender-Based)", bn: "লিঙ্গভিত্তিক হয়রানি (SEA/SH)" },
  { code: "RTI", en: "Right to Information (RTI 2009)", bn: "তথ্য অধিকার (RTI ২০০৯)" },
  { code: "INFRASTRUCTURE", en: "Public Facility / Infrastructure", bn: "জনসুবিধা / অবকাঠামো" },
  { code: "OTHER", en: "Other Public Grievance", bn: "অন্যান্য জনঅভিযোগ" },
] as const;
