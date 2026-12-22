import type { ApplicationStatus, PaymentMethod, RecipientType } from "../types/cspTypes";

export const CSP_STATUS_META: Record<
  ApplicationStatus,
  { labelEn: string; labelBn: string; tone: string }
> = {
  DRAFT: { labelEn: "Draft", labelBn: "খসড়া", tone: "bg-muted text-muted-foreground" },
  SUBMITTED: { labelEn: "Submitted", labelBn: "জমাকৃত", tone: "bg-info/12 text-info" },
  PAYMENT_PENDING: { labelEn: "Payment Pending", labelBn: "পেমেন্ট অপেক্ষমাণ", tone: "bg-warning/15 text-amber-700 dark:text-warning" },
  UNDER_VERIFICATION: { labelEn: "Under Verification", labelBn: "যাচাইয়ের অধীনে", tone: "bg-primary/12 text-primary" },
  QUERY_SENT: { labelEn: "Query Sent", labelBn: "তথ্য চাওয়া হয়েছে", tone: "bg-warning/15 text-amber-700 dark:text-warning" },
  INSPECTION_PENDING: { labelEn: "Inspection Pending", labelBn: "পরিদর্শন অপেক্ষমাণ", tone: "bg-violet/15 text-violet" },
  INSPECTION_DONE: { labelEn: "Inspection Done", labelBn: "পরিদর্শন সম্পন্ন", tone: "bg-info/12 text-info" },
  DEMAND_NOTE_ISSUED: { labelEn: "Demand Note Issued", labelBn: "দাবিনামা জারি", tone: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
  AWAITING_APPROVAL: { labelEn: "Awaiting Approval", labelBn: "অনুমোদনের অপেক্ষায়", tone: "bg-primary/15 text-primary" },
  APPROVED: { labelEn: "Approved", labelBn: "অনুমোদিত", tone: "bg-success/15 text-success" },
  CERTIFICATE_ISSUED: { labelEn: "Certificate Issued", labelBn: "সনদ ইস্যুকৃত", tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  REJECTED: { labelEn: "Rejected", labelBn: "নামঞ্জুর", tone: "bg-destructive/15 text-destructive" },
  WITHDRAWN: { labelEn: "Withdrawn", labelBn: "প্রত্যাহারকৃত", tone: "bg-muted text-muted-foreground" },
  CLOSED: { labelEn: "Closed", labelBn: "বন্ধ", tone: "bg-muted text-muted-foreground" },
};

export const PAYMENT_METHOD_OPTIONS: {
  value: PaymentMethod;
  labelEn: string;
  labelBn: string;
}[] = [
  { value: "EKPAY", labelEn: "ekPay (bKash / Nagad / Card)", labelBn: "একপে (বিকাশ / নগদ / কার্ড)" },
  { value: "A_CHALLAN", labelEn: "A-Challan (Treasury)", labelBn: "এ-চালান (ট্রেজারি)" },
  { value: "MFS", labelEn: "Mobile Financial Service", labelBn: "মোবাইল ব্যাংকিং" },
  { value: "CARD", labelEn: "Debit / Credit Card", labelBn: "কার্ড" },
  { value: "BANK", labelEn: "Bank Deposit", labelBn: "ব্যাংক জমা" },
  { value: "COUNTER", labelEn: "Counter Cash (UDC)", labelBn: "কাউন্টার নগদ" },
];

export const RECIPIENT_TYPE_OPTIONS: {
  value: RecipientType;
  labelEn: string;
  labelBn: string;
}[] = [
  { value: "G2C", labelEn: "Citizen (G2C)", labelBn: "নাগরিক (G2C)" },
  { value: "G2B", labelEn: "Business (G2B)", labelBn: "ব্যবসায়ী (G2B)" },
  { value: "G2G", labelEn: "Govt Employee (G2G)", labelBn: "সরকারি কর্মকর্তা (G2G)" },
];

export const LIFE_EVENTS = [
  { key: "START_BUSINESS", labelEn: "Starting a Business", labelBn: "ব্যবসা শুরু" },
  { key: "BUILD_HOME", labelEn: "Building a Home", labelBn: "বাড়ি নির্মাণ" },
  { key: "FAMILY_CERT", labelEn: "Family & Identity", labelBn: "পারিবারিক ও পরিচয়" },
  { key: "PERMITS_NOC", labelEn: "Permits & NOC", labelBn: "অনুমতি ও অনাপত্তিপত্র" },
];

export const REJECTION_REASON_CODES = [
  { code: "INCOMPLETE_DOCS", labelEn: "Incomplete or Missing Documents", labelBn: "অসম্পূর্ণ বা অনুপস্থিত কাগজপত্র" },
  { code: "INELIGIBLE", labelEn: "Does Not Meet Eligibility Criteria", labelBn: "যোগ্যতার শর্ত পূরণ হয়নি" },
  { code: "INVALID_INFO", labelEn: "Incorrect or Mismatched Information", labelBn: "ভুল বা অমিল তথ্য" },
  { code: "INSPECTION_FAILED", labelEn: "Field Inspection Not Recommended", labelBn: "মাঠ পরিদর্শনে সুপারিশকৃত নয়" },
  { code: "DUPLICATE", labelEn: "Duplicate Application", labelBn: "ডুপ্লিকেট আবেদন" },
  { code: "POLICY_RESTRICTION", labelEn: "Policy / Legal Restriction", labelBn: "নীতিগত বা আইনি বাধা" },
];

export const BANGLADESH_GEO_AREAS = [
  {
    division: "Dhaka",
    districts: [
      {
        district: "Dhaka",
        zones: ["Zone-1 (Dhanmondi)", "Zone-2 (Motijheel)", "Zone-3 (Mirpur)", "Zone-4 (Uttara)"],
        wards: ["Ward-12", "Ward-15", "Ward-19", "Ward-24", "Ward-31", "Ward-42"],
      },
      {
        district: "Gazipur",
        zones: ["Tongi Zone", "Gazipur Sadar Zone"],
        wards: ["Ward-05", "Ward-11", "Ward-22"],
      },
    ],
  },
  {
    division: "Chattogram",
    districts: [
      {
        district: "Chattogram",
        zones: ["Pahartali Zone", "Halishahar Zone", "Kotwali Zone"],
        wards: ["Ward-08", "Ward-14", "Ward-27"],
      },
    ],
  },
  {
    division: "Rajshahi",
    districts: [
      {
        district: "Rajshahi",
        zones: ["Boalia Zone", "Rajpara Zone"],
        wards: ["Ward-03", "Ward-09", "Ward-18"],
      },
    ],
  },
];
