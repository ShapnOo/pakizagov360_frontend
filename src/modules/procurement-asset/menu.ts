import {
  AlertTriangle, ArrowLeftRight, ArrowRightLeft, BadgeCheck, Ban, Bell, BookOpen, BookOpenCheck, BriefcaseBusiness, Building2, Calculator, CalendarRange, Car, ClipboardCheck, Cog, FileBarChart, FileCheck2, FilePlus2, FileSignature, Flag, FolderKanban, Fuel, Gauge, Gavel, Globe2, Hammer, HandHelping, HeartHandshake, Inbox, Landmark, LayoutDashboard, ListChecks, MessageSquareWarning, Package, PackageCheck, PackageSearch, PlusCircle, QrCode, ReceiptText, Repeat, Scale, ScrollText, Settings, ShieldAlert, ShieldCheck, ShieldPlus, Trash2, Users, Vault, Wallet, Warehouse, Wrench,
} from "lucide-react";
import type { SidebarSectionGroup } from "@/config/menu/types";
import type { EOfficeRole } from "@/stores/useAppStore";

const ALL_ROLES: EOfficeRole[] = ["SUPER_ADMIN", "ADMIN", "REG", "DA", "SO", "AUTH", "AUD", "INSP", "UDC", "RK", "SURV", "LEGAL", "FIN", "FIELD", "GRO", "CO", "INV", "APP_AUTH"];
const PO: EOfficeRole[] = ["SO"];
const REQ: EOfficeRole[] = ["DA"];
const TEC: EOfficeRole[] = ["CO"];
const HOPE: EOfficeRole[] = ["AUTH", "APP_AUTH"];
const CM: EOfficeRole[] = ["FIELD"];
const STORE: EOfficeRole[] = ["RK"];
const ASSET: EOfficeRole[] = ["INSP"];
const CUST: EOfficeRole[] = ["UDC"];
const TRANS: EOfficeRole[] = ["SURV"];
const FIN: EOfficeRole[] = ["FIN"];
const LEGAL: EOfficeRole[] = ["LEGAL"];
const ADMIN: EOfficeRole[] = ["ADMIN"];
const AUD: EOfficeRole[] = ["AUD"];

/**
 * Module 06 — Procurement & Asset Management (Officer Sidebar)
 * 11 main menus, 69 leaf routes (46 spec + 5 analysis additions; My Desk
 * reworked 24 Dec 2026 into nested New Requisition / My Requisitions style
 * with dot subitems, 22 leaf routes replacing the 4 flat entries) from
 * pakiza_gov360_procurement_asset_frontend_master_spec.md §3.1.
 * Sidebar/topbar shell only — page design comes later. Vendor /vendor routes are
 * a separate portal and intentionally not in the officer sidebar.
 * Spec roles mapped to existing demo roles: PO=SO, REQ=DA, TEC=CO,
 * HOPE=AUTH/APP_AUTH, CM=FIELD, STORE=RK, ASSET=INSP, CUST=UDC, TRANS=SURV.
 * Locked decisions override spec conflicts: sidebar 260px, rounded-lg,
 * default English, SUPER_ADMIN sees every entry, demo account stays.
 */
export const procurementAssetMenuGroups: SidebarSectionGroup[] = [
  {
    id: "proc-overview", titleEn: "Overview", titleBn: "সারসংক্ষেপ",
    items: [
      { id: "proc-dashboard", labelEn: "Dashboard", labelBn: "ড্যাশবোর্ড", icon: LayoutDashboard, roles: ALL_ROLES, subitems: [{ id: "proc-overview-entry", labelEn: "Procurement & Asset Overview", labelBn: "ক্রয় ও সম্পদ সারসংক্ষেপ", to: "/procurement/dashboard", icon: Gauge, roles: ALL_ROLES }] },
      {
        id: "proc-my-desk", labelEn: "My Desk", labelBn: "আমার ডেস্ক", icon: Inbox, roles: ALL_ROLES,
        subitems: [
          {
            id: "proc-new-requisition", labelEn: "New Requisition", labelBn: "নতুন চাহিদা", icon: PlusCircle, roles: ALL_ROLES,
            children: [
              { id: "proc-req-purchase", labelEn: "Purchase Requisition", labelBn: "ক্রয়ের চাহিদা", to: "/procurement/my-desk/new-requisition/purchase", roles: ALL_ROLES },
              { id: "proc-req-store-issue", labelEn: "Store Issue Requisition", labelBn: "ভাণ্ডার থেকে ইস্যুর চাহিদা", to: "/procurement/my-desk/new-requisition/store-issue", roles: ALL_ROLES },
              { id: "proc-req-asset-equipment", labelEn: "Asset / Equipment Requisition", labelBn: "সম্পদ / যন্ত্রপাতির চাহিদা", to: "/procurement/my-desk/new-requisition/asset-equipment", roles: ALL_ROLES },
              { id: "proc-req-vehicle", labelEn: "Vehicle Requisition", labelBn: "যানবাহনের চাহিদা", to: "/procurement/my-desk/new-requisition/vehicle", roles: ALL_ROLES },
              { id: "proc-req-maintenance-repair", labelEn: "Maintenance / Repair Request", labelBn: "রক্ষণাবেক্ষণ / মেরামতের আবেদন", to: "/procurement/my-desk/new-requisition/maintenance-repair", roles: ALL_ROLES },
              { id: "proc-req-custody-transfer-return", labelEn: "Custody Transfer / Return Request", labelBn: "হেফাজত হস্তান্তর / ফেরতের আবেদন", to: "/procurement/my-desk/new-requisition/custody-transfer-return", roles: ALL_ROLES },
              { id: "proc-req-framework-call-off", labelEn: "Framework Call-Off Request", labelBn: "ফ্রেমওয়ার্ক কল-অফের আবেদন", to: "/procurement/my-desk/new-requisition/framework-call-off", roles: ALL_ROLES },
            ],
          },
          { id: "proc-my-requisitions", labelEn: "My Requisitions", labelBn: "আমার চাহিদাসমূহ", to: "/procurement/my-desk/my-requisitions", icon: ListChecks, roles: ALL_ROLES },
          {
            id: "proc-my-custody-assets", labelEn: "My Custody & Assets", labelBn: "আমার হেফাজত ও সম্পদ", icon: Package, roles: ALL_ROLES,
            children: [
              { id: "proc-my-custody-assets-list", labelEn: "Assets in My Custody", labelBn: "আমার হেফাজতে থাকা সম্পদ", to: "/procurement/my-desk/my-custody/assets", roles: ALL_ROLES },
              { id: "proc-my-custody-store-items", labelEn: "Store Items Issued to Me", labelBn: "আমাকে ইস্যু করা ভাণ্ডারের পণ্য", to: "/procurement/my-desk/my-custody/store-items", roles: ALL_ROLES },
              { id: "proc-my-custody-handover-return", labelEn: "Custody Handover / Return", labelBn: "হেফাজত হস্তান্তর / ফেরত", to: "/procurement/my-desk/my-custody/handover-return", roles: ALL_ROLES },
              { id: "proc-my-custody-verification-due", labelEn: "Asset Verification Due", labelBn: "সম্পদ যাচাই বাকি", to: "/procurement/my-desk/my-custody/verification-due", roles: ALL_ROLES },
            ],
          },
          {
            id: "proc-my-committees", labelEn: "My Committees", labelBn: "আমার কমিটি", icon: Users, roles: [...TEC, ...PO, ...HOPE, ...CM, ...ASSET],
            children: [
              { id: "proc-committee-toc", labelEn: "TOC — Tender Opening", labelBn: "টিওসি — দরপত্র খোলা", to: "/procurement/my-desk/committees", roles: [...TEC, ...PO, ...HOPE] },
              { id: "proc-committee-tec", labelEn: "TEC — Evaluation", labelBn: "টিইসি — মূল্যায়ন", to: "/procurement/my-desk/committees/tec", roles: [...TEC, ...PO, ...HOPE] },
              { id: "proc-committee-pec", labelEn: "PEC — Consultant Evaluation", labelBn: "পিইসি — পরামর্শক মূল্যায়ন", to: "/procurement/my-desk/committees/pec", roles: [...TEC, ...PO, ...HOPE] },
              { id: "proc-committee-inspection-condemnation", labelEn: "Inspection / Condemnation Committee", labelBn: "পরিদর্শন / অকেজো ঘোষণা কমিটি", to: "/procurement/my-desk/committees/inspection-condemnation", roles: [...TEC, ...PO, ...HOPE, ...CM, ...ASSET] },
            ],
          },
          {
            id: "proc-notices-help", labelEn: "Notices & Help", labelBn: "নোটিশ ও সহায়তা", icon: Bell, roles: ALL_ROLES,
            children: [
              { id: "proc-my-notices-circulars", labelEn: "Notices & Circulars", labelBn: "নোটিশ ও সার্কুলার", to: "/procurement/my-desk/notices-help/notices", roles: ALL_ROLES },
              { id: "proc-procurement-helpdesk", labelEn: "Procurement Helpdesk", labelBn: "ক্রয় সহায়তা ডেস্ক", to: "/procurement/my-desk/notices-help/helpdesk", roles: ALL_ROLES },
            ],
          },
          {
            id: "proc-work-queue", labelEn: "Work Queue", labelBn: "কাজের তালিকা", icon: Inbox, roles: ALL_ROLES,
            children: [
              { id: "proc-inbox-my-inbox-follow-ups", labelEn: "Inbox & Follow-Ups", labelBn: "ইনবক্স ও ফলো-আপ", to: "/procurement/my-desk/inbox", roles: ALL_ROLES },
              { id: "proc-approvals-awaiting-my-approval", labelEn: "Awaiting My Approval", labelBn: "আমার অনুমোদনের অপেক্ষায়", to: "/procurement/my-desk/approvals", roles: [...HOPE, ...PO, ...FIN, ...CM] },
              { id: "proc-returned-to-me", labelEn: "Returned to Me", labelBn: "আমার কাছে ফেরত", to: "/procurement/my-desk/returned", roles: [...REQ, ...PO, ...CM, ...STORE, ...ASSET] },
              { id: "proc-assigned-packages-contracts", labelEn: "Assigned Packages & Contracts", labelBn: "আমাকে দেওয়া প্যাকেজ ও চুক্তি", to: "/procurement/my-desk/assigned", roles: [...PO, ...CM, ...TEC] },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "proc-procurement", titleEn: "Procurement", titleBn: "ক্রয়",
    items: [
      {
        id: "proc-planning", labelEn: "Planning & Requisition", labelBn: "পরিকল্পনা ও চাহিদা", icon: CalendarRange, roles: [...PO, ...HOPE, ...FIN, ...ADMIN, ...AUD, ...REQ, ...STORE],
        subitems: [
          { id: "proc-app-app-procurement-strategy-rul", labelEn: "APP & Procurement Strategy (Rule 24)", labelBn: "এপিপি ও ক্রয় কৌশল (বিধি ২৪)", to: "/procurement/planning/app", icon: CalendarRange, roles: [...PO, ...HOPE, ...FIN, ...ADMIN, ...AUD] },
          { id: "proc-requisitions-purchase-requisitions", labelEn: "Purchase Requisitions", labelBn: "ক্রয় চাহিদাপত্র", to: "/procurement/planning/requisitions", icon: FilePlus2, roles: [...REQ, ...PO, ...STORE, ...HOPE] },
          { id: "proc-consolidation-stock-check-consolidation", labelEn: "Stock Check & Consolidation", labelBn: "মজুত যাচাই ও একত্রীকরণ", to: "/procurement/planning/consolidation", icon: PackageSearch, roles: [...PO, ...STORE] },
          { id: "proc-estimate-specification-boq-cost-estim", labelEn: "Specification, BOQ & Cost Estimate", labelBn: "স্পেসিফিকেশন, বিওকিউ ও ব্যয় প্রাক্কলন", to: "/procurement/planning/estimate", icon: Calculator, roles: [...PO, ...REQ, ...HOPE, ...AUD] },
          { id: "proc-budget-check-budget-commitment-check", labelEn: "Budget & Commitment Check", labelBn: "বাজেট ও অঙ্গীকার যাচাই", to: "/procurement/planning/budget-check", icon: Wallet, roles: [...PO, ...FIN, ...HOPE] },
          { id: "proc-inclusion-inclusion-targets-reporting", labelEn: "Inclusion Targets & Reporting", labelBn: "অন্তর্ভুক্তি লক্ষ্য ও প্রতিবেদন", to: "/procurement/planning/inclusion", icon: HeartHandshake, roles: [...PO, ...HOPE, ...FIN, ...AUD] },
        ],
      },
      {
        id: "proc-tendering", labelEn: "Tendering, Evaluation & Award", labelBn: "দরপত্র, মূল্যায়ন ও কার্যাদেশ", icon: Gavel, roles: [...PO, ...HOPE, ...FIN, ...LEGAL, ...AUD, ...TEC],
        subitems: [
          { id: "proc-packages-package-pipeline-all-package", labelEn: "Package Pipeline (All Packages)", labelBn: "প্যাকেজ পাইপলাইন (সব প্যাকেজ)", to: "/procurement/tendering/packages", icon: FolderKanban, roles: [...PO, ...HOPE, ...FIN, ...LEGAL, ...AUD] },
          { id: "proc-egp-sync-e-gp-publication-clarificati", labelEn: "e-GP Publication & Clarifications", labelBn: "ই-জিপি প্রকাশ ও স্পষ্টীকরণ", to: "/procurement/tendering/egp-sync", icon: Globe2, roles: [...PO, ...HOPE, ...AUD] },
          { id: "proc-evaluation-opening-toc-evaluation-tec", labelEn: "Opening (TOC) & Evaluation (TEC)", labelBn: "খোলা (টিওসি) ও মূল্যায়ন (টিইসি)", to: "/procurement/tendering/evaluation", icon: Scale, roles: [...TEC, ...PO, ...HOPE, ...AUD] },
          { id: "proc-award-award-noa-beneficial-ownersh", labelEn: "Award, NOA & Beneficial Ownership", labelBn: "কার্যাদেশ, এনওএ ও প্রকৃত মালিকানা", to: "/procurement/tendering/award", icon: BadgeCheck, roles: [...PO, ...HOPE, ...FIN, ...LEGAL, ...AUD] },
          { id: "proc-tender-security-tender-security-register", labelEn: "Tender Security Register", labelBn: "দরপত্র জামানত নিবন্ধন", to: "/procurement/tendering/tender-security", icon: Vault, roles: [...PO, ...FIN, ...HOPE, ...AUD] },
          { id: "proc-consultant-consultant-selection-eoi-rfp", labelEn: "Consultant Selection (EOI / RFP / PEC)", labelBn: "পরামর্শক নির্বাচন (ইওআই / আরএফপি / পিইসি)", to: "/procurement/tendering/consultant", icon: BriefcaseBusiness, roles: [...PO, ...TEC, ...HOPE, ...AUD] },
          { id: "proc-complaints-bidder-complaints-review-pan", labelEn: "Bidder Complaints & Review Panel", labelBn: "দরদাতা অভিযোগ ও রিভিউ প্যানেল", to: "/procurement/tendering/complaints", icon: MessageSquareWarning, roles: [...LEGAL, ...HOPE, ...PO, ...AUD] },
        ],
      },
      {
        id: "proc-contracts", labelEn: "Contract Management", labelBn: "চুক্তি ব্যবস্থাপনা", icon: FileSignature, roles: [...CM, ...PO, ...FIN, ...HOPE, ...AUD, ...STORE, ...REQ, ...LEGAL, ...ASSET],
        subitems: [
          { id: "proc-active-active-contracts-milestones", labelEn: "Active Contracts & Milestones", labelBn: "সক্রিয় চুক্তি ও মাইলফলক", to: "/procurement/contracts/active", icon: FileCheck2, roles: [...CM, ...PO, ...FIN, ...HOPE, ...AUD] },
          { id: "proc-inspection-delivery-measurement-inspect", labelEn: "Delivery, Measurement & Inspection", labelBn: "সরবরাহ, পরিমাপ ও পরিদর্শন", to: "/procurement/contracts/inspection", icon: ClipboardCheck, roles: [...CM, ...STORE, ...REQ, ...PO] },
          { id: "proc-variations-variations-time-extensions", labelEn: "Variations & Time Extensions", labelBn: "ভ্যারিয়েশন ও সময় বৃদ্ধি", to: "/procurement/contracts/variations", icon: ArrowLeftRight, roles: [...CM, ...PO, ...HOPE, ...FIN, ...LEGAL] },
          { id: "proc-bills-vendor-bills-3-way-match-vds", labelEn: "Vendor Bills, 3-Way Match & VDS/AIT", labelBn: "ভেন্ডর বিল, থ্রি-ওয়ে ম্যাচ ও ভিডিএস/এআইটি", to: "/procurement/contracts/bills", icon: ReceiptText, roles: [...CM, ...FIN, ...HOPE, ...AUD] },
          { id: "proc-securities-securities-retention-ld-watc", labelEn: "Securities, Retention & LD Watch", labelBn: "জামানত, রিটেনশন ও এলডি নজরদারি", to: "/procurement/contracts/securities", icon: ShieldCheck, roles: [...FIN, ...CM, ...PO, ...LEGAL, ...AUD] },
          { id: "proc-framework-framework-call-off-orders", labelEn: "Framework & Call-Off Orders", labelBn: "ফ্রেমওয়ার্ক ও কল-অফ আদেশ", to: "/procurement/contracts/framework", icon: Repeat, roles: [...PO, ...CM, ...HOPE, ...FIN, ...AUD] },
          { id: "proc-warranty-warranty-insurance-claims", labelEn: "Warranty, Insurance & Claims", labelBn: "ওয়ারেন্টি, বীমা ও দাবি", to: "/procurement/contracts/warranty-insurance", icon: ShieldPlus, roles: [...CM, ...ASSET, ...FIN, ...LEGAL, ...AUD] },
          { id: "proc-closeout-contract-closeout-final-settlement", labelEn: "Contract Closeout & Final Settlement", labelBn: "চুক্তি সমাপনী ও চূড়ান্ত নিষ্পত্তি", to: "/procurement/contracts/closeout", icon: Flag, roles: [...CM, ...PO, ...FIN, ...HOPE, ...AUD] },
        ],
      },
    ],
  },
  {
    id: "proc-store-assets", titleEn: "Store & Assets", titleBn: "ভাণ্ডার ও সম্পদ",
    items: [
      {
        id: "proc-store", labelEn: "Store & Inventory", labelBn: "ভাণ্ডার ও মজুত", icon: Warehouse, roles: [...STORE, ...CM, ...FIN, ...AUD, ...PO, ...REQ, ...HOPE],
        subitems: [
          { id: "proc-grn-goods-received-notes-grn", labelEn: "Goods Received Notes (GRN)", labelBn: "পণ্য গ্রহণ নোট (জিআরএন)", to: "/procurement/store/grn", icon: PackageCheck, roles: [...STORE, ...CM, ...FIN, ...AUD] },
          { id: "proc-ledger-stock-ledger-valuation", labelEn: "Stock Ledger & Valuation", labelBn: "মজুত খতিয়ান ও মূল্যায়ন", to: "/procurement/store/ledger", icon: BookOpenCheck, roles: [...STORE, ...FIN, ...PO, ...AUD] },
          { id: "proc-movements-issue-return-transfer", labelEn: "Issue, Return & Transfer", labelBn: "ইস্যু, ফেরত ও হস্তান্তর", to: "/procurement/store/movements", icon: ArrowRightLeft, roles: [...STORE, ...REQ, ...AUD] },
          { id: "proc-alerts-reorder-expiry-dead-stock-wa", labelEn: "Reorder, Expiry & Dead Stock Watch", labelBn: "পুনঃঅর্ডার, মেয়াদ ও অচল মজুত নজরদারি", to: "/procurement/store/alerts", icon: AlertTriangle, roles: [...STORE, ...PO] },
          { id: "proc-physical-count-physical-stock-count", labelEn: "Physical Stock Count", labelBn: "ভৌত মজুত গণনা", to: "/procurement/store/physical-count", icon: ListChecks, roles: [...STORE, ...FIN, ...AUD, ...HOPE] },
        ],
      },
      {
        id: "proc-assets", labelEn: "Fixed Assets & Custody", labelBn: "স্থায়ী সম্পদ ও হেফাজত", icon: Package, roles: [...ASSET, ...FIN, ...ADMIN, ...AUD, ...CUST, ...REQ, ...HOPE, ...LEGAL],
        subitems: [
          { id: "proc-register-asset-register-qr-book-value", labelEn: "Asset Register (QR & Book Value)", labelBn: "সম্পদ নিবন্ধন (কিউআর ও বইমূল্য)", to: "/procurement/assets/register", icon: QrCode, roles: [...ASSET, ...FIN, ...ADMIN, ...AUD] },
          { id: "proc-custody-custody-allocation-handover", labelEn: "Custody, Allocation & Handover", labelBn: "হেফাজত, বরাদ্দ ও হস্তান্তর", to: "/procurement/assets/custody", icon: HandHelping, roles: [...ASSET, ...CUST, ...REQ, ...AUD] },
          { id: "proc-maintenance-maintenance-repair-log", labelEn: "Maintenance & Repair Log", labelBn: "রক্ষণাবেক্ষণ ও মেরামত লগ", to: "/procurement/assets/maintenance", icon: Wrench, roles: [...ASSET, ...CUST, ...FIN] },
          { id: "proc-verification-annual-physical-verification", labelEn: "Annual Physical Verification", labelBn: "বার্ষিক ভৌত যাচাই", to: "/procurement/assets/verification", icon: ClipboardCheck, roles: [...ASSET, ...FIN, ...AUD, ...HOPE] },
          { id: "proc-write-off-loss-damage-write-off", labelEn: "Loss, Damage & Write-Off", labelBn: "ক্ষতি, ক্ষয় ও অবলোপন", to: "/procurement/assets/write-off", icon: Trash2, roles: [...ASSET, ...LEGAL, ...HOPE, ...FIN, ...AUD] },
        ],
      },
      {
        id: "proc-fleet", labelEn: "Fleet, Fuel & Transport", labelBn: "যানবাহন, জ্বালানি ও পরিবহন", icon: Car, roles: [...TRANS, ...ASSET, ...ADMIN, ...AUD, ...CUST, ...FIN, ...HOPE, ...STORE],
        subitems: [
          { id: "proc-vehicles-vehicle-register-compliance", labelEn: "Vehicle Register & Compliance", labelBn: "যানবাহন নিবন্ধন ও কমপ্লায়েন্স", to: "/procurement/fleet/vehicles", icon: Car, roles: [...TRANS, ...ASSET, ...ADMIN, ...AUD] },
          { id: "proc-logbook-allocation-drivers-log-book", labelEn: "Allocation, Drivers & Log Book", labelBn: "বরাদ্দ, চালক ও লগ বই", to: "/procurement/fleet/logbook", icon: BookOpen, roles: [...TRANS, ...CUST, ...AUD] },
          { id: "proc-fuel-fuel-issue-monthly-ceiling", labelEn: "Fuel Issue & Monthly Ceiling", labelBn: "জ্বালানি ইস্যু ও মাসিক সীমা", to: "/procurement/fleet/fuel", icon: Fuel, roles: [...TRANS, ...FIN, ...HOPE, ...AUD] },
          { id: "proc-maintenance-vehicle-maintenance-old-part", labelEn: "Vehicle Maintenance & Old Parts", labelBn: "যানবাহন রক্ষণাবেক্ষণ ও পুরনো যন্ত্রাংশ", to: "/procurement/fleet/maintenance", icon: Cog, roles: [...TRANS, ...STORE, ...FIN] },
        ],
      },
      {
        id: "proc-disposal", labelEn: "Disposal & Auction", labelBn: "নিষ্পত্তি ও নিলাম", icon: Hammer, roles: [...ASSET, ...STORE, ...HOPE, ...FIN, ...PO, ...AUD],
        subitems: [
          { id: "proc-condemnation-condemnation-reserve-price", labelEn: "Condemnation & Reserve Price", labelBn: "অকেজো ঘোষণা ও সংরক্ষিত মূল্য", to: "/procurement/disposal/condemnation", icon: Ban, roles: [...ASSET, ...STORE, ...HOPE, ...FIN] },
          { id: "proc-auctions-auction-notice-bidding-award", labelEn: "Auction Notice, Bidding & Award", labelBn: "নিলাম বিজ্ঞপ্তি, দর ও কার্যাদেশ", to: "/procurement/disposal/auctions", icon: Hammer, roles: [...PO, ...ASSET, ...HOPE, ...AUD] },
          { id: "proc-proceeds-disposal-proceeds-treasury-d", labelEn: "Disposal Proceeds & Treasury Deposit", labelBn: "নিষ্পত্তি আয় ও কোষাগার জমা", to: "/procurement/disposal/proceeds", icon: Landmark, roles: [...FIN, ...ASSET, ...AUD] },
        ],
      },
    ],
  },
  {
    id: "proc-governance", titleEn: "Governance", titleBn: "শাসন ও নিয়ন্ত্রণ",
    items: [
      {
        id: "proc-vendors", labelEn: "Vendors & Debarment", labelBn: "ভেন্ডর ও নিষেধাজ্ঞা", icon: Building2, roles: [...PO, ...CM, ...FIN, ...LEGAL, ...AUD, ...TEC, ...HOPE],
        subitems: [
          { id: "proc-register-vendor-register-performance", labelEn: "Vendor Register & Performance", labelBn: "ভেন্ডর নিবন্ধন ও কর্মসম্পাদন", to: "/procurement/vendors/register", icon: Building2, roles: [...PO, ...CM, ...FIN, ...LEGAL, ...AUD] },
          { id: "proc-debarment-bppa-debarment-blacklist-che", labelEn: "BPPA Debarment & Blacklist Check", labelBn: "বিপিপিএ নিষেধাজ্ঞা ও কালোতালিকা যাচাই", to: "/procurement/vendors/debarment", icon: ShieldAlert, roles: [...PO, ...TEC, ...LEGAL, ...HOPE, ...AUD] },
        ],
      },
      {
        id: "proc-reports-settings", labelEn: "Reports & Settings", labelBn: "প্রতিবেদন ও সেটিংস", icon: FileBarChart, roles: [...PO, ...HOPE, ...ADMIN, ...AUD, ...FIN, ...CM, ...STORE, ...ASSET, ...TRANS, ...LEGAL],
        subitems: [
          { id: "proc-procurement-procurement-app-reports", labelEn: "Procurement & APP Reports", labelBn: "ক্রয় ও এপিপি প্রতিবেদন", to: "/procurement/reports/procurement", icon: FileBarChart, roles: [...PO, ...HOPE, ...ADMIN, ...AUD] },
          { id: "proc-contracts-contract-vds-ait-payment-rep", labelEn: "Contract, VDS/AIT & Payment Reports", labelBn: "চুক্তি, ভিডিএস/এআইটি ও পরিশোধ প্রতিবেদন", to: "/procurement/reports/contracts", icon: ReceiptText, roles: [...FIN, ...CM, ...HOPE, ...AUD] },
          { id: "proc-assets-store-asset-fleet-disposal-r", labelEn: "Store, Asset, Fleet & Disposal Reports", labelBn: "ভাণ্ডার, সম্পদ, যানবাহন ও নিষ্পত্তি প্রতিবেদন", to: "/procurement/reports/assets", icon: Warehouse, roles: [...STORE, ...ASSET, ...TRANS, ...AUD] },
          { id: "proc-ppr-setup-ppr-rules-thresholds-dofp-se", labelEn: "PPR Rules, Thresholds & DOFP Setup", labelBn: "পিপিআর বিধি, সীমা ও ডিওএফপি সেটআপ", to: "/procurement/settings/ppr-setup", icon: Scale, roles: [...ADMIN, ...PO, ...FIN] },
          { id: "proc-catalog-setup-item-asset-class-committee-s", labelEn: "Item, Asset Class & Committee Setup", labelBn: "পণ্য, সম্পদ শ্রেণি ও কমিটি সেটআপ", to: "/procurement/settings/catalog-setup", icon: Settings, roles: [...ADMIN, ...ASSET, ...STORE] },
          { id: "proc-audit-log-audit-trail-bid-access-log", labelEn: "Audit Trail & Bid-Access Log", labelBn: "অডিট ট্রেইল ও দর প্রবেশ লগ", to: "/procurement/settings/audit-log", icon: ScrollText, roles: [...ADMIN, ...AUD, ...LEGAL] },
        ],
      },
    ],
  },
];
