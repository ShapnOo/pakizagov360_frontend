# Pakiza Gov360 ERP — Module 04: Land & Property Management (Frontend Master Specification)

**Product:** Pakiza Gov360 ERP (Universal Bangladesh Government Sector ERP)  
**Module:** `04 — Land & Property Management` (`src/modules/land-property/`)  
**Prepared for:** Tahmid Afsar Shapno (Google Antigravity IDE Execution Blueprint)  
**Date:** 23 December 2026  
**Scope:** **Frontend Only** — No Backend, No Database, No Live Server API. Powered by a `services/` layer over a `localStorage`-persisted stateful Mock Store (`pakiza_gov360_land_v1`) with mock bridges to Module 01 (`e-office`) and Module 02 (`citizen-services`).  
**Core Mandate (v2 Clarification):** Manages the **Ministry / Government Agency's OWN Land & Property Portfolio** (HQ + Field Offices — Land Register, Document Vault, Mutation in Ministry's Name, Notices, Inter-Ministry Correspondence, Multi-Tier Approval, Lease/Allotment, Encroachment/Eviction, Acquisition, Handover, LD/Holding Tax, Survey/Map, Disposal). **Citizens NEVER enter the ERP** — they interact only via the 6 public/portal routes in Module 02's `CitizenPortalShell`.  
**UI Authority:** `ui-instruction.md` (HRIS `criptonhris` Standard — **Screenshot Final**) & Shared Component System (`src/components/shared/`).  
**Statutory Standards:** Bangladesh Land Record Hierarchy (Division → District → Upazila/Circle → Mouza + JL → Khatian → Dag), e-Namjari Workflow, *Land Development Tax Act, 2023* (Act No. 31), *Land Crime Prevention and Remedy Act, 2023*, *Acquisition and Requisition of Immovable Property Act, 2017*, and *Government and Local Authority Lands and Buildings (Recovery of Possession) Ordinance, 1970* (Ordinance XXIV).

---

## 1. Executive Audit & Bangladesh Government Compliance Analysis

### 1.1 Audit of `04-land-property-management.md` Against `ui-instruction.md` & Modules 01–02

| Area | Status in `04-land-property-management.md` | Audit Finding & Locked Resolution |
| :--- | :--- | :--- |
| **UI Spec Conflict (CRITICAL)** | Header stated `Sidebar ২৬০px; Field Radius Rounded-Lg`. | **Conflict Resolved → `ui-instruction.md` Wins.** Officer Sidebar MUST remain **`w-64` (`224px` at 14px root)**, Form Fields **`h-10 rounded-xl` (`14.5px`)**, Filter Fields **`h-8.5 rounded-lg`** / Advanced Filter **`h-9.5 rounded-xl`**. Identical across Modules 01, 02, and 04. |
| **Component Duplication Risk** | Listed `components/shared-in-module/StatusPill, SlaBadge` inside `land-property/`. | **Eliminated.** `StatusPill` and `SlaCountdownBadge` ALREADY exist in `src/components/shared/` (from Modules 01 & 02). Only `ApprovalChainStrip` is promoted to `src/components/shared/workflow/` for reuse across all 10 modules. |
| **Ministry Portfolio Scope (v2)** | Pivoted cleanly from public land registry to Ministry's own land/building portfolio + Inter-Ministry communication. | **Approved & Strengthened.** Added statutory Bangladesh government eviction, acquisition compensation, pre-transfer legal guard, and physical custody tracking. |
| **65 Sidebar Entries** | 13 Main Menus, 65 Sub-Menu entries + 6 Citizen Portal Land routes. | **Aligned 100% with Smart Reuse.** Every single route has its own URL, Breadcrumb, Badge, and Role permission, while parameterized list pages eliminate duplicated table code. |
| **Open Questions (Sec 13)** | 10 demo policy questions (Ministry sample, Approval depth, Map scope, Acquisition MVP, etc.). | **Locked for Frontend Prototype** (Section 1.3 below) — configurable in Settings so any Ministry can adapt without code changes. |

### 1.2 Missing Bangladesh Government Statutory Features Identified & Added

1. **Statutory Eviction Engine (*Recovery of Possession Ordinance, 1970 — Ordinance XXIV*):** Encroachment & expired-lease eviction notices enforce the statutory **30-day vacate period** (Sections 3 & 5), optional **7-day public-interest reduction** with mandatory DC justification, **Section 8 Forfeiture** checklist, and **Section 10 30-day Divisional Commissioner Appeal** window tracker.
2. **Acquisition Act 2017 Compensation Calculator (*Section 9*):** Auto-computes compensation from 12-month average market value + **200% Premium (300% total)** for Government/Ministry projects (`Sec 9(2)`) vs **300% Premium (400% total)** for private public-benefit projects (`Sec 9(3)`), plus separate line items for Structures, Trees, Crops (Bargadar share), and Severance/Displacement damages (`+100%`), plus the **45-day Section 28 Arbitrator** challenge deadline.
3. **Land Crime Prevention & Remedy Act 2023 Pre-Transfer Guard:** Automatically blocks Lease, Allotment, or Disposal submission if: (a) an active Court Stay/Restriction exists, (b) Khatian is not mutated in the Ministry's name, or (c) LD Tax has unpaid arrears (unless a valid Tax Exemption Order is uploaded).
4. **LD Tax 2023 Fiscal & 6.25% Penalty Engine:** Enforces the **1 July – 30 June** fiscal year, tracks Government Exemption Orders with legal basis, flags arrears unpaid for **3+ consecutive years** with the statutory **6.25% annual penalty** and *Public Demands Recovery Act, 1913* Certificate Case warning.
5. **Bangladesh Land Area Converter & Share Validator (`landAreaUtils.ts`):** Converts seamlessly between **Decimal (শতক)**, **Acre (একর = 100 dec)**, **Katha (কাঠা = 1.65 dec / 720 sq ft)**, **Bigha (বিঘা = 33 dec / 20 katha)**, and **Sq Ft**, and validates Khatian share sums (`0 < share <= 1.0000`).
6. **Physical Document Checkout / Custody Log (*আসল কাগজ গ্রহণ-ফেরত*):** Tracks physical custody of original Deeds/Khatians/Maps (Office → Almirah → File No, Checked-out By, Due Return Date, Overdue Alert).
7. **Interactive SVG Mouza Cadastral Map (`ParcelMapViewer`):** Pure-frontend interactive SVG Mouza parcel map (zero external GIS server) color-coding Dags by status (*Mutated* green, *Mutation Pending* amber, *Encroached* red, *Vacant* blue, *Leased* violet), showing Neighbor Dags and **Map-vs-Record Area Mismatch** warnings, with click-to-open Land Profile 360.
8. **Client-Side Bulk Land Import Wizard (CSV/Excel Mock):** Parses uploaded CSV rows in-browser, flags duplicate `(Mouza + JL + Khatian + Dag)` conflicts and missing mandatory fields row-by-row, and imports only valid rows into the Mock Store.
9. **Permanent Parcel ID (ULPIN-Inspired) Generator:** Auto-assigns an immutable Parcel ID (`BD-LP-<Div><Dist><Upz><JL>-<Dag>`) alongside the Ministry Property No (`LP-2026-0001`).
10. **Cross-Module Frontend Mock Bridges:** Mutation proposals, Notices, and Inter-Ministry letters auto-create linked **Dak/Nothi/Smarok** references in `e-office` (`pakiza_gov360_eoffice_v1`), and published Notices appear immediately in `citizen-services` (`/portal/land/notices`).

### 1.3 Locked Defaults for Frontend Prototype (Resolving `04-land-property-management.md` Sec 13)

| Open Question | Locked Prototype Default (Configurable in Settings) |
| :--- | :--- |
| **Demo Ministry Portfolio** | Fictionalized realistic structure: *"Ministry of Public Infrastructure & Estates (Sample)"* with 3 Regional Field Offices (Dhaka, Chattogram, Rajshahi), 6 fictional Mouzas (with realistic JL Nos), 18 Land Plots, and 6 Buildings. |
| **Approval Chain Depth** | 4-tier configurable chain (`Section Officer → Deputy Secretary → Joint Secretary → Secretary`) with value/term thresholds (e.g., Lease ≤ 5 yrs ends at Joint Secretary; > 5 yrs or Disposal escalates to Secretary). |
| **Mutation Fee & SLA Defaults** | Pre-seeded with current BD standard (`৳70` Application/Notice + `৳1,100` Post-Approval DCR = `৳1,170` total; `28 working days` external AC Land SLA) — 100% editable in `Fee & SLA Setup`. |
| **Map & Acquisition Scope** | Interactive SVG Mouza Map (view + Dag highlight + mismatch check + Demarcation log) and Acquisition/Disposal screens are ALL included as functional frontend views with mock data. |

---

## 2. Frontend-Only Architecture & Folder Structure

Follows `FOLDER-STRUCTURE.md` and unidirectional dependency (`routes → modules → components/shared → components/ui`). Zero cross-module imports; bridges run via `localStorage` event helpers in `src/lib/bridges/`.

```text
frontend/src/
├── routes/
│   ├── _authenticated/
│   │   └── land-property/               # ★ 65 Officer Routes (HRIS AppShell — thin wrappers)
│   │       ├── dashboard.tsx
│   │       ├── my-desk/                 # inbox, awaiting-approval, returned, field-tasks, parked
│   │       ├── land-register/           # all, buildings, $landId (Profile 360), mouza-wise, mutation-pending, vacant
│   │       ├── documents/               # vault, deeds-khatian, maps-porcha, missing, certified-copy
│   │       ├── mutation/                # new, verification, hearing-objection, awaiting-dcr, rejected, register
│   │       ├── correspondence/          # notices, applications, inter-ministry, replies-awaited, register
│   │       ├── lease-allotment/         # applications, active, allotments, rent-dues, expiry-renewal
│   │       ├── encroachment-legal/      # cases, boundary-disputes, court-cases, stay-restriction, eviction
│   │       ├── acquisition-handover/    # cases, award-payment, handover-takeover, office-transfer, gazette
│   │       ├── tax-valuation/           # ld-tax, holding-tax, dues-notices, valuation, maintenance
│   │       ├── survey-map/              # mouza-map, demarcation, survey-reports, mismatch
│   │       ├── reports/                 # portfolio, mutation-pendency, lease-rent, encroachment, tax-dues, audit-trail
│   │       └── settings/                # offices, mouza, approval-chain, fee-sla, land-class-tax, document-types, audit-log
│   └── _public/portal/land/             # ★ 6 Citizen Portal Land Routes (CitizenPortalShell — NO ERP access)
│       ├── notices.tsx                  # Published Notices
│       ├── apply.tsx                    # Lease / Allotment / Notice Response Application
│       ├── my-applications.tsx          # Citizen's Own Land Applications
│       ├── track.tsx                    # Public Application Tracking
│       ├── pay.tsx                      # Lease Rent / Fee Payment
│       └── charter.tsx                  # Land Citizen Charter & Help
│
├── components/shared/                   # ★ Reused from Modules 01 & 02 + 3 New Shared Components
│   ├── (reused from Modules 01 & 02)    # AppShell, AppSidebar, AppTopbar, PageHeader, AdvancedFilterCard, DataTable, FormSectionCard, FormField Suite, KpiStatCard, ChartCard, StatusPill, SlaCountdownBadge, MaskedValue, QrCodeDisplay, ConfirmDialog, DetailSheet, MovementTimeline, PrintPreviewModal, StepperWizard, DocumentChecklistUploader
│   ├── workflow/                        # ★ NEW: ApprovalChainStrip.tsx (Visual multi-tier approval stepper)
│   ├── area-input/                      # ★ NEW: LandAreaInput.tsx (Decimal/Acre/Katha/Bigha live converter)
│   └── csv-import/                      # ★ NEW: CsvImportModal.tsx (Client-side CSV parse + error row highlighter)
│
└── modules/land-property/               # ★ Module 04: Self-contained
    ├── menu.ts                          # 65 Officer Sidebar Entries (13 Main Menus, max 2 levels) + 6 Portal items
    ├── index.ts
    ├── constants/                       # landConstants.ts (SurveyTypes, AcquisitionModes, LandClasses, PossessionStates, DocTypes, EvictionRules)
    ├── types/                           # land.types.ts, document.types.ts, mutation.types.ts, correspondence.types.ts, lease.types.ts, legal.types.ts, acquisition.types.ts, tax.types.ts
    ├── schemas/                         # All 21 Zod validation schemas (land.schema.ts, mutation.schema.ts, notice.schema.ts, lease.schema.ts, legal.schema.ts, acquisition.schema.ts, tax.schema.ts, admin.schema.ts)
    ├── data/                            # Realistic fictional BD Ministry portfolio mock datasets
    ├── services/                        # mockLandDb.ts (localStorage + e-Office/Portal bridge), landService.ts, documentService.ts, mutationService.ts, correspondenceService.ts, leaseService.ts, legalService.ts, acquisitionService.ts, taxService.ts, surveyService.ts, reportService.ts, adminService.ts
    ├── hooks/                           # useLandQueries.ts, useLandDeskCounts.ts, useLandPermissions.ts
    ├── utils/                           # landAreaUtils.ts, acquisitionCalc.ts, ldTaxCalc.ts, parcelIdGenerator.ts
    ├── components/                      # Module-specific ONLY
    │   ├── land-profile/                # LandProfileHeader.tsx, RecordChainTimeline.tsx, KhatianWarningBanner.tsx, MissingDocChecklist.tsx
    │   ├── map/                         # ParcelMapViewer.tsx (Interactive SVG Mouza Map), DagDetailCard.tsx
    │   ├── modals/                      # LandProposalModal.tsx, ApprovalActionModal.tsx, DocumentCustodyModal.tsx, EvictionNoticeModal.tsx, AcquisitionAwardCalcModal.tsx
    │   └── portal/                      # PublicLandNoticeCard.tsx
    └── pages/                           # Matches 13 Sidebar Folders 1-to-1 (parameterized list pages for zero duplication)
```

---

## 3. Global Reusable Component System (Zero Inconsistency Rule)

No page in `src/modules/land-property/pages/` may invent custom tables, buttons, search bars, filter cards, or form inputs. Every screen composes strictly from `src/components/shared/`:

| Component Category | Exact Reusable Component | Enforced UI Lock (`ui-instruction.md` Screenshot Final) |
| :--- | :--- | :--- |
| **Shell & Nav** | `AppShell`, `AppSidebar` (`224px`), `AppTopbar` (`49px`, Role Switcher for all 9 Land Roles + `EN/বাং` + `⌘K`) | White sidebar, light-blue active pill (`bg-primary/10 text-primary`), amber queue badges (`9px`), max 2 levels. |
| **List Page Header** | `PageHeader` | Breadcrumb outside card + Stat/Action Pills + Uppercase Solid Primary CTA (`h-9 rounded-lg`). |
| **Filters** | `AdvancedFilterCard` | Collapsible 4-col grid, `3px` top gradient strip, `h-9.5 rounded-xl` inputs, `10px` uppercase labels. |
| **Tables** | `DataTable` | Export Toolbar (Excel/Print/PDF — PII masked) + Search + Columns Toggle + Sticky Checkbox/Action/ID/Name + Sort arrows + Alternating rows + **2 light-blue icon action buttons (`View`, `Edit/Process`)** + optional `MoreVertical` overflow. |
| **Forms** | `FormSectionCard` + `FormField` Suite + `FormActionBar` | `h-10 rounded-xl bg-muted/20 text-xs font-bold` inputs, `10px` bold uppercase labels with `*`, inline field-level error text below every invalid field. |
| **KPI & Charts** | `KpiStatCard` + `ChartCard` (Recharts) | `--chart-1..5`, Area/Donut/Bar/RadialBar, `CustomChartTooltip` (`rounded-xl` blur). |
| **Workflow & Status** | `StatusPill`, `SlaCountdownBadge`, `ApprovalChainStrip` (new), `MovementTimeline`, `MaskedValue` | Soft semantic pills; `ApprovalChainStrip` visualizes `SO → DS → JS → Secretary` with current step, stay duration, and self-approval/step-skip lock. |
| **Domain Helpers** | `LandAreaInput` (new), `CsvImportModal` (new), `ParcelMapViewer` | `LandAreaInput` shows live Decimal/Acre/Katha/Bigha conversion; `CsvImportModal` validates duplicate Dags before import. |

---

## 4. Complete Sidebar Menu, Route Map & Role Visibility Matrix

**Role Codes (9 ERP Roles):** `ADMIN` = Ministry Admin/Estate Officer | `RK` = Land Record Keeper | `SURV` = Surveyor/Amin | `LEGAL` = Legal Officer | `FIN` = Finance Officer | `APPROVER` = Approving Authority Chain (`SO/DS/JS/Sec`) | `FIELD` = Field Office User | `DESK` = Front Desk | `AUD` = Viewer/Auditor

| # | Main Menu (13) | Sub Menus (65 Entries) | Route Prefix (`/land-property/...`) | Badge Keys | Primary Roles |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Dashboard** (1) | Dashboard | `/dashboard` | — | All |
| **2** | **My Desk** (5) | Inbox, Awaiting My Approval, Returned To Me, Field Tasks, Parked & Follow-Up | `/my-desk/{inbox,awaiting-approval,returned,field-tasks,parked}` | `deskInbox`, `deskApproval`, `deskReturned`, `deskField`, `deskParked` | All except `AUD` |
| **3** | **Land Register** (6) | All Land & Plots, Buildings & Property, Land Profile 360, Mouza Wise List, Mutation Pending Land, Vacant & Unused Land | `/land-register/{all,buildings,$landId,mouza-wise,mutation-pending,vacant}` | `mutPendingLand`, `vacantLand` | All (Edit: `ADMIN, RK, FIELD*`) |
| **4** | **Documents** (5) | Document Vault, Deeds & Khatian, Maps & Porcha, Missing Documents, Certified Copy | `/documents/{vault,deeds-khatian,maps-porcha,missing,certified-copy}` | `missingDocs`, `overdueCustody` | All (Upload: `ADMIN, RK, FIELD`) |
| **5** | **Mutation** (6) | New Mutation Proposal, Under Verification, Hearing & Objection, Approved Awaiting DCR, Rejected & Returned, Mutation Register | `/mutation/{new,verification,hearing-objection,awaiting-dcr,rejected,register}` | `mutVerify`, `mutHearing`, `mutDcr` | `ADMIN, RK, LEGAL, APPROVER, AUD` |
| **6** | **Correspondence** (5) | Notices Issued, Applications Received, Inter-Ministry Letters, Replies Awaited, Letter Register | `/correspondence/{notices,applications,inter-ministry,replies-awaited,register}` | `repliesAwaited`, `newApps` | `ADMIN, DESK, LEGAL, APPROVER, AUD` |
| **7** | **Lease & Allotment** (5) | Lease Applications, Active Leases, Allotments, Rent & Dues, Expiry & Renewal | `/lease-allotment/{applications,active,allotments,rent-dues,expiry-renewal}` | `leaseApps`, `rentDues`, `leaseExpiring` | `ADMIN, FIN, LEGAL, APPROVER, AUD` |
| **8** | **Encroachment & Legal** (5) | Encroachment Cases, Boundary Disputes, Court Cases, Stay & Restriction, Eviction Actions | `/encroachment-legal/{cases,boundary-disputes,court-cases,stay-restriction,eviction}` | `encroachOpen`, `activeStays` | `ADMIN, SURV, LEGAL, FIELD, APPROVER, AUD` |
| **9** | **Acquisition & Handover** (5) | Acquisition Cases, Award & Payment, Handover Takeover, Transfer Between Offices, Gazette & Record Update | `/acquisition-handover/{cases,award-payment,handover-takeover,office-transfer,gazette}` | `acqActive` | `ADMIN, FIN, LEGAL, APPROVER, AUD` |
| **10** | **Tax & Valuation** (5) | LD Tax / Khajna, Holding Tax, Tax Dues & Notices, Valuation Register, Maintenance | `/tax-valuation/{ld-tax,holding-tax,dues-notices,valuation,maintenance}` | `taxDues`, `maintDue` | `ADMIN, FIN, FIELD, AUD` |
| **11** | **Survey & Map** (4) | Mouza Map, Demarcation, Survey Reports, Map Vs Record Mismatch | `/survey-map/{mouza-map,demarcation,survey-reports,mismatch}` | `mapMismatch` | `ADMIN, SURV, RK, FIELD, AUD` |
| **12** | **Reports** (6) | Portfolio Report, Mutation Pendency, Lease & Rent Report, Encroachment Report, Tax & Dues Report, Audit Trail | `/reports/{portfolio,mutation-pendency,lease-rent,encroachment,tax-dues,audit-trail}` | — | `ADMIN, FIN, LEGAL, APPROVER, AUD` |
| **13** | **Settings & Admin** (7) | Office Setup, Mouza Setup, Approval Chain Setup, Fee & SLA Setup, Land Class & Tax Rates, Document Types Setup, Audit Log | `/settings/{offices,mouza,approval-chain,fee-sla,land-class-tax,document-types,audit-log}` | — | `ADMIN` (Audit Log: `ADMIN, APPROVER, AUD`) |

**Citizen Portal Land Routes (`/portal/land/...` — 6 Items, CitizenPortalShell):** `Notices`, `Lease / Allotment Apply`, `My Applications`, `Track Application`, `Pay Rent / Fee`, `Help & Charter`.

---

## 5. Page-by-Page Screen Specification

### 5.1 Dashboard (`/land-property/dashboard`)
- **Top `FilterBar`:** Office (HQ / Field Office), Division/District/Mouza, Land Class, Fiscal Year.
- **Row 1 — 6 Clickable KPI Stat Cards (`KpiGrid`, click drills into corresponding filtered list):**
  1. Total Land Portfolio (`primary` — count + total Acres/Decimals)
  2. Mutation Pending (`warning` — plots awaiting Ministry Khatian)
  3. Encroached / Disputed (`destructive` — active cases + affected area)
  4. Active Leases & Expiring Soon (`violet` — count + expiring in 90d badge)
  5. Tax & Rent Dues (`rose` — total BDT arrears)
  6. Replies Awaited & SLA Overdue (`info` — pending inter-ministry/AC Land replies)
- **Row 2 — Charts (`grid-cols-1 xl:grid-cols-3 gap-4`):**
  - Left (2 cols): **Portfolio by Possession & Mutation Status** (`BarComparisonChart` across Offices — Own/Leased/Vacant/Encroached).
  - Right (1 col): **Land Status Breakdown** (`DonutBreakdownChart` — Mutated vs Pending vs In-Progress).
- **Row 3:** **Urgent Action Queue** (Upcoming Court Dates, Expiring Leases, Overdue AC Land Replies, Active Stay Orders) in compact Dashboard Table format.

### 5.2 ★ Land Profile 360 (`/land-property/land-register/$landId`)
- **Sticky Header Card:** Property No (`LP-2026-0001`), Permanent Parcel ID, Land Name, Office, Mouza + JL + Khatian + Dag summary, Total Area (in Decimals + Acres + Katha), **3 Inline Status Badges** (*Mutation*, *Possession*, *Tax*), plus Quick Actions (`Start Mutation`, `Upload Document`, `Issue Notice`, `Log Encroachment`, `Print Profile`).
- **Mandatory Legal Notice Banner:** Subtle `Alert` (`bg-info/10 border-info/30`): *"খতিয়ান মালিকানার দলিল নয় — এটি অধিকারের প্রামাণ্য রেকর্ড। মালিকানার মূল প্রমাণ হিসেবে দলিল, বরাদ্দপত্র বা গেজেট ডকুমেন্ট ভল্টে সংরক্ষিত থাকবে।"*
- **8 Internal Tabs (Allowed ONLY inside opened Land Profile 360):**
  1. **Record:** Full cadastral address, Survey generation, Dag-wise area & share breakdown, Acquisition mode/deed ref, Boundaries (চৌহদ্দি), Buildings on plot.
  2. **Documents:** Uploaded files by category + Physical Custody location (`Almirah/File No`) + Red **Missing Documents Checklist** + `Checkout/Return Original` log.
  3. **Mutation:** Active/past Mutation Proposals, `ApprovalChainStrip`, AC Land memo ref, Hearing dates, DCR & updated Khatian.
  4. **Correspondence:** All Notices & Inter-Ministry letters linked to this plot with `Reply Awaited` & `Send Reminder (তাগিদ)` actions.
  5. **Lease:** Active/historical Leases, Rent schedule, Dues, Expiry countdown (blocked banner if Court Stay exists).
  6. **Tax:** Fiscal-year-wise LD Tax & Holding Tax ledger, Exemption Order link, e-Dakhila previews, 6.25% arrears indicator.
  7. **Map:** Embedded `ParcelMapViewer` highlighting this plot's Dags + Neighbour Dag table + Map-vs-Record area variance alert.
  8. **History:** **Record Chain Timeline** (`CS → SA → RS → BS/City → Mutation`) + immutable Field-level Audit Log (Old → New values).

### 5.3 All Other Module Pages (Consistent Reusable Pattern)
- **My Desk (5 pages):** Shared `MyDeskQueuePage` with `PageHeader` + `AdvancedFilterCard` + `DataTable`. Clicking any row opens `LandProposalModal` with embedded `ApprovalChainStrip`, Document Preview, Verification Report, and role-gated `Approve / Return / Reject` buttons (enforcing no self-approval & no step-skipping).
- **Land Register (5 list pages):** `All Land & Plots` (with `Import CSV` secondary pill & `+ ADD LAND` primary CTA), `Buildings & Property`, `Mouza Wise List` (grouped summary + drilldown), `Mutation Pending Land` (sorted by age since acquisition), `Vacant & Unused Land` (with quick `Propose Lease/Allotment` action). Every row shows the **3 Status Pills** (Mutation, Possession, Tax).
- **Documents (5 pages):** `Document Vault`, `Deeds & Khatian`, `Maps & Porcha`, `Missing Documents` (auto-computed gap matrix per land plot), `Certified Copy` (issue log with QR verification). Includes **Physical Custody Tracker** modal.
- **Mutation (6 pages):** `New Mutation Proposal` (full form auto-pulling land details + mandatory Document Checklist gate), `Under Verification`, `Hearing & Objection`, `Approved Awaiting DCR` (with `Record Fee & Upload DCR/New Khatian` action), `Rejected & Returned` (with Appeal trigger), `Mutation Register`.
- **Correspondence (5 pages):** `Notices Issued` (with `Publish to Citizen Portal` badge & Smarok No), `Applications Received` (from Portal/Counter), `Inter-Ministry Letters` (linked to e-Office Potrojari), `Replies Awaited` (with SLA countdown & 1-click `Generate Tagid/Reminder`), `Letter Register`.
- **Lease & Allotment (5 pages):** `Lease Applications`, `Active Leases`, `Allotments`, `Rent & Dues` (demand & receipt ledger), `Expiry & Renewal` (90-day expiry warning + `Renew` / `Initiate Takeback` actions; blocked if arrears unpaid or Stay active).
- **Encroachment & Legal (5 pages):** `Encroachment Cases`, `Boundary Disputes`, `Court Cases` (next hearing date countdown), `Stay & Restriction` (active injunctions that automatically lock Lease/Disposal on those plots), `Eviction Actions` (Ordinance XXIV 1970 30-day/7-day notice countdown, Sec 10 Appeal window, Sec 8 Forfeiture log).
- **Acquisition & Handover (5 pages):** `Acquisition Cases` (Sec 4 Notice → Joint List → Hearing → Award → Gazette), `Award & Payment` (with Sec 9 200%/300% Compensation Calculator), `Handover Takeover` (joint inspection & dual-sign certificate), `Transfer Between Offices`, `Gazette & Record Update` (1-click `Add to Land Register & Start Mutation`).
- **Tax & Valuation (5 pages):** `LD Tax / Khajna` (1 Jul–30 Jun fiscal ledger, Exemption Order badge, 6.25% penalty warning, e-Dakhila Vault link), `Holding Tax` (strictly separated for urban buildings), `Tax Dues & Notices`, `Valuation Register` (validity expiry tracker), `Maintenance` (condition rating + next inspection date).
- **Survey & Map (4 pages):** `Mouza Map` (full-width interactive SVG `ParcelMapViewer` + filter sidebar + click-to-inspect), `Demarcation` (pillar count & photos), `Survey Reports`, `Map Vs Record Mismatch` (auto-flagged area variance table with `Reconcile` workflow).
- **Reports (6 pages + Document/Acquisition presets):** Shared `LandReportPage` (4 KPIs + 2 Recharts + PII-masked exportable `DataTable` with area totals reconciled).
- **Settings & Admin (7 pages):** Office Hierarchy, Mouza + JL Setup (unique JL per Upazila), Approval Chain Builder (by Work Type + Value/Term threshold), Fee & SLA Setup (Mutation fee `৳70 + ৳1,100`, 28d AC Land SLA, Holiday calendar), Land Class & Tax Rates, Document Types & Checklist Rules, Admin Audit Log.

---

## 6. Complete Form & Field Specification (All 21 Forms)

All forms use `FormSectionCard`, `FormField` (`h-10 rounded-xl bg-muted/20 text-xs font-bold`), `LandAreaInput`, Zod validation with **field-level inline red errors**, and `FormActionBar`. Required fields are marked `*`.

| # | Form Name | Exact Fields, Types & Validation Rules |
| :--- | :--- | :--- |
| **1** | **Land / Plot Register** | `propertyNo` (auto `LP-YYYY-NNNN`), `parcelId` (auto), `landName*`, `officeId*` (HQ/Field), `geoHierarchy*` (Division → District → Upazila/Circle → Union/Ward), `mouzaId*` (searchable + JL No), `surveyType*` (`CS`/`SA`/`RS`/`BS`/`CITY`/`BDS`/`MUTATION`), `khatianNo*`, `dags*` (repeatable rows: `dagNo*`, `areaDecimal*` via `LandAreaInput`, `share*` `0–1.0000`), `totalAreaDecimal` (auto-sum), `landClass*`, `acquisitionMode*` (`PURCHASE`/`ACQUISITION`/`ALLOTMENT`/`TRANSFER`/`DONATION`/`INHERITANCE`/`OTHER`), `acquisitionDate*`, `deedOrOrderNo*`, `mutationStatus*` (`COMPLETED`/`PENDING`/`IN_PROGRESS`), `mutatedKhatianNo` (required if `COMPLETED`), `possessionStatus*` (`OWN`/`LEASED`/`OTHER_OFFICE`/`ENCROACHED`/`VACANT`), `currentUse*`, `boundaries` (North/South/East/West), `photos`, `remarks`. |
| **2** | **Building / Property** | `buildingNo` (auto), `buildingName*`, `address*`, `landId*` (from Land Register), `buildingType*` (`OFFICE`/`RESIDENTIAL`/`WAREHOUSE`/`SHOP`/`OTHER`), `floors*` (int ≥ 1), `floorAreaSqft*` (>0), `constructionYear`, `approvalDoc`, `holdingNo` (required if urban), `usageAndWing*`, `leaseRef` (conditional), `condition*` (`GOOD`/`NEEDS_REPAIR`/`RISKY`), `photos`. |
| **3** | **Document Upload & Custody** | `entityType*` (`LAND`/`BUILDING`/`CASE`), `entityId*`, `docType*` (`DEED`/`KHATIAN`/`PORCHA`/`MOUZA_MAP`/`ALLOTMENT_ORDER`/`GAZETTE`/`AGREEMENT`/`DCR`/`DAKHILA`/`COURT_ORDER`/`OTHER`), `docNo*`, `docDate*` (≤ today), `issuingAuthority*`, `scanFile*` (PDF/Image ≤ 10MB), `custodyOffice*`, `almirahNo*`, `physicalFileNo*`, `securityLevel*` (`GENERAL`/`SENSITIVE`/`CONFIDENTIAL`), `expiryDate`, `remarks`. |
| **4** | **Mutation Proposal** | `landId*` (autofills Mouza/Khatian/Dag/Area/Current Owner), `reason*` (`PURCHASE`/`ACQUISITION`/`ALLOTMENT`/`TRANSFER`/`DONATION`/`DECREE`), `currentRecordedOwner` (auto, override needs reason), `proposedOwnerName*` (default: *"গণপ্রজাতন্ত্রী বাংলাদেশ সরকার, পক্ষে [মন্ত্রণালয়]"*), `acLandOffice*`, `docChecklist*` (all mandatory docs must be attached or blocks submit), `urgency*`, `proposalSummary*`, `declaration*` (checkbox, persisted). |
| **5** | **Notice Issue** | `noticeType*` (`HEARING`/`EVICTION_1970`/`LEASE_CALL`/`TAX`/`GENERAL`), `landOrCaseId*`, `recipients*` (Individual/Org/Public), `subject*`, `bodyHtml*` (template-backed), `responseDeadline*` (≥ today; auto +30d for `EVICTION_1970`, min 7d with public-interest reason), `hearingVenue`, `publishToPortal*` (Yes/No), `attachments`, `issuingOfficer` (auto; Smarok No assigned on approval). |
| **6** | **Inter-Office Letter** | `targetMinistryOrOffice*`, `landOrCaseId*`, `purpose*` (`DECISION`/`DOCUMENT`/`OPINION`/`REMINDER`/`INFO`), `subject*`, `draftBody*`, `expectedReplyDate*` (drives Reminder SLA), `vaultAttachments`, `priority*`. |
| **7** | **Approval / Return** | `decision*` (`APPROVE`/`APPROVE_CONDITIONAL`/`RETURN`/`REJECT`), `conditions` (required if conditional), `remarks*` (required min 10 chars on Return/Reject), `nextStepPostId` (auto from Chain; override needs reason), `approverMeta` (auto; self-approval & step-skip hard-blocked). |
| **8** | **Verification Report** | `proposalRef` (auto), `deedVerified*` (Yes/No), `khatianDagAreaMatch*` (Yes/No + note), `ownershipChainValid*` (Yes/No + gap note), `taxUpToDate*` (Yes/No + last Dakhila year), `hasCaseOrStay*` (Yes/No + details), `recommendation*` (`PROCEED`/`REQUEST_DOCS`/`RECOMMEND_REJECT`), `verifierRemark*` (persisted on edit). |
| **9** | **Survey / Demarcation** | `landId*`, `workOrderNo*`, `inspectionDateTime*` (Asia/Dhaka), `mouzaAndDag*`, `mapSheetNo*`, `measuredAreaDecimal*` (auto-computes variance vs Record), `possessionObserved*`, `currentUseObserved*`, `pillarsInstalled*` (Yes/No + count), `boundariesMatch*` (Yes/No + note), `sitePhotos*`, `witnessNames`, `surveyorRecommendation*`. |
| **10** | **Lease / Allotment** | `landId*` (**blocked if active Stay/Court Case or unmutated/tax-due without exemption**), `lesseeName*`, `lesseeNidOrReg*` (masked), `lesseeAddress*`, `lesseeMobile*`, `purpose*`, `startDate*`, `endDate*` (`> startDate`; warns if > govt term limit), `salamiBdt*` (≥0), `annualRentBdt*` (>0), `calculationBasis*`, `paymentSchedule*` (`ANNUAL`/`HALF_YEARLY`/`QUARTERLY`/`MONTHLY`), `termsHtml*`, `approvalOrderRef`, `agreementFile` (on execution). |
| **11** | **Encroachment Case** | `landId*`, `encroacherName*` (or `Unknown` toggle), `encroachedAreaDecimal*`, `affectedDagNos*`, `encroachmentType*` (`STRUCTURE`/`CULTIVATION`/`COMMERCIAL`/`OTHER`), `detectedDate*`, `source*` (`FIELD_OFFICE`/`INSPECTION`/`CITIZEN_COMPLAINT`), `photosAndReport*`, `evictionNoticeIssued` (Yes/No + date + 30d/7d rule), `courtCaseNo` (conditional), `requestedAction*`. |
| **12** | **Acquisition Case (Act 2017)** | `projectName*`, `requestingOffice*`, `caseNo` (auto), `acquiringEntityType*` (`GOVT_200_PREMIUM` / `PRIVATE_300_PREMIUM`), `parcelList*` (repeatable Mouza/Khatian/Dag/Area), `dcOffice*`, `sec4NoticeDate`, `jointListItems` (repeatable Structure/Tree/Crop + value + photos), `objectionHearingNotes`, `baseMarketValueBdt` (12-mo avg), `premiumBdt` (auto `200%` or `300%`), `otherDamagesBdt` (auto `+100%`), `totalAwardBdt` (auto-computed), `depositDate`, `gazetteDate`, `sec28ArbitratorDeadline` (auto +45d). |
| **13** | **Handover / Takeover** | `landOrBuildingId*`, `transferDirection*` (`TAKEOVER`/`HANDOVER`/`INTER_OFFICE`), `counterpartyOfficeAndOfficer*`, `orderNo*`, `orderDate*`, `jointInspectionDate*`, `docHandoverChecklist*`, `possessionAndBoundaryNote*`, `partyASignatory*`, `partyBSignatory*`, `signedCertificateScan*`. |
| **14** | **Tax Demand & Payment** | `landOrBuildingId*`, `taxType*` (`LD_TAX`/`HOLDING_TAX`), `fiscalYear*` (`2025-2026`, `2026-2027` — 1 Jul to 30 Jun), `isExempt*` (Yes/No + `exemptionOrderFile*` + basis), `ratePerDecimal` (auto from Settings), `baseDemandBdt` (auto), `arrearsYears` (auto), `penaltyBdt` (auto `6.25%/yr` if `>= 3` yrs unpaid), `totalDemandBdt` (auto read-only), `paymentDate`, `paymentMethod`, `dakhilaOrReceiptNo`, `dakhilaScan`, `objectionNote`. |
| **15** | **Valuation** | `landOrBuildingId*`, `purpose*` (`ACCOUNTING`/`LEASE`/`DISPOSAL`/`ACQUISITION`), `valuerNameAndOrg*`, `methodAndBasis*`, `landValueBdt*`, `buildingValueBdt*`, `totalValueBdt` (auto-sum), `valuationDate*`, `validUntil*`, `valuationReportScan*`. |
| **16** | **Disposal / Transfer** | `landOrBuildingId*` (**blocked if active Stay/Case**), `disposalType*` (`SALE`/`INTER_DEPT_TRANSFER`/`WRITE_OFF`), `reason*`, `latestValuationRef` (auto from Form 15; blocks if expired), `recipientOrBuyer*`, `expectedValueBdt` + `treasuryDepositPlan` (if Sale), `financeMinistryConsentNeeded*` (Yes/No + letter ref), `finalOrderNoAndDate`. |
| **17** | **Admin — Mouza Setup** | `division*`, `district*`, `upazilaCircle*`, `union`, `mouzaName*`, `jlNumber*` (unique per Upazila), `latestFinalSurvey*`, `mapSheetCount`, `status*` (`ACTIVE`/`INACTIVE` + reason if inactive). |
| **18** | **Admin — Office Setup** | `officeName*`, `officeLevel*` (`HQ`/`DIVISIONAL`/`DISTRICT`/`FIELD`), `parentOfficeId` (required unless `HQ`), `address*`, `officerInChargePostId*`, `coverageAreas`, `status*`. |
| **19** | **Admin — Approval Chain** | `workType*` (`MUTATION`/`LEASE`/`ALLOTMENT`/`EVICTION`/`ACQUISITION`/`DISPOSAL`/`NOTICE`/`LETTER`), `minValueOrTermThreshold`, `steps*` (repeatable ordered list: `postTitle*`, `role*`, `slaDays*`), `delegationFallbackRule*`, `effectiveFrom*`. |
| **20** | **Portal — Land Application** | `applicationType*` (`LEASE`/`ALLOTMENT`/`NOTICE_REPLY`/`OTHER`), `applicantName*`, `nidOrRegNo*` (masked), `mobile*`, `address*`, `linkedLandOrNoticeId*`, `details*`, `attachments*`, `feeSummary` (auto), `declaration*`, `trackingNo` (auto). |
| **21** | **Maintenance & Inspection** | `landOrBuildingId*`, `inspectionDate*`, `inspectorName*`, `condition*` (`GOOD`/`NEEDS_REPAIR`/`RISKY`/`ENCROACHED`), `workDescription` + `estimatedCostBdt` (if repair), `photos`, `nextInspectionDate*`, `actualCostBdt` + `completedDate` (on completion). |

---

## 7. Core TypeScript Interfaces & Stateful Mock Service Contract

```typescript
export type LandRole =
  | 'ADMIN' | 'RK' | 'SURV' | 'LEGAL' | 'FIN' | 'APPROVER' | 'FIELD' | 'DESK' | 'AUD';

export type SurveyType = 'CS' | 'SA' | 'RS' | 'BS' | 'CITY' | 'BDS' | 'MUTATION';

export interface DagEntry {
  dagNo: string;
  areaDecimal: number;             // Stored canonically in Decimals (শতক)
  share: number;                   // 0 < share <= 1.0000
}

export interface LandRecord {
  id: string;
  propertyNo: string;              // e.g. "LP-2026-0001"
  parcelId: string;                // e.g. "BD-LP-302614021-402"
  name: string;
  officeId: string;
  geo: { division: string; district: string; upazila: string; unionWard: string; mouza: string; jlNo: string };
  surveyType: SurveyType;
  khatianNo: string;
  dags: DagEntry[];
  totalAreaDecimal: number;        // Auto-computed sum of (areaDecimal * share)
  mapAreaDecimal?: number;         // For Map-vs-Record mismatch check
  landClass: string;
  acquisitionMode: 'PURCHASE' | 'ACQUISITION' | 'ALLOTMENT' | 'TRANSFER' | 'DONATION' | 'INHERITANCE' | 'OTHER';
  acquisitionDate: string;
  deedOrOrderNo: string;
  mutationStatus: 'COMPLETED' | 'PENDING' | 'IN_PROGRESS';
  mutatedKhatianNo?: string;
  possessionStatus: 'OWN' | 'LEASED' | 'OTHER_OFFICE' | 'ENCROACHED' | 'VACANT';
  taxStatus: 'UP_TO_DATE' | 'DUE' | 'EXEMPT';
  hasActiveStay: boolean;          // Blocks Lease/Disposal when true
  currentUse: string;
  recordChain: { survey: SurveyType; khatianNo: string; recordedOwner: string; year: string }[];
}
```

### Mock Service Layer (`src/modules/land-property/services/`)
- `mockLandDb.ts` seeds `localStorage` (`pakiza_gov360_land_v1`) with 18 Land Plots (spanning Mutated, Pending, Encroached, Vacant, Leased, and Stay-Restricted states), 6 Buildings, 35 Documents (including custody checkouts & missing doc gaps), 8 Mutation Proposals across all stages, 10 Notices/Inter-Ministry Letters, 6 Leases, 4 Encroachment/Court Cases, 3 Acquisition Cases, 15 Tax Records, and 30 Audit entries.
- Automatically enforces business invariants in the mock service: blocks self-approval, blocks step-skipping, blocks Lease/Disposal when `hasActiveStay === true` or mandatory docs are missing, and updates live Sidebar badge counts via TanStack Query invalidation.

---

## 8. Google Antigravity IDE — Phased Execution Plan

Reusing the already-built `AppShell`, `src/styles/index.css`, and `src/components/shared/` from Modules 01 & 02, execute Module 04 in 6 clean sprints:

| Phase | Goal & Deliverables | Verification Gate |
| :--- | :--- | :--- |
| **Phase 1: New Shared Primitives & Module Core** | Build `ApprovalChainStrip`, `LandAreaInput`, `CsvImportModal` in `src/components/shared/`. Build `land-property/` `constants/`, `types/`, `schemas/` (21 Zod schemas), `utils/` (Area converter, Act 2017 Compensation calc, LD Tax 6.25% calc), `data/`, `services/mockLandDb.ts`, and `menu.ts` (65 entries). | Verify Area converter (`1 Acre = 100 Dec = 60.61 Katha`), Compensation calc (`+200%` vs `+300%`), and Role Switcher for all 9 roles. |
| **Phase 2: Dashboard, My Desk, Land Register & Profile 360** | Build `DashboardPage` (6 clickable KPIs + Recharts + Urgent Queue), `MyDeskQueuePage` (5 routes + `LandProposalModal`), all 5 Land Register list pages + `LandForm` + `BuildingForm` + CSV Import, and **`LandProfilePage` (360 View with 8 internal tabs & Khatian disclaimer)**. | Test adding a new Land Plot → appears in `All Land` & `Mutation Pending` → open Profile 360 → check all 8 tabs. |
| **Phase 3: Document Vault, Mutation & Correspondence** | Build all 5 Document Vault pages (including Physical Custody checkout & Missing Docs auto-matrix), all 6 Mutation pages (with mandatory Checklist gate, Approval Chain, AC Land memo, DCR/New Khatian update), and all 5 Correspondence pages (Notices with Portal publish toggle, Inter-Ministry letters, Replies Awaited + Reminder). | Test full Mutation Flow: Proposal → Verify → Approve through 4-tier Chain → Record DCR → Land Plot updates to `Mutated` automatically. |
| **Phase 4: Lease/Allotment & Encroachment/Legal** | Build all 5 Lease & Allotment pages (with Stay/Tax pre-transfer lock & Expiry alerts) and all 5 Encroachment & Legal pages (including Ordinance XXIV 1970 30-day/7-day Eviction Notice engine, Court Cases, and Stay & Restriction lock). | Toggle an active Stay Order on a plot → confirm Lease & Disposal forms immediately block submission with clear legal reason. |
| **Phase 5: Acquisition, Handover, Tax/Valuation & Survey/Map** | Build all 5 Acquisition & Handover pages (with Act 2017 Sec 9 Award Calculator & Gazette-to-Register flow), all 5 Tax & Valuation pages (separate LD Tax vs Holding Tax, Exemption Orders, 6.25% arrears), and all 4 Survey & Map pages (interactive SVG `ParcelMapViewer` + Map-vs-Record mismatch table). | Click an encroached red Dag on the SVG Mouza Map → inspect details → jump directly to its Land Profile 360. |
| **Phase 6: Reports, Settings, 6 Citizen Portal Routes & QA** | Build all 6 Reports (PII-masked exports), all 7 Settings pages, and the 6 Citizen Portal Land routes (`/portal/land/...` inside `CitizenPortalShell`). Verify all 65 Officer links + 6 Portal links, Dark Mode, `EN/বাং`, and clean `vite build`. | Zero 404s, zero TypeScript/ESLint errors, zero citizen access to ERP routes, 100% visual parity with Modules 01 & 02. |
