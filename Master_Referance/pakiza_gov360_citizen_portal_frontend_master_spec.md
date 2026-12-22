# Pakiza Gov360 ERP — Module 02: Citizen Services Portal (Frontend Master Specification)

**Product:** Pakiza Gov360 ERP (Universal Bangladesh Government Sector ERP)  
**Module:** `02 — Citizen Services Portal` (`src/modules/citizen-services/`)  
**Prepared for:** Tahmid Afsar Shapno (Google Antigravity IDE Execution Blueprint)  
**Date:** 22 December 2026  
**Scope:** **Frontend Only** — No Backend, No Database, No Live Server API. Runs on a clean `services/` layer backed by a `localStorage`-persisted stateful Mock Store (`pakiza_gov360_citizen_v1`) with an optional mock bridge to Module 01 (`e-office`) so every end-to-end journey works live in the browser.  
**UI Authority:** `ui-instruction.md` (HRIS `criptonhris` Standard — **Screenshot Final**) & Module 01 Shared Component System (`src/components/shared/`).  
**Regulatory Standard:** Cabinet Division Citizen Charter (*সেবা প্রদান প্রতিশ্রুতি*), myGov / a2i G2C-G2B-G2G Model, BNDA National e-Service Bus Patterns, ekPay / A-Challan Payment Flows, Porichoy e-KYC, and ICT Division *Digital Service and Web Designing Guideline for Inclusive Accessibility 2022* (WCAG 2.1 Level A/AA).

---

## 1. Executive Audit & Bangladesh Government Compliance Analysis

### 1.1 Audit of `02-citizen-services-portal.md` Against `ui-instruction.md` & Module 01

| Area | Status in `02-citizen-services-portal.md` | Audit Finding & Locked Resolution |
| :--- | :--- | :--- |
| **UI Spec Conflict (CRITICAL)** | Line 6 stated: `Sidebar ২৬০px; Field Radius Rounded-Lg`. | **Conflict Resolved → `ui-instruction.md` Wins.** Across ALL 10 ERP modules, Officer Sidebar MUST remain **`w-64` (`224px` at 14px root)**, Form Fields MUST remain **`h-10 rounded-xl` (`14.5px`)**, and Filter Fields remain **`h-8.5 rounded-lg` (`10.5px`)** / Advanced Filter **`h-9.5 rounded-xl`**. Module 02 will never drift visually from Module 01. |
| **Dual-Face Architecture** | Citizen Portal (public/citizen top nav + mobile bottom bar) + Officer Back-Office (HRIS Sidebar + Topbar). | **Approved & Formalized.** Uses two distinct layout shells (`CitizenPortalShell` vs `AppShell`) sharing the exact same OKLCH color tokens, typography, and `src/components/shared/` primitives. |
| **Universal Configurable Services** | Configurable Service Catalogue + Form Builder + 4 sample services (Trade Licence, Water Connection, Certificate, NOC). | **Approved & Expanded.** Added `DynamicFormRenderer` so Admin's Form Builder changes immediately reflect in the Citizen Application Wizard. |
| **58 Officer Sidebar Entries** | Comprehensive 9-group Officer Sidebar + 9 Citizen Nav items. | **Aligned 100% with Smart Reuse.** Maps all 58 Officer routes to ~22 parameterized page components (zero duplicated tables/queues) while giving every sub-menu its own route, breadcrumb, badge, and role guard. |
| **Open Questions (Sec 11)** | 11 open policy decisions (NID vs OTP, ekPay vs A-Challan, default language, CA vs Soft Signature, etc.). | **Locked for Frontend Demo** (Section 1.3 below) with Admin Settings toggles so any Ministry can configure its own policy without code changes. |

### 1.2 Missing Bangladesh Government Features Identified & Added

1. **Cabinet Division 7-Column Citizen Charter Table (*সেবা প্রদান প্রতিশ্রুতি*):** Exact official statutory format — (1) SL, (2) সেবার নাম, (3) সেবা প্রদান পদ্ধতি, (4) প্রয়োজনীয় কাগজপত্র ও প্রাপ্তিস্থান, (5) সেবার মূল্য ও পরিশোধ পদ্ধতি, (6) সেবা প্রদানের সময়সীমা (কার্যদিবস), (7) দায়িত্বপ্রাপ্ত কর্মকর্তা (নাম, পদবি, ফোন, ইমেইল) + Grievance Focal Point footer, printable and exportable.
2. **Inclusive Accessibility Toolbar (ICT Division 2022 / myGov Standard):** Floating/topbar accessibility panel on the Citizen Portal providing `A- / A / A+` font scaling, Monochrome / High Contrast mode, Highlight Links, Keyboard Shortcuts guide (`Alt+S` Services, `Alt+T` Track, `Alt+D` Dashboard, `Alt+P` Profile), and the **`333` National Helpline** banner.
3. **Public QR Certificate Verification Page (`/portal/verify`):** Zero-login verification screen where any citizen, bank, or employer enters a Certificate Number or clicks "Simulate QR Scan" to verify authenticity, validity period, and Revoked/Corrected watermark status.
4. **Two-Stage Payment & Demand Note Flow (*দাবিনামা*):** Supports services like Water Connection & Trade Licence where Stage 1 = Application Fee (at submit) and Stage 2 = Officer-issued Demand Note (after inspection) before Certificate issuance.
5. **Service Discovery by Recipient Type (`G2C / G2B / G2G`) & Life Event:** Mirrors myGov & LifeSG — citizens can browse by Category, Recipient (*নাগরিক / ব্যবসায়ী / সরকারি কর্মকর্তা*), or Life Event (*ব্যবসা শুরু / বাড়ি নির্মাণ / পারিবারিক সনদ*).
6. **Consistent PII / NID Masking (`MaskedValue`):** Full NID (`******4821`), DOB, and personal phone are masked by default in Officer tables, exports, and public verification; authorized roles get a `Reveal` toggle that logs an immutable Audit entry.
7. **Live e-Office Cross-Module Bridge (Frontend Mock):** Submitting a Citizen Application automatically creates a linked **Citizen Dak (`DAK-2026-xxxxx`)** in the shared mock bridge so officers see the linked Dak/Nothi badge and status sync.
8. **Dual Calendar Dates (`বঙ্গাব্দ + খ্রিস্টাব্দ`):** Reuses `src/lib/formatters/banglaDate.ts` from Module 01 on all issued Certificates, Demand Notes, and Payment Receipts.
9. **Interactive Citizen ↔ Officer Mode & Role Switcher:** Top-level demo switcher letting evaluators jump seamlessly between *Public Visitor*, *Logged-in Citizen*, *Representative*, and all *6 Officer Roles* (`UDC/Counter`, `Service Officer`, `Inspector`, `Approving Authority`, `Office Admin`, `Auditor`).
10. **SLA Pause-on-Query Engine:** Automatically pauses the working-days SLA countdown when status is `QUERY_SENT` and resumes when the citizen submits a reply, displaying `Paused (Citizen Reply)` vs `Running` vs `Overdue`.

### 1.3 Locked Defaults for Frontend Demo (Resolving `02-citizen-services-portal.md` Sec 11)

| Policy Question | Locked Frontend Default (Configurable in Settings) |
| :--- | :--- |
| **Default Language** | **Citizen Portal:** Bangla (`bn`) default with 1-click `EN` toggle. **Officer Back-Office:** English (`en`) default with 1-click `বাং` toggle (matches `ui-instruction.md`). |
| **Citizen Identity Auth** | Mobile + Mock OTP (`123456`) mandatory; Porichoy NID e-KYC verification simulated as instant autofill button (`Verify NID`) that populates Once-Only Profile fields. |
| **Payment Gateways** | Mock interactive checkout supporting **ekPay** (bKash/Nagad/Card), **A-Challan** (Challan No entry), and **Counter Cash** (UDC Operator). |
| **Officer Name on Citizen Tracking** | Hidden by default (shows Step Name + Section only); toggleable in Admin Settings. |
| **Demo Services Pre-Loaded** | All **4** rich services pre-seeded: (1) Trade Licence, (2) New Water Connection, (3) Citizenship / Character / Family Certificate, (4) No Objection Certificate (NOC). |

---

## 2. Frontend-Only Architecture & Folder Structure

Strictly adheres to `FOLDER-STRUCTURE.md` and Module 01's unidirectional dependency rule (`routes → modules → components/shared → components/ui`; zero cross-module imports).

```text
frontend/src/
├── routes/
│   ├── _public/
│   │   └── portal/                      # ★ Citizen-Facing Routes (CitizenPortalShell)
│   │       ├── route.tsx                # CitizenPortalShell (Top Nav + Mobile Bottom Bar + A11y)
│   │       ├── index.tsx                # Home (Search Hero, Popular Services, Notices, 333)
│   │       ├── services/
│   │       │   ├── index.tsx            # All Services (Category, G2C/G2B, Life Event)
│   │       │   └── $serviceId.tsx       # Service Detail + Citizen Charter + Eligibility Check
│   │       ├── apply/$serviceId.tsx     # Multi-step Application Wizard + Document Vault + Payment
│   │       ├── track.tsx                # Public Application Tracking (No Login Required)
│   │       ├── verify.tsx               # Public QR Certificate & Receipt Verification
│   │       ├── my-applications/         # index.tsx, $appId.tsx (Detail, Query Reply, Appeal, Feedback)
│   │       ├── my-certificates.tsx      # Digital Document Wallet (Certificates + QR Download)
│   │       ├── payments.tsx             # Pending Demand Notes & Paid Receipts
│   │       ├── help.tsx                 # FAQ, Citizen Charter Directory, Grievance Redirect
│   │       ├── login.tsx                # Citizen OTP Login / Registration
│   │       └── profile.tsx              # Once-Only Profile, Document Vault, Representative Auth
│   │
│   └── _authenticated/
│       └── citizen-services/            # ★ Officer Back-Office Routes (HRIS AppShell — 58 Entries)
│           ├── dashboard.tsx
│           ├── search.tsx
│           ├── my-desk/                 # inbox, awaiting-action, inspections, query-returned, counter-drafts, completed, parked
│           ├── applications/            # all, unassigned, verification, query-sent, inspection-pending, awaiting-approval, approved, rejected, issued, closed, $appId
│           ├── counter/                 # new, drafts, payment, acknowledgement, citizen-search
│           ├── catalogue/               # services, categories, charter, form-builder, checklists, fee-schedule
│           ├── certificates/            # issue, issued, verify, revoked, templates
│           ├── payments/                # register, pending, refunds, reconciliation
│           ├── communication/           # notifications, sms-email-log, notices, help-faq
│           ├── reports/                 # pendency-sla, disposal, service-wise, officer-performance, payments, feedback, charter-compliance
│           └── settings/                # service-area, users-roles, workflow, sla-escalation, numbering, notification-templates, integrations, audit-log
│
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx                 # Reused from Module 01 (Officer Back-Office)
│   │   └── citizen/                     # ★ NEW: Citizen Portal Shell
│   │       ├── CitizenPortalShell.tsx   # Sticky Top Nav, Mobile Bottom Bar, Footer (333 Helpline)
│   │       ├── CitizenTopNav.tsx        # Logo, 7 Nav Links, Language Toggle, A11y Button, Profile/Login
│   │       ├── CitizenMobileNav.tsx     # Bottom 5-icon bar (< 768px)
│   │       └── AccessibilityWidget.tsx  # A-/A/A+, Contrast, Highlight Links, Shortcuts Modal
│   └── shared/                          # ★ Reused from Module 01 + 6 New Shared Components
│       ├── (existing from Module 01)    # PageHeader, AdvancedFilterCard, DataTable, FormSectionCard, FormField Suite, KpiStatCard, ChartCard, StatusPill, ConfirmDialog, DetailSheet, MovementTimeline, PrintPreviewModal
│       ├── stepper/                     # StepperWizard.tsx (Multi-step progress + Draft Save)
│       ├── checklist-upload/            # DocumentChecklistUploader.tsx (Vault picker + preview + verify)
│       ├── qr-code/                     # QrCodeDisplay.tsx (Pure SVG QR generator)
│       ├── sla/                         # SlaCountdownBadge.tsx (Working days left / Paused / Overdue)
│       ├── security/                    # MaskedValue.tsx (PII masking + Role-gated Reveal)
│       └── dynamic-form/                # DynamicFormRenderer.tsx (Renders Form Builder JSON via FormField)
│
└── modules/citizen-services/            # ★ Module 02: Self-contained
    ├── menu.ts                          # Complete 58-entry 2-level Officer Sidebar + 9-item Citizen Nav
    ├── index.ts                         # Public exports only
    ├── constants/                       # cspConstants.ts (AppStatuses, PaymentMethods, ServiceCategories, LifeEvents, BangladeshGeoData)
    ├── types/                           # service.types.ts, application.types.ts, citizen.types.ts, certificate.types.ts, payment.types.ts, charter.types.ts
    ├── schemas/                         # All 22 Zod validation schemas (citizen.schema.ts, application.schema.ts, officer.schema.ts, admin.schema.ts)
    ├── data/                            # Realistic BD mock data: mockServices.ts (4 full services + Charter), mockApplications.ts (20 apps across all statuses), mockCitizens.ts, mockCertificates.ts, mockPayments.ts, mockNotices.ts
    ├── services/                        # mockCspDb.ts (localStorage + e-Office Dak bridge), serviceCatalogueService.ts, applicationService.ts, certificateService.ts, paymentService.ts, reportService.ts, adminService.ts
    ├── hooks/                           # useCspQueries.ts, useOfficerDeskCounts.ts, useCitizenSession.ts, useCspPermissions.ts
    ├── utils/                           # feeCalculator.ts, trackingNoGenerator.ts, slaWorkingDays.ts, maskPii.ts
    ├── components/                      # Module-specific components ONLY
    │   ├── citizen/                     # ServiceCard.tsx, EligibilityModal.tsx, ApplicationStepProgress.tsx, QueryReplyModal.tsx, FeedbackModal.tsx, AppealModal.tsx, MockPaymentCheckoutModal.tsx
    │   ├── officer/                     # ApplicationViewModal.tsx (5 tabs), VerificationPanel.tsx, InspectionFormModal.tsx, ApprovalDecisionModal.tsx, DemandNoteModal.tsx, CertificateIssueModal.tsx, CertificatePrintView.tsx, PaymentReceiptView.tsx
    │   └── admin/                       # VisualFormBuilder.tsx, CharterSevenColTable.tsx
    └── pages/
        ├── citizen/                     # CitizenHomePage, AllServicesPage, ServiceDetailPage, ApplyWizardPage, TrackApplicationPage, PublicVerifyPage, MyApplicationsPage, CitizenAppDetailPage, MyCertificatesPage, CitizenPaymentsPage, HelpFaqPage, CitizenLoginPage, CitizenProfilePage
        └── officer/                     # OfficerDashboardPage, GlobalSearchPage, OfficerDeskPage (7 queues), ApplicationsListPage (10 queues), CounterIntakePage, CounterSubPages, ServiceCataloguePages, CertificatePages, PaymentPages, CommunicationPages, CspReportPage (7 reports), CspSettingsPages (8 pages)
```

---

## 3. Reusable Component System (Zero Duplication Guarantee)

Every table, button, search bar, filter card, modal, and form field across **both** Module 01 (e-Office) and Module 02 (Citizen Services Portal) uses the exact same `src/components/shared/` components locked to `ui-instruction.md` (14px root, Inter + Hind Siliguri/Noto Sans Bengali, OKLCH tokens, Screenshot Final).

### 3.1 Reused Unchanged from Module 01 (`src/components/shared/`)
- **`AppShell` + `AppSidebar` (`224px`) + `AppTopbar` (`49px`)**: Powers all 58 Officer Back-Office screens.
- **`PageHeader`**: Breadcrumb outside card + Stat Pills + Secondary Pill + Solid Primary Uppercase CTA.
- **`AdvancedFilterCard`**: Collapsible 4-column grid, `3px` gradient top strip, `h-9.5 rounded-xl` filter inputs.
- **`DataTable`**: Toolbar (Excel/Print/PDF + Search + Columns toggle + Bulk Actions), `10px` uppercase sortable headers, sticky Checkbox/Action/ID columns, alternating rows, **2 light-blue icon buttons (`View`, `Edit/Action`)** + optional `MoreVertical` overflow menu, Pagination, Skeleton, EmptyState.
- **`FormSectionCard` + `FormField` Suite + `FormActionBar`**: `h-10 rounded-xl bg-muted/20 text-xs font-bold` inputs, `10px` bold uppercase labels with `*`, inline field-level red validation errors below every invalid field (never toast-only!).
- **`KpiStatCard` + `ChartCard` (Recharts)**: Same `--chart-1..5` palette, gradient Area charts, Donut, Bar, RadialBar, and `CustomChartTooltip`.
- **`StatusPill`, `ConfirmDialog` (`448px`), `DetailSheet` (`336px`), `MovementTimeline`, `PrintPreviewModal`**.

### 3.2 Six New Shared Components Added for Module 02 (Reusable in Modules 03, 05, 09)

| Component | Path | Visual & Functional Contract |
| :--- | :--- | :--- |
| **`CitizenPortalShell`** | `layout/citizen/CitizenPortalShell.tsx` | Clean public layout using the exact same `--background`, `--card`, `--primary` tokens. Sticky `h-14` top navigation bar (`max-w-7xl mx-auto`), mobile bottom bar (`< 768px`), `AccessibilityWidget`, and official footer with `333` National Helpline & Citizen Charter link. |
| **`StepperWizard`** | `shared/stepper/StepperWizard.tsx` | Horizontal numbered step indicator (`bg-primary` completed/active, `bg-muted` upcoming) with clickable completed steps, `Save Draft` button, `Previous`, and `Next / Submit` actions. |
| **`DocumentChecklistUploader`** | `shared/checklist-upload/DocumentChecklistUploader.tsx` | Renders mandatory/optional document checklist rows. Each row shows Document Name, Allowed Format & Max Size (e.g., `PDF/JPG ≤ 2MB`), `Pick from Vault` button, `Upload / Camera` button, thumbnail preview, and (in Officer mode) `Verified / Deficient / Wrong` radio selector + remark. |
| **`QrCodeDisplay`** | `shared/qr-code/QrCodeDisplay.tsx` | Lightweight deterministic SVG QR code component accepting `value: string` (verification URL) and `size: number`. Used on Certificates, Payment Receipts, and Counter Ack Slips. |
| **`SlaCountdownBadge`** | `shared/sla/SlaCountdownBadge.tsx` | Displays working-days remaining (`3d left` info, `1d left` warning, `Overdue 4d` destructive, `Paused — Query` muted). Calculates excluding Friday/Saturday Bangladesh govt weekend! |
| **`MaskedValue` & `DynamicFormRenderer`** | `shared/security/MaskedValue.tsx`, `shared/dynamic-form/DynamicFormRenderer.tsx` | `MaskedValue` masks NID/Phone (`******4821`) with optional role-gated eye icon that logs reveal events. `DynamicFormRenderer` takes Admin's `FieldDefinition[]` JSON and renders standard `FormField` components with automatic Zod validation. |

---

## 4. Complete Navigation, Route Map & Role Visibility Matrix

### 4.1 Citizen-Facing Navigation (`CitizenPortalShell` — 9 Items)

| # | Nav Item (EN / বাংলা) | Route Path | Auth Required | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Home** (*প্রথম পাতা*) | `/portal` | Public | Hero search, popular services, recipient/life-event tabs, notices, 333 helpline |
| 2 | **All Services** (*সব সেবা*) | `/portal/services` | Public | Filterable service directory + Service Detail (`$serviceId`) with Citizen Charter |
| 3 | **Apply** (*আবেদন করুন*) | `/portal/apply/$serviceId` | Citizen Login | Multi-step wizard (Once-Only autofill → Service fields → Documents → Fee/Pay → Submit) |
| 4 | **Track Application** (*আবেদনের অবস্থা*) | `/portal/track` | Public | Track by Tracking No + Mobile No + Captcha (zero login needed) |
| 5 | **Verify Certificate** (*সনদ যাচাই*) | `/portal/verify` | Public | Verify QR / Certificate No or Payment Receipt No |
| 6 | **My Applications** (*আমার আবেদন*) | `/portal/my-applications` | Citizen Login | All submitted, draft, query-pending, approved, rejected applications |
| 7 | **My Certificates** (*আমার সনদ*) | `/portal/my-certificates` | Citizen Login | Digital Document Wallet — download PDF, share QR verification link |
| 8 | **Payments** (*পরিশোধ*) | `/portal/payments` | Citizen Login | Pending Demand Notes (`Pay Now`) + Paid Payment Receipts |
| 9 | **Help & Profile** (*সাহায্য ও প্রোফাইল*) | `/portal/help`, `/portal/profile` | Public / Login | FAQ, 7-col Citizen Charter, Grievance link; Profile, Document Vault, Representative setup |

### 4.2 Officer Back-Office Sidebar (`AppSidebar` — 58 Entries, Max 2 Levels)

**Officer Role Codes:** `ADMIN` = Office Admin | `UDC` = Front Desk / UDC Operator | `SO` = Service Officer / DA | `INSP` = Verifier / Inspector | `AUTH` = Approving Authority | `AUD` = Viewer / Auditor

| Section | # | Main Menu / Sub Menu | Route Path (`/citizen-services/...`) | Badge Key | Roles Visible |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TOP** | — | **Dashboard** (*ড্যাশবোর্ড*) | `/citizen-services/dashboard` | — | All |
| **TOP** | — | **Global Search** (*অনুসন্ধান*) | `/citizen-services/search` | — | All |
| **MY WORK** | **1** | **My Desk** (*আমার ডেস্ক*) | | | All except `AUD` |
| | 1.1–1.7 | Inbox, Awaiting My Action, Inspection Assigned, Query / Returned, Counter Drafts, Completed By Me, Parked & Follow-Up | `/citizen-services/my-desk/{inbox,awaiting-action,inspections,query-returned,counter-drafts,completed,parked}` | `deskInbox`, `deskAction`, `deskInsp`, `deskQuery`, `deskCounter`, `deskParked` | Role-scoped (`UDC`, `SO`, `INSP`, `AUTH`) |
| **APPLICATIONS** | **2** | **Applications** (*আবেদনসমূহ*) | | | All |
| | 2.1–2.10 | All Applications, New / Unassigned, Under Verification, Query Sent To Citizen, Inspection Pending, Awaiting Approval, Approved, Rejected, Certificate Issued, Closed | `/citizen-services/applications/{all,unassigned,verification,query-sent,inspection-pending,awaiting-approval,approved,rejected,issued,closed}` | `appUnassigned`, `appVerify`, `appQuery`, `appInsp`, `appApproval`, `appApproved` | All (actions role-gated) |
| | **3** | **Assisted Counter** (*সহায়তা কাউন্টার*) | | | `UDC, SO, ADMIN` |
| | 3.1–3.5 | New Counter Application, Counter Drafts, Payment At Counter, Print Acknowledgement, Citizen Search | `/citizen-services/counter/{new,drafts,payment,acknowledgement,citizen-search}` | `counterDrafts` | `UDC, SO, ADMIN` |
| **SERVICES** | **4** | **Service Catalogue** (*সেবার তালিকা*) | | | `ADMIN, SO, AUTH, AUD` |
| | 4.1–4.6 | All Services, Service Categories, Citizen Charter, Service Forms (Form Builder), Document Checklists, Fee Schedule | `/citizen-services/catalogue/{services,categories,charter,form-builder,checklists,fee-schedule}` | — | Edit: `ADMIN`; View: `SO, AUTH, AUD` |
| | **5** | **Certificates** (*সনদ ও সার্টিফিকেট*) | | | All |
| | 5.1–5.5 | Issue Certificate, Issued Certificates, Verify Certificate, Revoked / Corrected, Certificate Templates | `/citizen-services/certificates/{issue,issued,verify,revoked,templates}` | `certToIssue` | Issue: `SO, AUTH`; Templates: `ADMIN` |
| **PAYMENTS & COMM** | **6** | **Payments** (*পরিশোধ*) | | | `UDC, SO, AUTH, ADMIN, AUD` |
| | 6.1–6.4 | Payment Register, Pending Payment, Refunds, Reconciliation | `/citizen-services/payments/{register,pending,refunds,reconciliation}` | `payPending`, `payRefunds` | View: All above; Refund approve: `AUTH, ADMIN` |
| | **7** | **Communication** (*যোগাযোগ*) | | | `SO, ADMIN, AUD` |
| | 7.1–7.4 | Notifications, SMS / Email Log, Notices, Help & FAQ | `/citizen-services/communication/{notifications,sms-email-log,notices,help-faq}` | — | Manage: `ADMIN`; View: `SO, AUD` |
| **OVERSIGHT** | **8** | **Reports & Monitoring** (*প্রতিবেদন ও তদারকি*) | | | `SO, AUTH, ADMIN, AUD` |
| | 8.1–8.7 | Pendency & SLA, Disposal, Service-Wise Report, Officer & Section Performance, Payment Report, Feedback Report, Charter Compliance | `/citizen-services/reports/{pendency-sla,disposal,service-wise,officer-performance,payments,feedback,charter-compliance}` | — | `SO, AUTH, ADMIN, AUD` |
| **ADMINISTRATION** | **9** | **Settings & Admin** (*সেটিংস*) | | | `ADMIN` (Audit Log: `ADMIN, AUTH, AUD`) |
| | 9.1–9.8 | Office & Service Area, Users & Roles, Workflow & Approval Chain, SLA & Escalation, Numbering Setup, Notification Templates, Integration (ekPay/A-Challan/NID/D-Nothi/SMS), Audit Log | `/citizen-services/settings/{service-area,users-roles,workflow,sla-escalation,numbering,notification-templates,integrations,audit-log}` | — | `ADMIN` |

---

## 5. Page-by-Page Screen Specification

### 5.1 Citizen Portal Screens (`/portal/...`)
1. **Home (`/portal`):** Clean hero with large rounded search bar (*"সেবার নাম লিখুন — যেমন: ট্রেড লাইসেন্স, পানির সংযোগ..."*), quick action cards (`Apply`, `Track Application`, `Verify Certificate`, `Citizen Charter`), Recipient tabs (`Citizen / Business / Govt Employee`), Popular Services Grid (4 pre-seeded services showing Fee, SLA days, and `Apply Now`), Latest Notices strip, and `333` Helpline banner.
2. **All Services (`/portal/services`) & Service Detail (`/portal/services/$serviceId`):** Filterable grid of `ServiceCard`s. Service Detail displays the **Citizen Charter Summary Card** (Delivery Method, Required Documents & Where to Get, Fee Breakdown, SLA Working Days, Responsible Officer, Grievance Contact), an interactive **`Check Eligibility`** modal (2–3 quick questions), and Primary CTA **`Start Application`**.
3. **Application Wizard (`/portal/apply/$serviceId`):** Uses `StepperWizard` (5 steps):
   - *Step 1: Applicant & Area* (Auto-filled from Once-Only Citizen Profile + Representative toggle + Zone/Ward/Upazila selector with routing notice).
   - *Step 2: Service Details* (Rendered dynamically by `DynamicFormRenderer` — e.g., Trade Licence / Water Connection / Certificate / NOC fields).
   - *Step 3: Documents* (`DocumentChecklistUploader` with Vault Picker, file type/size validation, live thumbnail preview).
   - *Step 4: Fee & Payment* (Auto-calculated breakdown: Base Fee + VAT + Signboard/Other Tax = Total; Pay Now via `MockPaymentCheckoutModal` if `paymentTiming === 'AT_APPLICATION'`, or shows *"Payable after Verification/Inspection"* notice).
   - *Step 5: Review & Submit* (Read-only summary, Declaration checkbox, Submit → generates `TRK-2026-XXXXX`, creates linked e-Office Citizen Dak, shows printable Acknowledgement Slip).
4. **Public Tracking (`/portal/track`) & Public Verification (`/portal/verify`):** Zero-login lookup forms with accessible Captcha check. Tracking displays a clean visual **Status Stepper**, expected completion date (SLA), and simple citizen-friendly status text (never exposing internal officer notes). Verification displays Certificate Authenticity Card (`VALID` green / `REVOKED` red / `EXPIRED` amber) with masked holder name, issue/expiry date (Dual Calendar), and issuing authority.
5. **My Applications (`/portal/my-applications` & `$appId`):** Status filter pills + Application cards/table. Detail view shows progress stepper, **Respond to Query** button (when `QUERY_SENT`, opens inline `QueryReplyModal` keeping the same Tracking No), **Pay Demand Note** button (when Stage 2 fee is due), **Download Certificate**, **Rate & Give Feedback** (with 1-click Escalate to Grievance), and **Appeal / Reapply** (when `REJECTED`).
6. **My Certificates (`/portal/my-certificates`) & Payments (`/portal/payments`):** Certificate wallet cards with `Download PDF (Print Preview)` and `Copy Verify Link`. Payments page lists Pending Demand Notes (`Pay Now`) and Paid Receipts (`View / Print Receipt`).
7. **Profile & Document Vault (`/portal/profile`):** Editable Citizen Profile (with mock `Verify NID via Porichoy` autofill), **Document Vault** (upload NID, Photo, TIN, Birth Cert once, reuse across all applications), and Representative Authorizations list.

### 5.2 Officer Back-Office Screens (`/citizen-services/...`)
1. **Officer Dashboard (`/citizen-services/dashboard`):** Top `FilterBar` (Date Range, Service, Zone/Ward, Scope).
   - **6 KPI Stat Cards (`KpiGrid`):** Today's Applications (`primary`), Total Pending (`warning`), SLA Overdue (`destructive`), Disposed Today (`success`), Today's Fee Collected (`info`), Avg. Citizen Rating (`violet`, e.g., `4.6 / 5`).
   - **Charts:** Left (2 cols) = Applications Received vs. Disposed (`AreaTrendChart`, 30d/90d/1y); Right (1 col) = Applications by Stage (`DonutBreakdownChart`); Row 3 = Service-Wise Volume (`BarComparisonChart`) + Oldest SLA-Breached Queue table.
2. **My Desk (7 Sub-Pages) & Applications (10 Sub-Pages):** Powered by reusable `OfficerDeskPage` / `ApplicationsListPage` using `PageHeader` + `AdvancedFilterCard` (Service, Zone/Ward, Channel: Online/Counter/Rep, Payment Status, SLA Status, Date Range) + `DataTable`.
   - **Columns:** Checkbox | Action (`View`, `Process/Forward` + overflow) | Tracking No (`TRK-...` primary link) | Service Name | Applicant (Avatar + Name + Masked NID) | Service Area (Zone/Ward) | Payment Pill | SLA Countdown Badge | Current Stage Pill.
   - **Bulk Actions:** Bulk Assign to Officer, Bulk Export (PII masked).
3. **★ Officer Application Detail / View Modal (`/citizen-services/applications/$appId` or wide `DetailSheet`):**
   - Header: Tracking No, Service Name, Linked e-Office Dak badge (`DAK-2026-...`), SLA Countdown, Primary Action Buttons (role-gated: `Verify`, `Send Query`, `Assign Inspection`, `Issue Demand Note`, `Approve / Reject`, `Issue Certificate`).
   - **5 Internal Tabs (Allowed per Rule):**
     1. **Application Info:** Applicant profile (with `MaskedValue` NID), Service Area, all submitted Form fields, Previous Applications link.
     2. **Documents:** Side-by-side Document Previewer + Officer Checklist Verification (`OK` / `Wrong` / `Missing` per document).
     3. **Payments:** Fee breakdown, Stage 1 & Stage 2 Demand Note history, Transaction/Challan IDs, Receipt preview.
     4. **History & e-Office:** Full `MovementTimeline` with stay duration per desk + linked e-Office Dak/Nothi status.
     5. **Queries & Inspection:** Complete Query/Citizen Reply thread + Field Inspection report & site photos.
4. **Assisted Counter (5 Sub-Pages):** `New Counter Application` (Operator looks up citizen by mobile → fills wizard on behalf of citizen → records counter cash fee → prints Tracking Acknowledgement Slip with QR); `Counter Drafts`; `Payment At Counter`; `Print Acknowledgement`; `Citizen Search`.
5. **Service Catalogue (6 Sub-Pages):** `All Services` (`DataTable` + Create/Edit Service Form), `Service Categories`, **`Citizen Charter`** (renders the official 7-column Cabinet Division table with Print/PDF/Excel), **`Service Forms`** (`VisualFormBuilder` — add/edit/reorder custom fields + live citizen preview), `Document Checklists`, `Fee Schedule`.
6. **Certificates (5 Sub-Pages):** `Issue Certificate` queue (opens `CertificateIssueModal` with live A4 preview, Dual Date, QR Code, Signatory, mandatory verification checkbox), `Issued Certificates` register, `Verify Certificate`, `Revoked / Corrected` (with reason & replacement version link), `Certificate Templates`.
7. **Payments (4 Sub-Pages) & Communication (4 Sub-Pages):** `Payment Register`, `Pending Payment` (includes `Issue Demand Note`), `Refunds` (approval queue with A-Challan policy notice), `Reconciliation` (mock bank/ekPay match table); `Notifications`, `SMS / Email Log`, `Notices` (publish to Citizen Portal Home), `Help & FAQ` manager.
8. **Reports & Monitoring (7 Sub-Pages):** Shared `CspReportPage` (4 KPIs + 2 Recharts + exportable PII-masked `DataTable`) covering Pendency & SLA, Disposal, Service-Wise, Officer Performance, Payment, Feedback, and **Charter Compliance (% met within promised working days)**.
9. **Settings & Admin (8 Sub-Pages):** Service Area Hierarchy (Division → District → Upazila/Zone → Ward), Users & Roles Matrix, Workflow & Approval Chain, SLA & Escalation Rules (50% warn, 100% red escalate, >150% head of office), Numbering Setup (Tracking & Certificate formats), Notification Templates (Bangla/English with `{{tracking_no}}` variables & SMS char counter), Integrations Mock Console (ekPay, A-Challan, Porichoy NID, D-Nothi, SMS Gateway), and Immutable Audit Log.

---

## 6. Complete Form & Field Specification (All 22 Forms)

Every form uses `FormSectionCard`, `FormField` (`h-10 rounded-xl bg-muted/20 text-xs font-bold`), Zod validation with **field-level inline error messages**, and `FormActionBar`. Required fields are marked `*`.

| # | Form Name | Exact Fields, Types & Validation Rules |
| :--- | :--- | :--- |
| **1** | **Citizen Registration** | `mobile*` (11 digits, starts `01`), `otpCode*` (6 digits, mock `123456`), `fullNameBn*` (min 3), `fullNameEn*` (Latin + space), `nidNumber` (10 or 17 digits), `birthRegNo` (17 digits, required if no NID), `dob*` (past date), `email` (valid email), `password*` (min 8 alphanumeric), `confirmPassword*` (matches), `preferredLang*` (`bn`/`en`, default `bn`), `termsAccepted*` (checkbox). |
| **2** | **Citizen Profile** | `photo` (JPG/PNG ≤ 2MB), `fatherName`, `motherName`, `gender*` (`FEMALE`/`MALE`/`OTHER`), `presentAddress*` (cascading Division → District → Upazila/Thana → Union/Ward, Village/Area, Holding, Road, Post Code), `sameAsPresent` (checkbox), `permanentAddress*`, `occupation`, `tinNumber` (12 digits), `emergencyContact` (11-digit BD mobile). |
| **3** | **Representative Application** | `applyingFor*` (`SELF`/`OTHER`), `applicantName*`, `applicantNidOrBrn*` (10/17 digits), `relationship*` (`FAMILY`/`EMPLOYEE`/`LAWYER`/`OTHER`), `authorizationDoc*` (PDF/JPG), `applicantMobile*` (11 digits — receives SMS copies). |
| **4** | **Generic Service Base** | `serviceName` (read-only), `applicantName*` (autofilled), `mobile*` (autofilled), `email`, `presentAddress*`, `serviceArea*` (Zone/Ward/Upazila — routes to office, with routing warning helper), `purpose*` (Textarea min 10 chars), `deliveryMethod*` (`ONLINE`/`COUNTER`/`POST`), `declaration*` (checkbox), `signatureImage` (optional upload). |
| **5** | **Trade Licence (Sample)** | `businessNameBn*`, `businessNameEn*`, `businessCategory*` (drives fee calculation), `ownershipType*` (`PROPRIETORSHIP`/`PARTNERSHIP`/`COMPANY`), `businessAddress*` (Holding, Road, Area, Ward, Zone), `shopSizeSqft` (>0), `signboardSizeSqft` (drives signboard tax), `tradeStartDate*`, `tinNumber*`, `binVatNumber`, `prevLicenceNo` (if renewal), `employeeCount` (integer). |
| **6** | **Water Connection (Sample)** | `connectionType*` (`RESIDENTIAL`/`COMMERCIAL`/`INDUSTRIAL`/`GOVT`), `requestType*` (`NEW`/`ADDITIONAL`/`TRANSFER`), `existingAccountNo` (if additional/transfer), `holdingNo*`, `propertyAddress*`, `ownerName*`, `floorsOrFlats*` (int ≥ 1), `pipeSizeRequested` (dropdown), `sewerageNeeded*` (Yes/No), `roadCuttingNeeded*` (Yes/No — flags road-cut permit doc), `plumberName`. |
| **7** | **Certificate (Sample)** | `certificateType*` (`CITIZENSHIP`/`CHARACTER`/`FAMILY`/`SUCCESSION`), `personName*`, `guardianName*` (Father/Mother/Spouse), `dob*`, `nidOrBrn*`, `permanentAddress*`, `purpose*` (`JOB`/`ADMISSION`/`BANK`/`OTHER`), `familyMembers` (repeatable table rows: `name*`, `relation*`, `age*`, `nidOrBrn` — shown for Family/Succession). |
| **8** | **NOC (Sample)** | `nocPurpose*` (`BUILDING`/`BUSINESS`/`EVENT`/`ROAD_CUTTING`/`OTHER`), `projectName*`, `locationAddress*`, `validFrom*`, `validTo*` (`>= validFrom`), `description*` (min 20 chars), `relatedApprovalNo`. |
| **9** | **Document Upload Row** | `documentType` (read-only from checklist), `file*` (JPG/PNG/PDF ≤ 2MB/5MB per rule), `documentNo`, `issueDate` (≤ today), `expiryDate` (warns if expired), `vaultDocumentId` (pick from Vault). |
| **10** | **Payment / Checkout** | `trackingNo` (read-only), `feeBreakdown` (read-only table: Base, VAT, Tax, Discount, Total), `paymentMethod*` (`EKPAY`/`A_CHALLAN`/`MFS`/`CARD`/`BANK`/`COUNTER`), `payerMobile` (11 digits if MFS), `challanNo` (required if A-Challan/Bank), `paymentDate` (if Bank/Counter). |
| **11** | **Public Tracking Search** | `trackingNo*` (format `TRK-YYYY-NNNNN`), `mobile*` (11 digits matching application), `captchaAnswer*` (accessible math/text check with audio/refresh button). |
| **12** | **Citizen Query Reply** | `officerQuerySummary` (read-only with deadline), `replyText*` (min 5 chars), `additionalFiles` (checklist uploads requested), `correctedFields` (only flagged fields editable). |
| **13** | **Officer Verification** | `appSummary` (read-only), `docCheckResults*` (per-doc `OK`/`WRONG`/`MISSING`), `verificationNote*` (min 10 chars), `decision*` (`SEND_TO_INSPECTION`/`SEND_TO_APPROVAL`/`SEND_QUERY`/`RECOMMEND_REJECT`), `queryText` (required if Query), `queryDeadline` (future date, required if Query). |
| **14** | **Field Inspection** | `inspectionDateTime*`, `visitedAddress*`, `findings*` (min 20 chars), `measurements` (key-value observations), `sitePhotos*` (min 1 image), `recommendation*` (`RECOMMENDED`/`CONDITIONAL`/`NOT_RECOMMENDED`), `inspectorInfo` (auto). |
| **15** | **Approval / Rejection** | `summaryPanel` (read-only), `decision*` (`APPROVED`/`APPROVED_CONDITIONAL`/`REJECTED`), `conditions` (required if conditional), `rejectionReasonCode` + `rejectionReasonText` (min 10 chars, citizen-friendly, required if rejected), `validityFrom` & `validityTo` (`> validityFrom`, required if time-bound), self-approval guard enforced. |
| **16** | **Certificate Issue** | `certificateNo` (auto from Numbering Setup), `issueDate*` (default today, ≤ today), `livePreview` (mandatory review), `signatoryPostId*`, `deliveryMethod*` (`ONLINE`/`COUNTER`/`POST`), `verifiedCheckbox*` (*"তথ্য মিলিয়ে দেখেছি"*). |
| **17** | **Admin — Service Setup** | `nameBn*`, `nameEn*`, `categoryId*`, `serviceCode*` (unique), `recipientTypes*` (`G2C`/`G2B`/`G2G`), `lifeEventTag`, `description*`, `eligibility*`, `areaCoverage*`, `feeType*` (`FREE`/`FIXED`/`FORMULA`/`DEMAND_NOTE`), `feeAmountOrFormula`, `vatPercent`, `paymentTiming*` (`AT_APPLICATION`/`POST_VERIFICATION`/`POST_APPROVAL`), `slaWorkingDays*` (≥ 1), `inspectionRequired*`, `workflowSteps*`, `certificateTemplateId`, `validityPeriod`, `status*` (`DRAFT`/`ACTIVE`/`INACTIVE`), `effectiveFrom*`. |
| **18** | **Admin — Citizen Charter** | `serviceId*`, `deliveryMethod*`, `requiredDocsAndSource*`, `feeAndPaymentMethod*`, `timeLimitText*` (synced with SLA), `responsibleOfficerName*`, `designation*`, `phone*`, `email*`, `grievanceContact*`. |
| **19** | **Admin — Notification Template** | `templateName*`, `event*` (`SUBMITTED`/`QUERY`/`INSPECTION`/`DEMAND_NOTE`/`APPROVED`/`REJECTED`/`CERT_ISSUED`), `channel*` (`SMS`/`EMAIL`/`PORTAL`), `language*` (`bn`/`en`), `messageBody*` (with variable chips + live SMS 160/70 char counter), `isActive*`. |
| **20** | **Citizen Feedback** | `overallRating*` (1–5 stars), `timeSatisfaction`, `officerBehaviour`, `comment` (max 500 chars), `wantToComplain*` (Yes/No — routes to Grievance with Tracking No). |
| **21** | **Appeal / Reapply** | `prevTrackingNo` (read-only), `mode*` (`APPEAL`/`REAPPLY`), `appealReason*` (min 20 chars), `supportingDocs`, `correctedFields` (prefilled from previous app). |
| **22** | **Counter Assisted Intake** | `citizenMobile*` (auto-fetches existing citizen profile), `citizenName*`, `nidOrBrn*`, `serviceId*`, `dynamicServiceFields*`, `scannedDocs*`, `feeReceivedAtCounter` (if paid), `operatorDeclaration*` (checkbox), `printAckButton`. |

---

## 7. Core TypeScript Interfaces & Stateful Mock Service Contract

```typescript
export type CspOfficerRole = 'ADMIN' | 'UDC' | 'SO' | 'INSP' | 'AUTH' | 'AUD';

export type ApplicationStatus =
  | 'DRAFT' | 'SUBMITTED' | 'PAYMENT_PENDING' | 'UNDER_VERIFICATION'
  | 'QUERY_SENT' | 'INSPECTION_PENDING' | 'INSPECTION_DONE'
  | 'DEMAND_NOTE_ISSUED' | 'AWAITING_APPROVAL' | 'APPROVED'
  | 'CERTIFICATE_ISSUED' | 'REJECTED' | 'WITHDRAWN' | 'CLOSED';

export interface ServiceDefinition {
  id: string;
  code: string;                        // e.g. "SRV-TL-01"
  nameBn: string;
  nameEn: string;
  categoryId: string;
  recipientTypes: ('G2C' | 'G2B' | 'G2G')[];
  lifeEvent?: string;
  descriptionBn: string;
  descriptionEn: string;
  eligibilityRules: string[];
  feeType: 'FREE' | 'FIXED' | 'FORMULA' | 'DEMAND_NOTE';
  baseFee: number;
  vatPercent: number;
  paymentTiming: 'AT_APPLICATION' | 'POST_VERIFICATION' | 'POST_APPROVAL';
  slaWorkingDays: number;
  pauseSlaOnQuery: boolean;
  inspectionRequired: boolean;
  customFields: DynamicFieldDef[];     // Powers VisualFormBuilder & DynamicFormRenderer
  documentChecklist: DocChecklistItem[];
  charter: CitizenCharterEntry;
  status: 'DRAFT' | 'ACTIVE' | 'INACTIVE';
}

export interface ServiceApplication {
  id: string;
  trackingNo: string;                  // e.g. "TRK-2026-00418"
  linkedDakNo?: string;                // Bridge to Module 01: "DAK-2026-00195"
  serviceId: string;
  channel: 'ONLINE' | 'COUNTER' | 'REPRESENTATIVE';
  citizenId: string;
  applicantName: string;
  applicantMobile: string;
  applicantNid: string;                // Masked in UI via MaskedValue
  serviceArea: { zone: string; ward: string; upazila?: string };
  formValues: Record<string, unknown>;
  documents: UploadedDocItem[];
  status: ApplicationStatus;
  assignedOfficerPostId?: string;
  inspectorPostId?: string;
  submittedAt: string;
  slaDueDate: string;
  slaPaused: boolean;
  queries: ApplicationQuery[];
  inspectionReport?: InspectionReport;
  payments: PaymentRecord[];
  certificateId?: string;
  history: MovementLog[];
}
```

### Mock Service Layer (`src/modules/citizen-services/services/`)
- `mockCspDb.ts` seeds `localStorage` (`pakiza_gov360_citizen_v1`) with 4 complete services, 7-column Citizen Charter entries, 20 applications spanning every lifecycle status, 6 issued certificates (including 1 revoked & 1 corrected for verification testing), 12 payment records, and 25 audit logs.
- On `submitApplication()`, `applicationService` automatically writes a corresponding `DakItem` into `pakiza_gov360_eoffice_v1` (if present) so the cross-module e-Office bridge works live in demos.

---

## 8. Google Antigravity IDE — Phased Execution Plan

Assuming Module 01's **Phase 0 & Phase 1** (`AppShell`, `AppSidebar`, `AppTopbar`, `src/styles/index.css`, and core `src/components/shared/`) are already in place, build Module 02 cleanly in 6 focused sprints:

| Phase | Goal & Deliverables | Verification Gate |
| :--- | :--- | :--- |
| **Phase 1: New Shared Primitives & Citizen Shell** | Add `CitizenPortalShell`, `AccessibilityWidget`, `StepperWizard`, `DocumentChecklistUploader`, `QrCodeDisplay`, `SlaCountdownBadge`, `MaskedValue`, and `DynamicFormRenderer` to `src/components/`. | Verify `A-/A/A+`, High Contrast, Mobile Bottom Bar, and working-days SLA calculation. |
| **Phase 2: Mock Store, Constants, Schemas & Menu** | Build `modules/citizen-services/` `constants/`, `types/`, `schemas/` (all 22 Zod schemas), `data/` (4 services + 20 apps), `services/mockCspDb.ts` (with e-Office Dak bridge), `locales/bn` & `en`, and `menu.ts` (58 Officer + 9 Citizen items). | Verify Officer Role Switcher & Citizen/Officer Mode Switcher update menus and badge counts cleanly. |
| **Phase 3: Citizen Portal End-to-End** | Build all 13 Citizen Portal pages (`/portal` Home, Services, Service Detail + Charter + Eligibility, 5-step Apply Wizard, Mock Payment Checkout, Public Track, Public QR Verify, My Applications + Query Reply + Feedback + Appeal, My Certificates, Payments, Help, Profile + Vault). | Complete full citizen flow: Browse Trade Licence → Check Eligibility → Apply with Vault Doc → Pay via Mock ekPay → Get `TRK-2026-...` → Track without login. |
| **Phase 4: Officer Dashboard, My Desk & Application Processing** | Build `OfficerDashboardPage`, `GlobalSearchPage`, `OfficerDeskPage` (7 queues), `ApplicationsListPage` (10 queues), `ApplicationViewModal` (5 tabs), Verification, Query, Inspection, Demand Note, Approval (with self-approval block), and Assisted Counter (5 pages). | Switch to Service Officer → Verify & Send Query → Switch to Citizen → Reply → Switch to Inspector → Submit Report → Switch to Approver → Approve. |
| **Phase 5: Certificates, Service Catalogue & Payments** | Build Certificate Issue/Register/Verify/Revoke/Templates (with Dual Date & SVG QR), Service Catalogue + 7-col Citizen Charter + `VisualFormBuilder`, Payments (4 pages), and Communication (4 pages). | Issue Certificate → Switch to Public `/portal/verify` → Verify QR/Number → Revoke Certificate → Re-verify shows `REVOKED` watermark. |
| **Phase 6: Reports, Settings & Final QA** | Build all 7 Reports (including Charter Compliance), all 8 Admin Settings pages (including Integrations Mock Console & Audit Log), test Dark Mode + Bangla/English + WCAG 2.1 keyboard navigation, and verify clean `vite build`. | Click all 58 Officer links + 9 Citizen links — zero 404s, zero console errors, 100% `ui-instruction.md` parity with Module 01. |
