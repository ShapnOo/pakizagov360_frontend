import {
  Award,
  BarChart3,
  Building2,
  CalendarClock,
  ClipboardCheck,
  DollarSign,
  Gavel,
  Inbox,
  LayoutDashboard,
  PiggyBank,
  Repeat,
  Settings,
  UserPlus,
  Users,
} from "lucide-react";
import type { SidebarSectionGroup } from "@/config/menu/types";
import type { EOfficeRole } from "@/stores/useAppStore";

const ALL_ROLES: EOfficeRole[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "SO",
  "DA",
  "FIN",
  "SO",
  "LEGAL",
  "AUTH",
  "FIELD",
  "UDC",
  "AUD",
];

/**
 * Module 07 — Universal HRMIS & Payroll (Officer ERP Sidebar)
 * Locked to exact 14 Main Menus & 54 Zero-Bloat Routes per Master Spec §4.1.
 */
export const hrmisPayrollMenuGroups: SidebarSectionGroup[] = [
  {
    id: "hr-overview",
    titleEn: "Overview",
    titleBn: "সারসংক্ষেপ",
    items: [
      {
        id: "hr-dashboard",
        labelEn: "Executive HR Dashboard",
        labelBn: "এইচআর ও বেতন ড্যাশবোর্ড",
        icon: LayoutDashboard,
        to: "/hrmis/dashboard",
        roles: ALL_ROLES,
      },
    ],
  },
  {
    id: "hr-my-desk",
    titleEn: "My Work",
    titleBn: "আমার কাজ",
    items: [
      {
        id: "hr-desk",
        labelEn: "My Desk",
        labelBn: "আমার ডেস্ক",
        icon: Inbox,
        badgeKey: "hrmisInbox",
        roles: ALL_ROLES,
        subitems: [
          { id: "hr-desk-inbox", labelEn: "My Inbox & Follow-Ups", labelBn: "আমার ইনবক্স", to: "/hrmis/my-desk/inbox", badgeKey: "hrmisInbox", roles: ALL_ROLES },
          { id: "hr-desk-approvals", labelEn: "Awaiting My Approval", labelBn: "অনুমোদনের অপেক্ষায়", to: "/hrmis/my-desk/approvals", badgeKey: "hrmisApprovals", roles: ["SUPER_ADMIN", "ADMIN", "AUTH", "SO", "SO", "FIN"] },
          { id: "hr-desk-returned", labelEn: "Returned to Me", labelBn: "ফেরতকৃত আবেদন", to: "/hrmis/my-desk/returned", roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "FIN", "FIELD"] },
          { id: "hr-desk-team", labelEn: "My Team", labelBn: "আমার দল", to: "/hrmis/my-desk/my-team", roles: ["SUPER_ADMIN", "SO", "AUTH", "FIELD"] },
        ],
      },
    ],
  },
  {
    id: "hr-core",
    titleEn: "Organization & People",
    titleBn: "সংগঠন ও কর্মকর্তা-কর্মচারী",
    items: [
      {
        id: "hr-org",
        labelEn: "Organogram & Posts",
        labelBn: "অর্গানোগ্রাম ও পদ",
        icon: Building2,
        roles: ["SUPER_ADMIN", "ADMIN", "DA", "SO", "AUTH", "FIELD", "AUD"],
        subitems: [
          { id: "hr-org-tree", labelEn: "Organogram Tree", labelBn: "অর্গানোগ্রাম ট্রি", to: "/hrmis/organogram/tree", roles: ["SUPER_ADMIN", "ADMIN", "DA", "SO", "AUTH", "AUD"] },
          { id: "hr-org-posts", labelEn: "Posts & Vacancy Register", labelBn: "পদ ও শূন্যপদের তালিকা", to: "/hrmis/organogram/posts", roles: ["SUPER_ADMIN", "ADMIN", "DA", "SO", "AUD"] },
          { id: "hr-org-changes", labelEn: "Post Creation & Abolition", labelBn: "পদ সৃজন ও বিলোপ", to: "/hrmis/organogram/post-changes", roles: ["SUPER_ADMIN", "ADMIN", "DA", "AUTH"] },
          { id: "hr-org-offices", labelEn: "Office Directory", labelBn: "দপ্তর তালিকা", to: "/hrmis/organogram/offices", roles: ["SUPER_ADMIN", "ADMIN", "DA", "SO", "FIELD", "AUD"] },
        ],
      },
      {
        id: "hr-emp",
        labelEn: "Employee Register",
        labelBn: "কর্মকর্তা-কর্মচারী রেজিস্টার",
        icon: Users,
        roles: ALL_ROLES,
        subitems: [
          { id: "hr-emp-dir", labelEn: "Employee Directory", labelBn: "কর্মকর্তা-কর্মচারী তালিকা", to: "/hrmis/employees/directory", roles: ALL_ROLES },
          { id: "hr-emp-sb", labelEn: "Digital Service Book", labelBn: "ডিজিটাল সার্ভিস বুক", to: "/hrmis/employees/service-book", roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "FIN", "LEGAL", "AUD"] },
          { id: "hr-emp-sep", labelEn: "Retired & Separated", labelBn: "অবসরপ্রাপ্ত ও বিচ্ছিন্ন", to: "/hrmis/employees/separated", roles: ["SUPER_ADMIN", "ADMIN", "SO", "FIN", "AUD"] },
        ],
      },
    ],
  },
  {
    id: "hr-lifecycle",
    titleEn: "Lifecycle & Mobility",
    titleBn: "নিয়োগ, বদলি ও ছুটি",
    items: [
      {
        id: "hr-rec",
        labelEn: "Recruitment",
        labelBn: "নিয়োগ",
        icon: UserPlus,
        roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "AUTH", "UDC", "AUD"],
        subitems: [
          { id: "hr-rec-req", labelEn: "Vacancy Requisitions", labelBn: "শূন্যপদ চাহিদা", to: "/hrmis/recruitment/requisitions", roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "AUTH"] },
          { id: "hr-rec-circ", labelEn: "Job Circulars", labelBn: "নিয়োগ বিজ্ঞপ্তি", to: "/hrmis/recruitment/circulars", roles: ["SUPER_ADMIN", "ADMIN", "SO", "UDC", "AUD"] },
          { id: "hr-rec-cand", labelEn: "Candidate Pipeline & Merit", labelBn: "প্রার্থী ও মেধা তালিকা", to: "/hrmis/recruitment/candidates", roles: ["SUPER_ADMIN", "ADMIN", "SO", "AUTH", "AUD"] },
          { id: "hr-rec-join", labelEn: "Appointment, Joining & Conf.", labelBn: "নিয়োগ, যোগদান ও স্থায়ীকরণ", to: "/hrmis/recruitment/joining", roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "FIELD", "AUTH"] },
        ],
      },
      {
        id: "hr-post",
        labelEn: "Posting & Transfer",
        labelBn: "পদায়ন ও বদলি",
        icon: Repeat,
        roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "FIN", "SO", "AUTH", "FIELD", "AUD"],
        subitems: [
          { id: "hr-post-ord", labelEn: "Posting & Transfer Orders", labelBn: "পদায়ন ও বদলি আদেশ", to: "/hrmis/posting/orders", roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "AUTH", "FIELD", "AUD"] },
          { id: "hr-post-req", labelEn: "Transfer Requests", labelBn: "বদলির আবেদন", to: "/hrmis/posting/requests", roles: ["SUPER_ADMIN", "ADMIN", "SO", "SO", "AUTH", "FIELD"] },
          { id: "hr-post-lpc", labelEn: "LPC, Release & Joining", labelBn: "এলপিসি, অবমুক্তি ও যোগদান", to: "/hrmis/posting/lpc-release", roles: ["SUPER_ADMIN", "ADMIN", "SO", "FIN", "FIELD", "AUD"] },
          { id: "hr-post-spec", labelEn: "Deputation, Lien & Charge", labelBn: "প্রেষণ, লিয়েন ও অতিরিক্ত দায়িত্ব", to: "/hrmis/posting/special-assignments", roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "FIN", "AUTH"] },
        ],
      },
      {
        id: "hr-att",
        labelEn: "Attendance & Leave",
        labelBn: "উপস্থিতি ও ছুটি",
        icon: CalendarClock,
        roles: ALL_ROLES,
        subitems: [
          { id: "hr-att-daily", labelEn: "Daily Attendance & Roster", labelBn: "দৈনিক উপস্থিতি ও রোস্টার", to: "/hrmis/attendance/daily", roles: ["SUPER_ADMIN", "ADMIN", "SO", "SO", "FIELD", "UDC"] },
          { id: "hr-att-leave", labelEn: "Leave, Ex-BD GO & NOC", labelBn: "ছুটি, বহিঃবাংলাদেশ ও এনওসি", to: "/hrmis/attendance/leave-apps", roles: ["SUPER_ADMIN", "ADMIN", "SO", "SO", "AUTH", "FIELD"] },
          { id: "hr-att-bal", labelEn: "Leave Account & R&R", labelBn: "ছুটির হিসাব ও শ্রান্তি বিনোদন", to: "/hrmis/attendance/leave-balance", roles: ["SUPER_ADMIN", "ADMIN", "SO", "SO", "FIN", "AUD"] },
          { id: "hr-att-hol", labelEn: "Holiday Calendar", labelBn: "ছুটির তালিকা", to: "/hrmis/attendance/holidays", roles: ["SUPER_ADMIN", "ADMIN", "SO", "FIELD", "UDC"] },
        ],
      },
    ],
  },
  {
    id: "hr-growth",
    titleEn: "Performance & Growth",
    titleBn: "মূল্যায়ন ও পদোন্নতি",
    items: [
      {
        id: "hr-acr",
        labelEn: "ACR, Training & Assets",
        labelBn: "এসিআর, প্রশিক্ষণ ও সম্পদ",
        icon: ClipboardCheck,
        roles: ["SUPER_ADMIN", "ADMIN", "SO", "SO", "AUTH", "LEGAL", "FIELD", "AUD"],
        subitems: [
          { id: "hr-acr-cyc", labelEn: "ACR / APAR Cycles", labelBn: "এসিআর / এপিএআর চক্র", to: "/hrmis/acr/cycles", roles: ["SUPER_ADMIN", "ADMIN", "SO", "SO", "AUTH"] },
          { id: "hr-acr-rev", labelEn: "ACR Review & Countersign", labelBn: "এসিআর মূল্যায়ন ও প্রতিস্বাক্ষর", to: "/hrmis/acr/review", roles: ["SUPER_ADMIN", "SO", "AUTH", "SO"] },
          { id: "hr-acr-trn", labelEn: "Training Calendar & Records", labelBn: "প্রশিক্ষণ ও রেকর্ড", to: "/hrmis/acr/training", roles: ["SUPER_ADMIN", "ADMIN", "SO", "SO", "FIELD", "AUD"] },
          { id: "hr-acr-ast", labelEn: "Asset Declaration (সম্পদ বিবরণী)", labelBn: "সম্পদ বিবরণী", to: "/hrmis/acr/asset-declaration", roles: ["SUPER_ADMIN", "ADMIN", "SO", "LEGAL", "AUTH", "AUD"] },
        ],
      },
      {
        id: "hr-pro",
        labelEn: "Promotion & Seniority",
        labelBn: "পদোন্নতি ও জ্যেষ্ঠতা",
        icon: Award,
        roles: ["SUPER_ADMIN", "ADMIN", "DA", "SO", "FIN", "AUTH", "AUD"],
        subitems: [
          { id: "hr-pro-grad", labelEn: "Gradation List (Seniority)", labelBn: "জ্যেষ্ঠতা তালিকা", to: "/hrmis/promotion/gradation", roles: ["SUPER_ADMIN", "ADMIN", "DA", "SO", "AUTH", "AUD"] },
          { id: "hr-pro-prop", labelEn: "Promotion Proposals & DPC", labelBn: "পদোন্নতি প্রস্তাব ও ডিপিসি", to: "/hrmis/promotion/proposals", roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "AUTH"] },
          { id: "hr-pro-ord", labelEn: "Promotion Orders", labelBn: "পদোন্নতি আদেশ", to: "/hrmis/promotion/orders", roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "FIN", "AUTH", "AUD"] },
          { id: "hr-pro-inc", labelEn: "Annual Increment & Time Scale", labelBn: "বার্ষিক ইনক্রিমেন্ট ও টাইম স্কেল", to: "/hrmis/promotion/increment", roles: ["SUPER_ADMIN", "ADMIN", "SO", "FIN", "AUTH"] },
        ],
      },
    ],
  },
  {
    id: "hr-pay-retire",
    titleEn: "Payroll & Retirement",
    titleBn: "বেতন-ভাতা ও অবসর",
    items: [
      {
        id: "hr-pay",
        labelEn: "Payroll & iBAS++",
        labelBn: "বেতন-ভাতা ও আইবাস++",
        icon: DollarSign,
        roles: ["SUPER_ADMIN", "ADMIN", "FIN", "SO", "AUTH", "UDC", "AUD"],
        subitems: [
          { id: "hr-pay-fix", labelEn: "Pay Fixation (iBAS++ Ready)", labelBn: "বেতন নির্ধারণ", to: "/hrmis/payroll/fixation", roles: ["SUPER_ADMIN", "ADMIN", "FIN", "SO", "AUTH", "AUD"] },
          { id: "hr-pay-bill", labelEn: "Monthly Pay Bill & EFT", labelBn: "মাসিক বেতন বিল ও ইএফটি", to: "/hrmis/payroll/pay-bill", roles: ["SUPER_ADMIN", "ADMIN", "FIN", "AUTH", "AUD"] },
          { id: "hr-pay-comp", labelEn: "Allowances & Deductions", labelBn: "ভাতা ও কর্তন", to: "/hrmis/payroll/components", roles: ["SUPER_ADMIN", "ADMIN", "FIN", "SO"] },
          { id: "hr-pay-arr", labelEn: "Arrears, Festival & Boishakhi", labelBn: "বকেয়া, উৎসব ও বৈশাখী ভাতা", to: "/hrmis/payroll/arrears-bonus", roles: ["SUPER_ADMIN", "ADMIN", "FIN", "AUTH", "AUD"] },
          { id: "hr-pay-slip", labelEn: "Pay Slips & Tax Certificates", labelBn: "পে-স্লিপ ও কর সনদ", to: "/hrmis/payroll/pay-slips", roles: ["SUPER_ADMIN", "ADMIN", "FIN", "SO", "UDC", "AUD"] },
        ],
      },
      {
        id: "hr-ret",
        labelEn: "GPF, PRL & Pension",
        labelBn: "জিপিএফ, পিআরএল ও পেনশন",
        icon: PiggyBank,
        badgeKey: "hrmisPrlDue",
        roles: ["SUPER_ADMIN", "ADMIN", "FIN", "SO", "DA", "AUTH", "AUD"],
        subitems: [
          { id: "hr-ret-gpf", labelEn: "GPF Accounts & Ledger", labelBn: "জিপিএফ হিসাব ও লেজার", to: "/hrmis/retirement/gpf-accounts", roles: ["SUPER_ADMIN", "ADMIN", "FIN", "SO", "AUD"] },
          { id: "hr-ret-adv", labelEn: "GPF Advance & Withdrawal", labelBn: "জিপিএফ অগ্রিম ও উত্তোলন", to: "/hrmis/retirement/gpf-advances", roles: ["SUPER_ADMIN", "ADMIN", "FIN", "SO", "AUTH"] },
          { id: "hr-ret-prl", labelEn: "PRL & Retirement Forecast", labelBn: "পিআরএল ও অবসর পূর্বাভাস", to: "/hrmis/retirement/prl-forecast", badgeKey: "hrmisPrlDue", roles: ["SUPER_ADMIN", "ADMIN", "SO", "FIN", "DA", "AUD"] },
          { id: "hr-ret-pen", labelEn: "Pension, Lump Grant & Family", labelBn: "পেনশন, লাম্প গ্রান্ট ও পারিবারিক", to: "/hrmis/retirement/pension-cases", roles: ["SUPER_ADMIN", "ADMIN", "FIN", "SO", "AUTH", "AUD"] },
        ],
      },
    ],
  },
  {
    id: "hr-governance",
    titleEn: "Governance & Admin",
    titleBn: "শৃঙ্খলা, প্রতিবেদন ও প্রশাসন",
    items: [
      {
        id: "hr-disc",
        labelEn: "Disciplinary & Legal",
        labelBn: "শৃঙ্খলা ও আইন",
        icon: Gavel,
        roles: ["SUPER_ADMIN", "ADMIN", "LEGAL", "SO", "AUTH", "AUD"],
        subitems: [
          { id: "hr-disc-proc", labelEn: "Departmental Proceedings", labelBn: "বিভাগীয় মামলা", to: "/hrmis/disciplinary/proceedings", roles: ["SUPER_ADMIN", "ADMIN", "LEGAL", "SO", "AUTH"] },
          { id: "hr-disc-app", labelEn: "Appeal & Review", labelBn: "আপিল ও পুনর্বিবেচনা", to: "/hrmis/disciplinary/appeals", roles: ["SUPER_ADMIN", "ADMIN", "LEGAL", "AUTH", "AUD"] },
          { id: "hr-disc-crt", labelEn: "Tribunal & Court Cases", labelBn: "ট্রাইব্যুনাল ও আদালত মামলা", to: "/hrmis/disciplinary/court-cases", roles: ["SUPER_ADMIN", "ADMIN", "LEGAL", "SO", "AUD"] },
        ],
      },
      {
        id: "hr-rep",
        labelEn: "Reports",
        labelBn: "প্রতিবেদনসমূহ",
        icon: BarChart3,
        roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "FIN", "SO", "AUTH", "LEGAL", "AUD"],
        subitems: [
          { id: "hr-rep-man", labelEn: "Manpower & Vacancy Report", labelBn: "জনবল ও শূন্যপদ প্রতিবেদন", to: "/hrmis/reports/manpower", roles: ["SUPER_ADMIN", "ADMIN", "SO", "DA", "AUTH", "AUD"] },
          { id: "hr-rep-leave", labelEn: "Leave, Attendance & ACR", labelBn: "ছুটি, উপস্থিতি ও এসিআর", to: "/hrmis/reports/leave-acr", roles: ["SUPER_ADMIN", "ADMIN", "SO", "SO", "AUD"] },
          { id: "hr-rep-pay", labelEn: "Payroll, Tax & iBAS++ Recon", labelBn: "বেতন, কর ও আইবাস++ মিলকরণ", to: "/hrmis/reports/payroll", roles: ["SUPER_ADMIN", "ADMIN", "FIN", "AUTH", "AUD"] },
          { id: "hr-rep-ret", labelEn: "GPF & Retirement Forecast", labelBn: "জিপিএফ ও অবসর পূর্বাভাস", to: "/hrmis/reports/retirement", roles: ["SUPER_ADMIN", "ADMIN", "FIN", "SO", "AUD"] },
          { id: "hr-rep-aud", labelEn: "Audit Trail & Access Log", labelBn: "অডিট ট্রেইল ও অ্যাক্সেস লগ", to: "/hrmis/reports/audit-trail", roles: ["SUPER_ADMIN", "ADMIN", "LEGAL", "AUD"] },
        ],
      },
      {
        id: "hr-set",
        labelEn: "Settings & Admin",
        labelBn: "সেটিংস ও প্রশাসন",
        icon: Settings,
        roles: ["SUPER_ADMIN", "ADMIN", "SO", "FIN"],
        subitems: [
          { id: "hr-set-inst", labelEn: "Institution & Rules Profile", labelBn: "প্রতিষ্ঠান ও বিধি প্রোফাইল", to: "/hrmis/settings/institution", roles: ["SUPER_ADMIN", "ADMIN"] },
          { id: "hr-set-pay", labelEn: "Grade, Pay Scale & Components", labelBn: "গ্রেড, বেতন স্কেল ও ভাতা", to: "/hrmis/settings/pay-scale", roles: ["SUPER_ADMIN", "ADMIN", "FIN"] },
          { id: "hr-set-rules", labelEn: "Leave, GPF & Pension Rules", labelBn: "ছুটি, জিপিএফ ও পেনশন বিধি", to: "/hrmis/settings/service-rules", roles: ["SUPER_ADMIN", "ADMIN", "SO", "FIN"] },
          { id: "hr-set-wf", labelEn: "Approval Chains & Templates", labelBn: "অনুমোদন চেইন ও টেমপ্লেট", to: "/hrmis/settings/workflows", roles: ["SUPER_ADMIN", "ADMIN", "SO"] },
          { id: "hr-set-int", labelEn: "GEMS / iBAS++ & Cutover", labelBn: "জেমস / আইবাস++ ও প্রারম্ভিক জের", to: "/hrmis/settings/integrations", roles: ["SUPER_ADMIN", "ADMIN", "SO", "FIN"] },
        ],
      },
    ],
  },
];
