import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  CalendarCheck,
  ClipboardCheck,
  Clock,
  Inbox,
  LayoutDashboard,
  ListChecks,
  PlusCircle,
  Network,
  PiggyBank,
  Scale,
  Settings,
  TrendingUp,
  User,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import type { SidebarSectionGroup } from "@/config/menu/types";
import type { EOfficeRole } from "@/stores/useAppStore";

const ALL_ROLES: EOfficeRole[] = ["SUPER_ADMIN", "ADMIN", "REG", "DA", "SO", "AUTH", "AUD", "INSP", "UDC", "RK", "SURV", "LEGAL", "FIN", "FIELD", "GRO", "CO", "INV", "APP_AUTH"];

/**
 * Module 07 — HRMIS & Payroll (Officer Sidebar)
 * 14 main menus, 87 leaf routes: 54 from pakiza_gov360_hrmis_payroll_frontend_master_spec.md §4.1
 * plus 10 government-HR gap entries; My Desk reworked 24 Dec 2026 into nested
 * New Requisition / My Requisition / Attendance style with dot subitems (27 leaf routes).
 * Sidebar/topbar shell only — page design comes later.
 * Spec roles mapped to existing demo roles: HR=SO, EST=DA, ACC=FIN,
 * RO/APPROVER=AUTH, DESK=UDC/REG. SUPER_ADMIN sees every entry.
 */
export const hrmisPayrollMenuGroups: SidebarSectionGroup[] = [
  {
    id: "hr-overview", titleEn: "Overview", titleBn: "সারসংক্ষেপ",
    items: [
      {
        id: "hr-dashboard", labelEn: "Dashboard", labelBn: "ড্যাশবোর্ড", icon: LayoutDashboard, roles: ALL_ROLES,
        to: "/hrmis/dashboard",
      },
    ],
  },
  {
    id: "hr-my-work", titleEn: "My Work", titleBn: "আমার কাজ",
    items: [
      {
        id: "hr-my-desk", labelEn: "My Desk", labelBn: "আমার ডেস্ক", icon: Inbox, roles: ["SUPER_ADMIN", "ADMIN", "REG", "DA", "SO", "AUTH", "AUD", "INSP", "UDC", "RK", "SURV", "LEGAL", "FIN", "FIELD", "GRO", "CO", "INV", "APP_AUTH"],
        subitems: [
          {
            id: "hr-new-requisition", labelEn: "New Requisition", labelBn: "নতুন চাহিদা", icon: PlusCircle, roles: ALL_ROLES,
            children: [
              { id: "hr-req-leave", labelEn: "Leave Requisition", labelBn: "ছুটির চাহিদা", to: "/hrmis/my-desk/new-requisition/leave", roles: ALL_ROLES },
              { id: "hr-req-attendance-correction", labelEn: "Attendance Correction Requisition", labelBn: "হাজিরা সংশোধনের চাহিদা", to: "/hrmis/my-desk/new-requisition/attendance-correction", roles: ALL_ROLES },
              { id: "hr-req-transfer", labelEn: "Transfer Request", labelBn: "বদলির আবেদন", to: "/hrmis/my-desk/new-requisition/transfer", roles: ALL_ROLES },
              { id: "hr-req-gpf-advance", labelEn: "GPF Advance", labelBn: "জিপিএফ অগ্রিম", to: "/hrmis/my-desk/new-requisition/gpf-advance", roles: ALL_ROLES },
              { id: "hr-req-certificate-noc", labelEn: "Certificate / NOC", labelBn: "সনদ / অনাপত্তি", to: "/hrmis/my-desk/new-requisition/certificate-noc", roles: ALL_ROLES },
              { id: "hr-req-ta-da", labelEn: "TA/DA Claim", labelBn: "টিএ/ডিএ দাবি", to: "/hrmis/my-desk/new-requisition/ta-da-claim", roles: ALL_ROLES },
              { id: "hr-req-welfare-medical", labelEn: "Welfare / Medical Claim", labelBn: "কল্যাণ / চিকিৎসা দাবি", to: "/hrmis/my-desk/new-requisition/welfare-medical", roles: ALL_ROLES },
              { id: "hr-req-loan-advance", labelEn: "Loan / Advance", labelBn: "ঋণ / অগ্রিম", to: "/hrmis/my-desk/new-requisition/loan-advance", roles: ALL_ROLES },
              { id: "hr-req-housing-vehicle", labelEn: "Housing / Vehicle", labelBn: "বাসা / যানবাহন", to: "/hrmis/my-desk/new-requisition/housing-vehicle", roles: ALL_ROLES },
              { id: "hr-req-profile-correction", labelEn: "Profile Correction", labelBn: "প্রোফাইল সংশোধন", to: "/hrmis/my-desk/new-requisition/profile-correction", roles: ALL_ROLES },
            ],
          },
          { id: "hr-my-requisition", labelEn: "My Requisition", labelBn: "আমার চাহিদা", to: "/hrmis/my-desk/my-applications", icon: ListChecks, roles: ALL_ROLES },
          {
            id: "hr-my-desk-attendance", labelEn: "Attendance", labelBn: "হাজিরা", icon: Clock, roles: ALL_ROLES,
            children: [
              { id: "hr-my-attendance", labelEn: "My Attendance", labelBn: "আমার হাজিরা", to: "/hrmis/my-desk/my-attendance", roles: ALL_ROLES },
              { id: "hr-attendance-reconciliation", labelEn: "Attendance Reconciliation", labelBn: "হাজিরা মিলকরণ", to: "/hrmis/my-desk/attendance-reconciliation", roles: ALL_ROLES },
            ],
          },
          {
            id: "hr-my-pay-gpf", labelEn: "Pay & GPF", labelBn: "বেতন ও জিপিএফ", icon: Wallet, roles: ALL_ROLES,
            children: [
              { id: "hr-my-pay-slip", labelEn: "Pay Slip", labelBn: "পে স্লিপ", to: "/hrmis/my-desk/my-pay-gpf", roles: ALL_ROLES },
              { id: "hr-my-gpf-statement", labelEn: "GPF Statement", labelBn: "জিপিএফ বিবরণী", to: "/hrmis/my-desk/my-pay-gpf/gpf-statement", roles: ALL_ROLES },
              { id: "hr-my-tax-certificate", labelEn: "Tax Certificate", labelBn: "কর সনদ", to: "/hrmis/my-desk/my-pay-gpf/tax-certificate", roles: ALL_ROLES },
            ],
          },
          {
            id: "hr-my-profile-service-book", labelEn: "Profile & Service Book", labelBn: "প্রোফাইল ও সার্ভিস বুক", icon: User, roles: ALL_ROLES,
            children: [
              { id: "hr-my-profile", labelEn: "My Profile", labelBn: "আমার প্রোফাইল", to: "/hrmis/my-desk/my-profile", roles: ALL_ROLES },
              { id: "hr-my-service-book", labelEn: "Service Book", labelBn: "সার্ভিস বুক", to: "/hrmis/my-desk/my-profile/service-book", roles: ALL_ROLES },
            ],
          },
          {
            id: "hr-my-acr-compliance", labelEn: "ACR & Compliance", labelBn: "এসিআর ও কমপ্লায়েন্স", icon: ClipboardCheck, roles: ALL_ROLES,
            children: [
              { id: "hr-my-self-assessment", labelEn: "Self Assessment", labelBn: "আত্মমূল্যায়ন", to: "/hrmis/my-desk/my-acr-compliance", roles: ALL_ROLES },
              { id: "hr-my-asset-declaration", labelEn: "Asset Declaration", labelBn: "সম্পদ বিবরণী", to: "/hrmis/my-desk/my-acr-compliance/asset-declaration", roles: ALL_ROLES },
              { id: "hr-my-training", labelEn: "Training", labelBn: "প্রশিক্ষণ", to: "/hrmis/my-desk/my-acr-compliance/training", roles: ALL_ROLES },
            ],
          },
          {
            id: "hr-my-notices-help", labelEn: "Notices & Help", labelBn: "নোটিশ ও সহায়তা", icon: Bell, roles: ALL_ROLES,
            children: [
              { id: "hr-my-notices", labelEn: "Notices", labelBn: "নোটিশসমূহ", to: "/hrmis/my-desk/my-notices-help", roles: ALL_ROLES },
              { id: "hr-my-helpdesk", labelEn: "Helpdesk", labelBn: "সহায়তা ডেস্ক", to: "/hrmis/my-desk/my-notices-help/helpdesk", roles: ALL_ROLES },
            ],
          },
          {
            id: "hr-work-queue", labelEn: "Work Queue", labelBn: "কাজের তালিকা", icon: Inbox, roles: ALL_ROLES,
            children: [
              { id: "hr-my-inbox-follow-ups", labelEn: "Inbox & Follow-Ups", labelBn: "ইনবক্স ও ফলো-আপ", to: "/hrmis/my-desk/inbox", roles: ALL_ROLES },
              { id: "hr-awaiting-my-approval", labelEn: "Awaiting My Approval", labelBn: "আমার অনুমোদনের অপেক্ষায়", to: "/hrmis/my-desk/approvals", roles: ["SUPER_ADMIN", "AUTH", "SO", "FIN"] },
              { id: "hr-returned-to-me", labelEn: "Returned to Me", labelBn: "আমার কাছে ফেরত", to: "/hrmis/my-desk/returned", roles: ["SUPER_ADMIN", "SO", "DA", "FIN", "FIELD"] },
              { id: "hr-my-team", labelEn: "My Team", labelBn: "আমার দল", to: "/hrmis/my-desk/my-team", roles: ["SUPER_ADMIN", "AUTH", "FIELD"] },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "hr-human-resources", titleEn: "Human Resources", titleBn: "মানবসম্পদ",
    items: [
      {
        id: "hr-organogram-posts", labelEn: "Organogram & Posts", labelBn: "অর্গানোগ্রাম ও পদ", icon: Network, roles: ["SUPER_ADMIN", "DA", "SO", "ADMIN", "AUD", "AUTH", "FIELD"],
        subitems: [
          { id: "hr-organogram-tree", labelEn: "Organogram Tree", labelBn: "অর্গানোগ্রাম ট্রি", to: "/hrmis/organogram/tree", roles: ["SUPER_ADMIN", "DA", "SO", "ADMIN", "AUD", "AUTH"] },
          { id: "hr-posts-vacancy-register", labelEn: "Posts & Vacancy Register", labelBn: "পদ ও শূন্য পদের রেজিস্টার", to: "/hrmis/organogram/posts", roles: ["SUPER_ADMIN", "DA", "SO", "ADMIN", "AUD"] },
          { id: "hr-post-creation-abolition", labelEn: "Post Creation & Abolition", labelBn: "পদ সৃজন ও বিলুপ্তি", to: "/hrmis/organogram/post-changes", roles: ["SUPER_ADMIN", "DA", "AUTH", "ADMIN"] },
          { id: "hr-office-directory", labelEn: "Office Directory", labelBn: "অফিস নির্দেশিকা", to: "/hrmis/organogram/offices", roles: ["SUPER_ADMIN", "DA", "SO", "ADMIN", "FIELD", "AUD"] },
        ],
      },
      {
        id: "hr-employee-register", labelEn: "Employee Register", labelBn: "কর্মচারী রেজিস্টার", icon: Users, roles: ["SUPER_ADMIN", "SO", "DA", "FIN", "AUTH", "FIELD", "UDC", "REG", "AUD", "LEGAL"],
        subitems: [
          { id: "hr-employee-directory", labelEn: "Employee Directory", labelBn: "কর্মচারী নির্দেশিকা", to: "/hrmis/employees/directory", roles: ["SUPER_ADMIN", "SO", "DA", "FIN", "AUTH", "FIELD", "UDC", "REG", "AUD"] },
          { id: "hr-digital-service-book", labelEn: "Digital Service Book", labelBn: "ডিজিটাল সার্ভিস বুক", to: "/hrmis/employees/service-book", roles: ["SUPER_ADMIN", "SO", "DA", "FIN", "LEGAL", "AUD"] },
          { id: "hr-retired-separated", labelEn: "Retired & Separated", labelBn: "অবসরপ্রাপ্ত ও বিচ্ছিন্ন", to: "/hrmis/employees/separated", roles: ["SUPER_ADMIN", "SO", "FIN", "AUD"] },
          { id: "hr-employee-services-permissions", labelEn: "Employee Services & Permissions", labelBn: "কর্মচারী সেবা ও অনুমতি", to: "/hrmis/employees/services-permissions", roles: ["SUPER_ADMIN", "SO", "DA", "AUTH", "UDC", "REG", "AUD"] },
          { id: "hr-housing-vehicle-allotment", labelEn: "Housing & Vehicle Allotment", labelBn: "বাসা ও যানবাহন বরাদ্দ", to: "/hrmis/employees/housing-vehicle", roles: ["SUPER_ADMIN", "SO", "DA", "FIN", "AUTH", "AUD"] },
        ],
      },
      {
        id: "hr-recruitment", labelEn: "Recruitment", labelBn: "নিয়োগ", icon: UserPlus, roles: ["SUPER_ADMIN", "SO", "DA", "AUTH", "UDC", "REG", "ADMIN", "AUD", "FIELD"],
        subitems: [
          { id: "hr-vacancy-requisitions", labelEn: "Vacancy Requisitions", labelBn: "শূন্য পদের চাহিদা", to: "/hrmis/recruitment/requisitions", roles: ["SUPER_ADMIN", "SO", "DA", "AUTH"] },
          { id: "hr-job-circulars", labelEn: "Job Circulars", labelBn: "নিয়োগ বিজ্ঞপ্তি", to: "/hrmis/recruitment/circulars", roles: ["SUPER_ADMIN", "SO", "UDC", "REG", "ADMIN", "AUD"] },
          { id: "hr-candidate-pipeline-merit-list", labelEn: "Candidate Pipeline & Merit List", labelBn: "প্রার্থী পাইপলাইন ও মেধাতালিকা", to: "/hrmis/recruitment/candidates", roles: ["SUPER_ADMIN", "SO", "AUTH", "AUD"] },
          { id: "hr-appointment-joining-confirmation", labelEn: "Appointment, Joining & Confirmation", labelBn: "নিয়োগ, যোগদান ও স্থায়ীকরণ", to: "/hrmis/recruitment/joining", roles: ["SUPER_ADMIN", "SO", "DA", "FIELD", "AUTH"] },
          { id: "hr-contract-project-outsourced-staff", labelEn: "Contract, Project & Outsourced Staff", labelBn: "চুক্তি, প্রকল্প ও আউটসোর্স কর্মী", to: "/hrmis/recruitment/contract-project-staff", roles: ["SUPER_ADMIN", "SO", "DA", "AUTH", "ADMIN", "AUD"] },
        ],
      },
      {
        id: "hr-posting-transfer", labelEn: "Posting & Transfer", labelBn: "পদায়ন ও বদলি", icon: ArrowLeftRight, roles: ["SUPER_ADMIN", "SO", "DA", "AUTH", "FIELD", "AUD", "FIN"],
        subitems: [
          { id: "hr-posting-transfer-orders", labelEn: "Posting & Transfer Orders", labelBn: "পদায়ন ও বদলির আদেশ", to: "/hrmis/posting/orders", roles: ["SUPER_ADMIN", "SO", "DA", "AUTH", "FIELD", "AUD"] },
          { id: "hr-transfer-requests", labelEn: "Transfer Requests", labelBn: "বদলির আবেদন", to: "/hrmis/posting/requests", roles: ["SUPER_ADMIN", "SO", "AUTH", "FIELD"] },
          { id: "hr-lpc-release-joining", labelEn: "LPC, Release & Joining", labelBn: "এলপিসি, অবমুক্তি ও যোগদান", to: "/hrmis/posting/lpc-release", roles: ["SUPER_ADMIN", "SO", "FIN", "FIELD", "AUD"] },
          { id: "hr-deputation-lien-additional-charge", labelEn: "Deputation, Lien & Additional Charge", labelBn: "প্রেষণ, লিয়েন ও অতিরিক্ত দায়িত্ব", to: "/hrmis/posting/special-assignments", roles: ["SUPER_ADMIN", "SO", "DA", "FIN", "AUTH"] },
        ],
      },
      {
        id: "hr-attendance-leave", labelEn: "Attendance & Leave", labelBn: "হাজিরা ও ছুটি", icon: CalendarCheck, roles: ["SUPER_ADMIN", "SO", "AUTH", "FIELD", "UDC", "REG", "FIN", "AUD", "ADMIN"],
        subitems: [
          { id: "hr-daily-attendance-roster", labelEn: "Daily Attendance & Roster", labelBn: "দৈনিক হাজিরা ও রোস্টার", to: "/hrmis/attendance/daily", roles: ["SUPER_ADMIN", "SO", "AUTH", "FIELD", "UDC", "REG"] },
          { id: "hr-leave-applications-ex-bd-go", labelEn: "Leave Applications & Ex-BD GO", labelBn: "ছুটির আবেদন ও বহির্বাংলাদেশ জিও", to: "/hrmis/attendance/leave-apps", roles: ["SUPER_ADMIN", "SO", "AUTH", "FIELD"] },
          { id: "hr-leave-account-r-r-eligibility", labelEn: "Leave Account & R&R Eligibility", labelBn: "ছুটির হিসাব ও শ্রান্তি বিনোদন যোগ্যতা", to: "/hrmis/attendance/leave-balance", roles: ["SUPER_ADMIN", "SO", "AUTH", "FIN", "AUD"] },
          { id: "hr-holiday-calendar", labelEn: "Holiday Calendar", labelBn: "ছুটির ক্যালেন্ডার", to: "/hrmis/attendance/holidays", roles: ["SUPER_ADMIN", "SO", "ADMIN", "FIELD", "UDC", "REG"] },
          { id: "hr-special-duty-committee", labelEn: "Special Duty & Committee", labelBn: "বিশেষ দায়িত্ব ও কমিটি", to: "/hrmis/attendance/special-duty", roles: ["SUPER_ADMIN", "SO", "AUTH", "FIELD", "AUD"] },
        ],
      },
      {
        id: "hr-acr-training-compliance", labelEn: "ACR, Training & Compliance", labelBn: "এসিআর, প্রশিক্ষণ ও কমপ্লায়েন্স", icon: ClipboardCheck, roles: ["SUPER_ADMIN", "SO", "AUTH", "FIELD", "AUD", "LEGAL"],
        subitems: [
          { id: "hr-acr-apar-cycles", labelEn: "ACR / APAR Cycles", labelBn: "এসিআর / এপিএআর চক্র", to: "/hrmis/acr/cycles", roles: ["SUPER_ADMIN", "SO", "AUTH"] },
          { id: "hr-acr-review-countersign", labelEn: "ACR Review & Countersign", labelBn: "এসিআর পর্যালোচনা ও প্রতিস্বাক্ষর", to: "/hrmis/acr/review", roles: ["SUPER_ADMIN", "AUTH", "SO"] },
          { id: "hr-training-calendar-records", labelEn: "Training Calendar & Records", labelBn: "প্রশিক্ষণ ক্যালেন্ডার ও রেকর্ড", to: "/hrmis/acr/training", roles: ["SUPER_ADMIN", "SO", "AUTH", "FIELD", "AUD"] },
          { id: "hr-asset-declaration-সম-পদ-ব-বরণ", labelEn: "Asset Declaration (সম্পদ বিবরণী)", labelBn: "সম্পদ বিবরণী", to: "/hrmis/acr/asset-declaration", roles: ["SUPER_ADMIN", "SO", "LEGAL", "AUTH", "AUD"] },
          { id: "hr-study-foreign-tour-bond", labelEn: "Study, Foreign Tour & Bond", labelBn: "অধ্যয়ন, বিদেশ সফর ও বন্ড", to: "/hrmis/acr/study-foreign-tour", roles: ["SUPER_ADMIN", "SO", "AUTH", "FIELD", "LEGAL", "AUD"] },
        ],
      },
      {
        id: "hr-promotion-seniority", labelEn: "Promotion & Seniority", labelBn: "পদোন্নতি ও জ্যেষ্ঠতা", icon: TrendingUp, roles: ["SUPER_ADMIN", "DA", "SO", "AUTH", "AUD", "FIN"],
        subitems: [
          { id: "hr-gradation-list-seniority", labelEn: "Gradation List (Seniority)", labelBn: "গ্রেডেশন তালিকা (জ্যেষ্ঠতা)", to: "/hrmis/promotion/gradation", roles: ["SUPER_ADMIN", "DA", "SO", "AUTH", "AUD"] },
          { id: "hr-promotion-proposals-dpc", labelEn: "Promotion Proposals & DPC", labelBn: "পদোন্নতি প্রস্তাব ও ডিপিসি", to: "/hrmis/promotion/proposals", roles: ["SUPER_ADMIN", "SO", "DA", "AUTH"] },
          { id: "hr-promotion-orders", labelEn: "Promotion Orders", labelBn: "পদোন্নতির আদেশ", to: "/hrmis/promotion/orders", roles: ["SUPER_ADMIN", "SO", "DA", "FIN", "AUTH", "AUD"] },
          { id: "hr-annual-increment-time-scale", labelEn: "Annual Increment & Time Scale", labelBn: "বার্ষিক ইনক্রিমেন্ট ও টাইম স্কেল", to: "/hrmis/promotion/increment", roles: ["SUPER_ADMIN", "SO", "FIN", "AUTH"] },
        ],
      },
    ],
  },
  {
    id: "hr-payroll-retirement", titleEn: "Payroll & Retirement", titleBn: "পে-রোল ও অবসর",
    items: [
      {
        id: "hr-payroll", labelEn: "Payroll", labelBn: "পে-রোল", icon: Wallet, roles: ["SUPER_ADMIN", "FIN", "SO", "AUTH", "AUD", "UDC", "REG"],
        subitems: [
          { id: "hr-pay-fixation-ibas-ready", labelEn: "Pay Fixation (iBAS++ Ready)", labelBn: "বেতন নির্ধারণ (iBAS++ প্রস্তুত)", to: "/hrmis/payroll/fixation", roles: ["SUPER_ADMIN", "FIN", "SO", "AUTH", "AUD"] },
          { id: "hr-monthly-pay-bill-eft", labelEn: "Monthly Pay Bill & EFT", labelBn: "মাসিক বেতন বিল ও ইএফটি", to: "/hrmis/payroll/pay-bill", roles: ["SUPER_ADMIN", "FIN", "AUTH", "AUD"] },
          { id: "hr-allowances-deductions", labelEn: "Allowances & Deductions", labelBn: "ভাতা ও কর্তন", to: "/hrmis/payroll/components", roles: ["SUPER_ADMIN", "FIN", "SO"] },
          { id: "hr-arrears-festival-boishakhi-bonus", labelEn: "Arrears, Festival & Boishakhi Bonus", labelBn: "বকেয়া, উৎসব ও বৈশাখী বোনাস", to: "/hrmis/payroll/arrears-bonus", roles: ["SUPER_ADMIN", "FIN", "AUTH", "AUD"] },
          { id: "hr-pay-slips-tax-certificates", labelEn: "Pay Slips & Tax Certificates", labelBn: "পে স্লিপ ও কর সনদ", to: "/hrmis/payroll/pay-slips", roles: ["SUPER_ADMIN", "FIN", "SO", "UDC", "REG", "AUD"] },
          { id: "hr-tour-ta-da-transfer-claims", labelEn: "Tour, TA/DA & Transfer Claims", labelBn: "সফর, টিএ/ডিএ ও বদলি দাবি", to: "/hrmis/payroll/tour-claims", roles: ["SUPER_ADMIN", "FIN", "SO", "AUTH", "AUD"] },
          { id: "hr-loans-advances", labelEn: "Loans & Advances", labelBn: "ঋণ ও অগ্রিম", to: "/hrmis/payroll/loans-advances", roles: ["SUPER_ADMIN", "FIN", "SO", "AUTH", "AUD"] },
        ],
      },
      {
        id: "hr-gpf-pension-retirement", labelEn: "GPF, Pension & Retirement", labelBn: "জিপিএফ, পেনশন ও অবসর", icon: PiggyBank, roles: ["SUPER_ADMIN", "FIN", "SO", "AUD", "AUTH", "DA"],
        subitems: [
          { id: "hr-gpf-accounts-ledger", labelEn: "GPF Accounts & Ledger", labelBn: "জিপিএফ হিসাব ও লেজার", to: "/hrmis/retirement/gpf-accounts", roles: ["SUPER_ADMIN", "FIN", "SO", "AUD"] },
          { id: "hr-gpf-advance-withdrawal", labelEn: "GPF Advance & Withdrawal", labelBn: "জিপিএফ অগ্রিম ও উত্তোলন", to: "/hrmis/retirement/gpf-advances", roles: ["SUPER_ADMIN", "FIN", "SO", "AUTH"] },
          { id: "hr-prl-retirement-forecast", labelEn: "PRL & Retirement Forecast", labelBn: "পিআরএল ও অবসর পূর্বাভাস", to: "/hrmis/retirement/prl-forecast", roles: ["SUPER_ADMIN", "SO", "FIN", "DA", "AUD"] },
          { id: "hr-pension-lump-grant-family-pension", labelEn: "Pension, Lump Grant & Family Pension", labelBn: "পেনশন, লাম্প গ্রান্ট ও পারিবারিক পেনশন", to: "/hrmis/retirement/pension-cases", roles: ["SUPER_ADMIN", "FIN", "SO", "AUTH", "AUD"] },
          { id: "hr-welfare-medical-benefits", labelEn: "Welfare & Medical Benefits", labelBn: "কল্যাণ ও চিকিৎসা সুবিধা", to: "/hrmis/retirement/welfare-medical", roles: ["SUPER_ADMIN", "FIN", "SO", "AUTH", "AUD"] },
          { id: "hr-separation-final-settlement", labelEn: "Separation & Final Settlement", labelBn: "চাকরি ত্যাগ ও চূড়ান্ত নিষ্পত্তি", to: "/hrmis/retirement/separation-settlement", roles: ["SUPER_ADMIN", "SO", "FIN", "DA", "AUTH", "AUD"] },
        ],
      },
    ],
  },
  {
    id: "hr-oversight", titleEn: "Oversight", titleBn: "তদারকি",
    items: [
      {
        id: "hr-disciplinary-legal", labelEn: "Disciplinary & Legal", labelBn: "শৃঙ্খলা ও আইন", icon: Scale, roles: ["SUPER_ADMIN", "LEGAL", "SO", "AUTH", "AUD"],
        subitems: [
          { id: "hr-departmental-proceedings", labelEn: "Departmental Proceedings", labelBn: "বিভাগীয় মামলা", to: "/hrmis/disciplinary/proceedings", roles: ["SUPER_ADMIN", "LEGAL", "SO", "AUTH"] },
          { id: "hr-appeal-review", labelEn: "Appeal & Review", labelBn: "আপিল ও পর্যালোচনা", to: "/hrmis/disciplinary/appeals", roles: ["SUPER_ADMIN", "LEGAL", "AUTH", "AUD"] },
          { id: "hr-administrative-tribunal-court-cases", labelEn: "Administrative Tribunal & Court Cases", labelBn: "প্রশাসনিক ট্রাইব্যুনাল ও আদালতের মামলা", to: "/hrmis/disciplinary/court-cases", roles: ["SUPER_ADMIN", "LEGAL", "SO", "AUD"] },
          { id: "hr-clearance-audit-rti", labelEn: "Clearance, Audit & RTI", labelBn: "ছাড়পত্র, অডিট ও তথ্য অধিকার", to: "/hrmis/disciplinary/clearance-audit-rti", roles: ["SUPER_ADMIN", "LEGAL", "SO", "AUTH", "AUD"] },
        ],
      },
      {
        id: "hr-reports", labelEn: "Reports", labelBn: "প্রতিবেদন", icon: BarChart3, roles: ["SUPER_ADMIN", "SO", "DA", "ADMIN", "AUD", "AUTH", "FIN", "LEGAL"],
        subitems: [
          { id: "hr-manpower-vacancy-report", labelEn: "Manpower & Vacancy Report", labelBn: "জনবল ও শূন্য পদের প্রতিবেদন", to: "/hrmis/reports/manpower", roles: ["SUPER_ADMIN", "SO", "DA", "ADMIN", "AUD", "AUTH"] },
          { id: "hr-leave-attendance-acr-report", labelEn: "Leave, Attendance & ACR Report", labelBn: "ছুটি, হাজিরা ও এসিআর প্রতিবেদন", to: "/hrmis/reports/leave-acr", roles: ["SUPER_ADMIN", "SO", "AUTH", "ADMIN", "AUD"] },
          { id: "hr-payroll-tax-ibas-reconciliation", labelEn: "Payroll, Tax & iBAS++ Reconciliation", labelBn: "পে-রোল, কর ও iBAS++ মিলকরণ", to: "/hrmis/reports/payroll", roles: ["SUPER_ADMIN", "FIN", "ADMIN", "AUD", "AUTH"] },
          { id: "hr-gpf-pension-retirement-forecast", labelEn: "GPF, Pension & Retirement Forecast", labelBn: "জিপিএফ, পেনশন ও অবসর পূর্বাভাস", to: "/hrmis/reports/retirement", roles: ["SUPER_ADMIN", "FIN", "SO", "ADMIN", "AUD"] },
          { id: "hr-audit-trail-access-log", labelEn: "Audit Trail & Access Log", labelBn: "অডিট ট্রেইল ও অ্যাক্সেস লগ", to: "/hrmis/reports/audit-trail", roles: ["SUPER_ADMIN", "ADMIN", "AUD", "LEGAL"] },
        ],
      },
    ],
  },
  {
    id: "hr-administration", titleEn: "Administration", titleBn: "প্রশাসন",
    items: [
      {
        id: "hr-settings-admin", labelEn: "Settings & Admin", labelBn: "সেটিংস ও অ্যাডমিন", icon: Settings, roles: ["SUPER_ADMIN", "ADMIN", "FIN", "SO"],
        subitems: [
          { id: "hr-institution-service-rules-profile", labelEn: "Institution & Service Rules Profile", labelBn: "প্রতিষ্ঠান ও চাকরি বিধি প্রোফাইল", to: "/hrmis/settings/institution", roles: ["SUPER_ADMIN", "ADMIN"] },
          { id: "hr-grade-pay-scale-components", labelEn: "Grade, Pay Scale & Components", labelBn: "গ্রেড, বেতন স্কেল ও উপাদান", to: "/hrmis/settings/pay-scale", roles: ["SUPER_ADMIN", "ADMIN", "FIN"] },
          { id: "hr-leave-gpf-pension-rules", labelEn: "Leave, GPF & Pension Rules", labelBn: "ছুটি, জিপিএফ ও পেনশন বিধি", to: "/hrmis/settings/service-rules", roles: ["SUPER_ADMIN", "ADMIN", "SO", "FIN"] },
          { id: "hr-approval-chains-notice-templates", labelEn: "Approval Chains & Notice Templates", labelBn: "অনুমোদন চেইন ও নোটিশ টেমপ্লেট", to: "/hrmis/settings/workflows", roles: ["SUPER_ADMIN", "ADMIN", "SO"] },
          { id: "hr-gems-ibas-export-mapping", labelEn: "GEMS / iBAS++ Export Mapping", labelBn: "GEMS / iBAS++ এক্সপোর্ট ম্যাপিং", to: "/hrmis/settings/integrations", roles: ["SUPER_ADMIN", "ADMIN", "SO", "FIN"] },
        ],
      },
    ],
  },
];
