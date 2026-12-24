import {
  Accessibility, Activity, AlertTriangle, Archive, ArrowLeftRight, BadgeCheck, BarChart3, BellRing, CalendarCheck,
  BookMarked, BookOpenCheck, BriefcaseBusiness, Building2, CalendarClock, ClipboardList, Database,
  FileBarChart, FileCheck2, FilePlus2, FileSearch, FileSpreadsheet, FileUp, Eye, FolderKanban, Gauge, Gavel, Globe2,
  HandCoins, HeartHandshake, HeartPulse, Hourglass, Inbox, Landmark, LayoutDashboard, LayoutGrid, ListChecks, Map,
  MapPinned, MessageSquareWarning, Network, PackageSearch, Presentation, Scale, Share2,
  ScrollText, Settings, ShieldCheck, SlidersHorizontal, Star, Target, TrendingUp, Trophy,
  UserCog, Users, WalletCards,
} from "lucide-react";
import type { SidebarSectionGroup } from "@/config/menu/types";
import type { EOfficeRole } from "@/stores/useAppStore";

const ALL_ROLES: EOfficeRole[] = ["SUPER_ADMIN", "ADMIN", "REG", "DA", "SO", "AUTH", "AUD", "INSP", "UDC", "RK", "SURV", "LEGAL", "FIN", "FIELD", "GRO", "CO", "INV", "APP_AUTH"];
const EXEC: EOfficeRole[] = ["SUPER_ADMIN", "AUTH"];
const PLAN: EOfficeRole[] = ["SO"];
const ANALYST: EOfficeRole[] = ["DA"];
const FOCAL: EOfficeRole[] = ["CO"];
const FIELD: EOfficeRole[] = ["FIELD"];
const STEWARD: EOfficeRole[] = ["RK"];
const APPROVER: EOfficeRole[] = ["APP_AUTH"];
const ADMIN: EOfficeRole[] = ["ADMIN"];
const AUD: EOfficeRole[] = ["AUD"];

/**
 * Module 10 — MIS & Analytics Dashboard (Officer Sidebar)
 * 9 main menus, 46 entries: 37 from pakiza_gov360_mis_analytics_frontend_master_spec.md §3.1
 * plus 9 gap entries added 24 Dec 2026 (submission, SDG, commitments, survey,
 * period close, report requests, equity, digital health, forecast). 
 * Sidebar/topbar shell only — page design comes later. Public /public/mis routes are
 * a separate portal and intentionally not in the officer sidebar.
 * Spec roles mapped to existing demo roles: EXEC=AUTH, PLAN=SO, ANALYST=DA,
 * FOCAL=CO, FIELD=FIELD, STEWARD=RK, APPROVER=APP_AUTH, DESK=UDC/REG.
 * Locked decisions override spec conflicts: sidebar 260px, rounded-lg,
 * default English, SUPER_ADMIN sees every entry, demo account stays.
 */
export const misAnalyticsMenuGroups: SidebarSectionGroup[] = [
  {
    id: "mis-executive", titleEn: "Executive", titleBn: "নির্বাহী",
    items: [
      {
        id: "mis-executive-command", labelEn: "Executive Command", labelBn: "নির্বাহী কমান্ড", icon: Gauge,
        roles: [...EXEC, ...PLAN, ...ANALYST, ...FOCAL, ...STEWARD, ...APPROVER],
        subitems: [
          { id: "mis-ministry-overview", labelEn: "Ministry Overview", labelBn: "মন্ত্রণালয় সারসংক্ষেপ", to: "/mis/executive/overview", icon: LayoutDashboard, roles: ALL_ROLES },
          { id: "mis-exceptions-red-kpis", labelEn: "Exceptions & Red KPIs", labelBn: "ব্যতিক্রম ও লাল কেপিআই", to: "/mis/executive/exceptions", icon: AlertTriangle, roles: [...EXEC, ...PLAN, ...ANALYST, ...FOCAL, ...APPROVER] },
          { id: "mis-executive-brief-meeting-pack", labelEn: "Executive Brief & Meeting Pack", labelBn: "নির্বাহী ব্রিফ ও সভা প্যাক", to: "/mis/executive/meeting-pack", icon: Presentation, roles: [...EXEC, ...PLAN, ...ANALYST, ...APPROVER] },
          { id: "mis-public-summary-preview", labelEn: "Public Summary Preview", labelBn: "জনসাধারণের সারসংক্ষেপ প্রিভিউ", to: "/mis/executive/public-preview", icon: Eye, roles: [...EXEC, ...STEWARD, ...APPROVER, ...ANALYST] },
        ],
      },
      {
        id: "mis-my-desk", labelEn: "My Desk", labelBn: "আমার ডেস্ক", icon: Inbox, roles: ALL_ROLES,
        subitems: [
          { id: "mis-my-kpis-alerts", labelEn: "My KPIs & Alerts", labelBn: "আমার কেপিআই ও সতর্কতা", to: "/mis/my-desk/kpis-alerts", icon: Activity, roles: ALL_ROLES },
          { id: "mis-follow-up-actions", labelEn: "Follow-Up Actions", labelBn: "ফলো-আপ কার্যক্রম", to: "/mis/my-desk/actions", icon: ListChecks, roles: [...EXEC, ...PLAN, ...FOCAL, ...FIELD, ...APPROVER] },
          { id: "mis-my-saved-reports", labelEn: "My Saved Reports", labelBn: "আমার সংরক্ষিত প্রতিবেদন", to: "/mis/my-desk/reports", icon: Archive, roles: ALL_ROLES },
          { id: "mis-commitments-directives", labelEn: "Commitments & Directives", labelBn: "অঙ্গীকার ও নির্দেশনা", to: "/mis/my-desk/commitments-directives", icon: Gavel, roles: [...EXEC, ...PLAN, ...ANALYST, ...FOCAL, ...APPROVER, ...AUD] },
          { id: "mis-report-requests", labelEn: "Report Requests", labelBn: "প্রতিবেদনের অনুরোধ", to: "/mis/my-desk/report-requests", icon: FilePlus2, roles: ALL_ROLES },
        ],
      },
    ],
  },
  {
    id: "mis-performance", titleEn: "Performance", titleBn: "কর্মসম্পাদন",
    items: [
      {
        id: "mis-performance-gpms", labelEn: "Performance & GPMS", labelBn: "কর্মসম্পাদন ও জিপিএমএস", icon: Target,
        roles: [...EXEC, ...PLAN, ...ANALYST, ...FOCAL, ...APPROVER, ...AUD],
        subitems: [
          { id: "mis-strategic-annual-plan", labelEn: "3-Year Strategic & Annual Plan", labelBn: "৩ বছরের কৌশলগত ও বার্ষিক পরিকল্পনা", to: "/mis/performance/plans", icon: ScrollText, roles: [...EXEC, ...PLAN, ...APPROVER, ...AUD] },
          { id: "mis-kpi-scorecard-weighting", labelEn: "KPI Scorecard & Weighting", labelBn: "কেপিআই স্কোরকার্ড ও ওজন", to: "/mis/performance/scorecard", icon: Trophy, roles: [...EXEC, ...PLAN, ...ANALYST, ...FOCAL, ...AUD] },
          { id: "mis-five-accountability-tools", labelEn: "Five Accountability Tools", labelBn: "পাঁচটি জবাবদিহি উপকরণ", to: "/mis/performance/accountability-tools", icon: ShieldCheck, roles: [...EXEC, ...PLAN, ...FOCAL, ...APPROVER, ...AUD] },
          { id: "mis-quarterly-review-evidence", labelEn: "Quarterly Review & Evidence", labelBn: "ত্রৈমাসিক পর্যালোচনা ও প্রমাণ", to: "/mis/performance/quarterly-review", icon: FileCheck2, roles: [...EXEC, ...PLAN, ...FOCAL, ...APPROVER, ...AUD] },
          { id: "mis-strategic-performance-report", labelEn: "Strategic Performance Report", labelBn: "কৌশলগত কর্মসম্পাদন প্রতিবেদন", to: "/mis/performance/report", icon: FileBarChart, roles: [...EXEC, ...PLAN, ...APPROVER, ...AUD] },
          { id: "mis-sdg-national-commitments", labelEn: "SDG & National Commitments", labelBn: "এসডিজি ও জাতীয় অঙ্গীকার", to: "/mis/performance/sdg-commitments", icon: Globe2, roles: [...EXEC, ...PLAN, ...ANALYST, ...FOCAL, ...APPROVER, ...AUD] },
          { id: "mis-forecast-required-run-rate", labelEn: "Forecast & Required Run-Rate", labelBn: "পূর্বাভাস ও প্রয়োজনীয় গতি", to: "/mis/performance/forecast-run-rate", icon: Hourglass, roles: [...EXEC, ...PLAN, ...ANALYST, ...FOCAL, ...AUD] },
        ],
      },
    ],
  },
  {
    id: "mis-analytics", titleEn: "Analytics", titleBn: "বিশ্লেষণ",
    items: [
      {
        id: "mis-operations-citizen-analytics", labelEn: "Operations & Citizen Analytics", labelBn: "কার্যক্রম ও নাগরিক বিশ্লেষণ", icon: BarChart3,
        roles: [...EXEC, ...PLAN, ...ANALYST, ...FOCAL, ...FIELD, ...ADMIN, ...AUD], 
        subitems: [
          { id: "mis-e-office-file-pendency", labelEn: "e-Office & File Pendency", labelBn: "ই-অফিস ও নথি ঝুলে থাকা", to: "/mis/analytics/e-office", icon: FolderKanban, roles: [...EXEC, ...ANALYST, ...FOCAL, ...FIELD, ...AUD] },
          { id: "mis-citizen-services-charter-sla", labelEn: "Citizen Services & Charter SLA", labelBn: "নাগরিক সেবা ও চার্টার এসএলএ", to: "/mis/analytics/citizen-services", icon: HeartHandshake, roles: [...EXEC, ...ANALYST, ...FOCAL, ...FIELD, ...AUD] },
          { id: "mis-land-property-portfolio", labelEn: "Land & Property Portfolio", labelBn: "ভূমি ও সম্পত্তি পোর্টফোলিও", to: "/mis/analytics/land-property", icon: Landmark, roles: [...EXEC, ...ANALYST, ...FOCAL, ...AUD] },
          { id: "mis-licensing-enforcement", labelEn: "Licensing & Enforcement", labelBn: "লাইসেন্স ও প্রয়োগ", to: "/mis/analytics/licensing", icon: BadgeCheck, roles: [...EXEC, ...ANALYST, ...FOCAL, ...FIELD, ...AUD] },
          { id: "mis-grievance-grs-root-cause", labelEn: "Grievance & GRS Root Cause", labelBn: "অভিযোগ ও জিআরএস মূল কারণ", to: "/mis/analytics/grievance", icon: MessageSquareWarning, roles: [...EXEC, ...ANALYST, ...FOCAL, ...FIELD, ...AUD] },
          { id: "mis-survey-satisfaction", labelEn: "Survey & Satisfaction", labelBn: "জরিপ ও সন্তুষ্টি", to: "/mis/analytics/survey-satisfaction", icon: Star, roles: [...EXEC, ...ANALYST, ...FOCAL, ...FIELD, ...AUD] },
          { id: "mis-equity-inclusion", labelEn: "Equity & Inclusion", labelBn: "সমতা ও অন্তর্ভুক্তি", to: "/mis/analytics/equity-inclusion", icon: Accessibility, roles: [...EXEC, ...PLAN, ...ANALYST, ...FOCAL, ...FIELD, ...AUD] },
          { id: "mis-digital-service-health", labelEn: "Digital Service Health", labelBn: "ডিজিটাল সেবার স্বাস্থ্য", to: "/mis/analytics/digital-service-health", icon: HeartPulse, roles: [...EXEC, ...ANALYST, ...FOCAL, ...FIELD, ...ADMIN, ...AUD] },
        ],
      },
      {
        id: "mis-finance-hr-asset-analytics", labelEn: "Finance, HR & Asset Analytics", labelBn: "অর্থ, মানবসম্পদ ও সম্পদ বিশ্লেষণ", icon: TrendingUp,
        roles: [...EXEC, ...PLAN, ...ANALYST, ...FOCAL, ...AUD],
        subitems: [
          { id: "mis-revenue-collection", labelEn: "Revenue & Collection", labelBn: "রাজস্ব ও আদায়", to: "/mis/analytics/revenue", icon: HandCoins, roles: [...EXEC, ...ANALYST, ...FOCAL, ...AUD] },
          { id: "mis-budget-adp-imed-progress", labelEn: "Budget, ADP & IMED Progress", labelBn: "বাজেট, এডিপি ও আইএমইডি অগ্রগতি", to: "/mis/analytics/budget-adp", icon: WalletCards, roles: [...EXEC, ...PLAN, ...ANALYST, ...FOCAL, ...AUD] },
          { id: "mis-procurement-asset-cycle", labelEn: "Procurement & Asset Cycle", labelBn: "ক্রয় ও সম্পদ চক্র", to: "/mis/analytics/procurement-asset", icon: PackageSearch, roles: [...EXEC, ...ANALYST, ...FOCAL, ...AUD] },
          { id: "mis-hrmis-vacancy-payroll", labelEn: "HRMIS, Vacancy & Payroll", labelBn: "এইচআরএমআইএস, শূন্য পদ ও পে-রোল", to: "/mis/analytics/hrmis", icon: Users, roles: [...EXEC, ...ANALYST, ...FOCAL, ...AUD] },
        ],
      },
      {
        id: "mis-gis-field-performance", labelEn: "GIS & Field Performance", labelBn: "জিআইএস ও মাঠ কর্মসম্পাদন", icon: Map,
        roles: [...EXEC, ...PLAN, ...ANALYST, ...FIELD, ...AUD],
        subitems: [
          { id: "mis-national-district-choropleth-map", labelEn: "National & District Choropleth Map", labelBn: "জাতীয় ও জেলা মানচিত্র", to: "/mis/gis/map", icon: MapPinned, roles: [...EXEC, ...PLAN, ...ANALYST, ...FIELD, ...AUD] },
          { id: "mis-division-district-office-ranking", labelEn: "Division, District & Office Ranking", labelBn: "বিভাগ, জেলা ও অফিস র‍্যাংকিং", to: "/mis/gis/hierarchy", icon: Building2, roles: [...EXEC, ...PLAN, ...ANALYST, ...FIELD, ...AUD] },
          { id: "mis-field-visits-coverage", labelEn: "Field Visits & Coverage", labelBn: "মাঠ পরিদর্শন ও কভারেজ", to: "/mis/gis/coverage", icon: BriefcaseBusiness, roles: [...EXEC, ...ANALYST, ...FIELD, ...AUD] },
        ],
      },
    ],
  },
  {
    id: "mis-reports", titleEn: "Reports", titleBn: "প্রতিবেদন",
    items: [
      {
        id: "mis-reports-builder", labelEn: "Reports & Builder", labelBn: "প্রতিবেদন ও বিল্ডার", icon: FileSpreadsheet,
        roles: [...EXEC, ...PLAN, ...ANALYST, ...STEWARD, ...APPROVER, ...ADMIN, ...AUD],
        subitems: [
          { id: "mis-report-catalogue-export", labelEn: "Report Catalogue & Export", labelBn: "প্রতিবেদন তালিকা ও এক্সপোর্ট", to: "/mis/reports/catalogue", icon: BookOpenCheck, roles: ALL_ROLES },
          { id: "mis-custom-report-builder", labelEn: "Custom Report Builder", labelBn: "কাস্টম প্রতিবেদন বিল্ডার", to: "/mis/reports/builder", icon: SlidersHorizontal, roles: [...ANALYST, ...PLAN, ...STEWARD, ...ADMIN] },
          { id: "mis-scheduled-reports", labelEn: "Scheduled Reports", labelBn: "নির্ধারিত প্রতিবেদন", to: "/mis/reports/scheduled", icon: CalendarClock, roles: [...ANALYST, ...PLAN, ...ADMIN, ...EXEC] },
          { id: "mis-external-submission-tracker", labelEn: "External Submission Tracker", labelBn: "বাহ্যিক জমা ট্র্যাকার", to: "/mis/reports/submissions", icon: ClipboardList, roles: [...PLAN, ...STEWARD, ...EXEC, ...APPROVER, ...AUD] },
        ],
      },
    ],
  },
  {
    id: "mis-governance", titleEn: "Governance & Settings", titleBn: "শাসন ও সেটিংস",
    items: [
      {
        id: "mis-kpi-data-governance", labelEn: "KPI & Data Governance", labelBn: "কেপিআই ও ডেটা শাসন", icon: Database,
        roles: [...EXEC, ...PLAN, ...ANALYST, ...STEWARD, ...FOCAL, ...FIELD, ...APPROVER, ...ADMIN, ...AUD],
        subitems: [
          { id: "mis-kpi-dictionary-targets", labelEn: "KPI Dictionary & Targets", labelBn: "কেপিআই অভিধান ও লক্ষ্য", to: "/mis/governance/kpi-catalogue", icon: BookMarked, roles: [...ANALYST, ...PLAN, ...STEWARD, ...ADMIN, ...AUD] },
          { id: "mis-data-source-register", labelEn: "Data Source Register", labelBn: "ডেটা উৎস রেজিস্টার", to: "/mis/governance/sources", icon: Network, roles: [...STEWARD, ...ANALYST, ...ADMIN, ...AUD] },
          { id: "mis-freshness-completeness-issues", labelEn: "Freshness, Completeness & Issues", labelBn: "সতেজতা, পূর্ণতা ও সমস্যা", to: "/mis/governance/quality", icon: FileSearch, roles: [...STEWARD, ...ANALYST, ...FOCAL, ...ADMIN, ...AUD] },
          { id: "mis-cross-system-reconciliation", labelEn: "Cross-System Reconciliation", labelBn: "ক্রস-সিস্টেম মিলকরণ", to: "/mis/governance/reconciliation", icon: ArrowLeftRight, roles: [...STEWARD, ...ANALYST, ...EXEC, ...AUD] },
          { id: "mis-access-export-audit-trail", labelEn: "Access & Export Audit Trail", labelBn: "প্রবেশ ও এক্সপোর্ট অডিট ট্রেইল", to: "/mis/governance/audit", icon: Scale, roles: [...ADMIN, ...AUD, ...STEWARD] },
          { id: "mis-data-submission-import", labelEn: "Data Submission & Import", labelBn: "ডেটা জমা ও ইমপোর্ট", to: "/mis/governance/data-submission-import", icon: FileUp, roles: [...STEWARD, ...ANALYST, ...FOCAL, ...FIELD, ...ADMIN, ...AUD] },
          { id: "mis-period-close-restatement", labelEn: "Period Close & Restatement", labelBn: "মেয়াদ বন্ধ ও পুনঃউপস্থাপন", to: "/mis/governance/period-close-restatement", icon: CalendarCheck, roles: [...STEWARD, ...ANALYST, ...PLAN, ...APPROVER, ...ADMIN, ...AUD] },
        ],
      },
      {
        id: "mis-alerts-open-data-settings", labelEn: "Alerts, Open Data & Settings", labelBn: "সতর্কতা, উন্মুক্ত ডেটা ও সেটিংস", icon: Settings,
        roles: [...EXEC, ...PLAN, ...ANALYST, ...STEWARD, ...APPROVER, ...ADMIN, ...AUD],
        subitems: [
          { id: "mis-alert-rules-escalations", labelEn: "Alert Rules & Escalations", labelBn: "সতর্কতা বিধি ও এসকেলেশন", to: "/mis/settings/alerts", icon: BellRing, roles: [...ADMIN, ...ANALYST, ...PLAN] },
          { id: "mis-open-data-publishing", labelEn: "Open Data Publishing (data.gov.bd)", labelBn: "উন্মুক্ত ডেটা প্রকাশ (data.gov.bd)", to: "/mis/settings/open-data", icon: Share2, roles: [...STEWARD, ...APPROVER, ...ADMIN, ...AUD] },
          { id: "mis-dashboard-layout-hierarchy", labelEn: "Dashboard Layout & Hierarchy", labelBn: "ড্যাশবোর্ড বিন্যাস ও স্তর", to: "/mis/settings/layout-hierarchy", icon: LayoutGrid, roles: [...ADMIN, ...EXEC, ...ANALYST] },
          { id: "mis-analytics-roles-classification", labelEn: "Analytics Roles & Classification", labelBn: "বিশ্লেষণ ভূমিকা ও শ্রেণিবিন্যাস", to: "/mis/settings/roles", icon: UserCog, roles: [...ADMIN] },
        ],
      },
    ],
  },
];
