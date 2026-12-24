# Pakiza Gov360 ERP — Module 06: Universal Procurement & Asset Management
## Frontend-Only Master Engineering Specification (Antigravity Ready)

**Product:** Pakiza Gov360 ERP (Universal Bangladesh Government Sector ERP)  
**Module:** Module 06 — Procurement & Asset Management (`procurement-asset`)  
**Scope:** Strictly **Frontend-Only** (Zero Backend, Zero Database — Stateful `localStorage` Mock Service Layer)  
**Statutory Baseline:** **PPA 2006** & **Public Procurement Rules (PPR) 2025** (154 Rules, 21 Schedules, effective 28 Sep 2025 — with configurable PPR 2008 legacy support), **BPPA e-GP**, **NBR VDS Rules 2025 (amended Jul 2026)**, **MoPA Transport Fuel Policy**, and **Finance Division SOE PPE Manual**  
**Target IDE:** Google Antigravity IDE  
**UI Design System Authority:** `ui-instruction.md` (HRIS Screenshot Final — Supersedes Draft Conflicts)  
**Architecture Authority:** `FOLDER-STRUCTURE.md` (Strict Module Isolation + `src/components/shared/`)  
**Default Language:** English (`en`) with live Bangla (`bn`) i18n toggle  

---

## 1. Ruthless Audit of `06-procurement-asset-management.md` & Statutory Gap Analysis

### 1.1 UI Standard & Component Deduplication Fixes

Auditing `06-procurement-asset-management.md` against `ui-instruction.md`, `FOLDER-STRUCTURE.md`, and finalized Modules 01, 02, 04, 05, 07, 09, and 10 resolves **3 structural conflicts**:

| Audit Area | Draft Spec (`06-procurement-asset-management.md`) | Locked Master Standard (`ui-instruction.md` / `FOLDER-STRUCTURE.md`) | Resolution Applied |
| :--- | :--- | :--- | :--- |
| **Officer Sidebar Width** | States `Sidebar 260px` | **`w-64` (`224px` at `html { font-size: 14px }`)**, white background, right border | **`ui-instruction.md` wins.** Locked to `224px` globally. |
| **Form & Filter Field Radius** | States `Field Radius Rounded-Lg` | Form Fields **`h-10 rounded-xl bg-muted/20 text-xs font-bold`**; Filter Bar **`h-8.5 rounded-lg`**; Advanced Filters **`h-9.5 rounded-xl`** | **`ui-instruction.md` wins.** Strict split enforced across all forms and filters. |
| **Duplicated Badges & Tables** | Lists separate local modals/badges | `DataTable`, `FilterBar`, `KpiCard`, `DetailHeader360`, `StatusPill`, `SlaCountdownBadge`, `ApprovalChainStrip`, `SensitivityBadge`, `TrafficLightBadge` already live in `src/components/shared/` | **Deduplicated.** Reuse all shared primitives directly. Promote **`QrLabelCard`** (printable QR/Barcode tag for Assets, Files, Certificates) to `src/components/shared/data-display/QrLabelCard.tsx`. |

---

### 1.2 Eliminating Menu Bloat (84 Fragmented Entries → 46 Razor-Sharp Entries)

Your draft had **84 sidebar entries** because individual steps of a single tender lifecycle (18 pages across Tender Preparation, Opening, Evaluation & Award + 5 pages for Consultant Selection + 5 pages for APP) were split into disconnected menus. In a real ERP, **Package 360** handles the step-by-step lifecycle cleanly while the sidebar exposes lean, high-velocity work queues. We cut **38 bloated entries** with zero loss of functionality:

| Fragmented Draft Menus Cut / Merged | Consolidated Into (Single Clean Workspace) | Why This Is Better |
| :--- | :--- | :--- |
| `Procurement Overview` + `Contract Watch` + `Store Overview` + `Exceptions` (4 Dashboards) | **`Procurement & Asset Overview`** (1 unified Dashboard with domain filter pills) | Eliminates 3 redundant dashboard pages. |
| `APP Preparation` + `Package List` + `APP Approval` + `APP Revision` + `APP vs Actual` (5 pages) | **`APP & Procurement Strategy (Rule 24)`** (1 workspace with status pills & Revision/Comparison drawers) | Single source of truth for the FY Annual Procurement Plan. |
| 18 separate pages across `Tender Preparation (6)` + `Opening & Evaluation (6)` + `Award (6)` | **5 Stage Queues** (`Package Pipeline`, `e-GP & Clarifications`, `Opening (TOC) & Evaluation (TEC)`, `Award, NOA & Beneficial Ownership`, `Complaints & Review Panel`) + **Package 360** | Eliminates 13 micro-pages; officers work seamlessly inside Package 360's internal tabs. |
| 5 separate `Consultant Selection` pages | **`Consultant Selection (EOI / RFP / PEC)`** (1 unified pipeline) | Same lifecycle, zero menu sprawl. |
| `Issue & Distribution` + `Return & Transfer` (2 pages) | **`Issue, Return & Transfer`** (1 stock movement ledger) | One consistent voucher workflow. |
| `Asset Registration` + `Depreciation & Valuation` (2 pages); `Allocation` + `Transfer` (2 pages) | **`Asset Register (QR & Book Value)`** + **`Custody, Allocation & Handover`** | Book value belongs right on the Asset Register; allocation and handover share one custody ledger. |
| `Vehicle Register` + `Fitness/Tax/Insurance`; `Log Book` + `Driver/Trip` (4 → 2 pages) | **`Vehicle Register & Compliance`** + **`Allocation, Drivers & Log Book`** | Expiry alerts sit directly on the Vehicle Register. |
| `Unserviceable Proposal` + `Valuation/Reserve Price`; `Auction Notice` + `Award` (4 → 2 pages) | **`Condemnation & Reserve Price`** + **`Auction Notice, Bidding & Award`** | Mirrors real government condemnation committee workflow. |

---

### 1.3 11 Critical Bangladesh PPR 2025, Tax & Fleet Standards Added

Cross-referencing your draft against **BPPA's PPR 2025**, **NBR VDS Rules 2025 (amended Jul 2026)**, and **MoPA Transport Policy** surfaced **11 mandatory statutory rules** now engineered directly into the frontend mock service layer:

1. **PPR 2025 Rule 24 Procurement Strategy + Mandatory e-GP APP Publication:**
   - Under PPR 2025, every Procuring Entity (PE) must prepare a **Procurement Strategy (Rule 24)** alongside its APP and publish the APP on `eprocure.gov.bd`.
2. **PPR 2025 Abolition of `±10%` Cap → Abnormally Low Tender (ALT) Verification:**
   - PPR 2025 abolished the old PPR 2008 `±10%` price cap on OTM works. Instead, if a lowest evaluated bid is abnormally low relative to the sealed Official Cost Estimate, the TEC triggers a mandatory **ALT Price Breakdown & Justification** check (and optional increased Performance Security).
3. **PPR 2025 Rule 78(4) Minimum Advertisement Window & `60–150 Day` Tender Validity Guard:**
   - Enforces configurable minimum OTM advertisement durations by estimated value: `≤ BDT 1 Cr` → **10 days**, `1–5 Cr` → **14 days**, `5–30 Cr` → **21 days**, `> 30 Cr` → **28 days** (`7 days` for declared Disaster/Emergency; `24h–10 days` for RFQ).
   - Tracks the expanded PPR 2025 **60–150 day Tender Validity** countdown and blocks NOA issuance if validity has expired without formal extension.
4. **Advance Procurement Gate (Pre-Budget Preparation, No Pre-Budget NOA):**
   - Allows PEs to initiate APP/tendering ahead of fiscal budget approval (`isAdvanceProcurement: true`), while **hard-blocking NOA issuance** until Budget Module (Module 08) confirms fund availability.
5. **PPR 2025 LTM Thresholds, Rule 95 Reverse Auction & Beneficial Ownership Disclosure:**
   - Configurable LTM caps (e.g., Goods/Physical Services `≤ BDT 50 lakh`, Domestic Works `≤ BDT 5 crore`), Rule 95 Reverse Auction flag for standard goods, and mandatory **Beneficial Ownership Disclosure** attached to every Award Publication.
6. **Package Splitting Anti-Circumvention Detector:**
   - Automatically scans APP & Requisitions within the same FY for repeated identical/similar items whose combined value crosses the RFQ/LTM/Delegation threshold, flagging a **Splitting Alert** requiring written HOPE justification.
7. **NBR VDS (VAT Deduction at Source — SRO 182/2025 & Jul 2026 Amendment) + AIT Engine on Vendor Bills:**
   - Every Vendor Bill computes **Three-Way Match** (Contract × GRN/Measurement × Invoice) PLUS **VDS** (configurable schedule: Procurement Provider `10%`, Construction `10%`, ITES `5%`, Standard Service `15%`, Registered Start-up Exemption effective `1 July 2026`, Utility/Medicine trader exemptions) + **AIT (Source Tax)** + **LD** + **Retention** + **Mushak-6.6 VDS Certificate** & Treasury Challan ref!
8. **Sealed Cost Estimate & Pre-Opening Bid Secrecy Guard:**
   - Official Cost Estimate is strictly hidden from Requisitioners, Vendors, and general users; bid prices remain masked (`[SEALED UNTIL TOC OPENING]`) until `openingDateTime` passes and TOC records opening.
9. **MoPA Vehicle Monthly Fuel Ceiling & 20% Austerity Cap:**
   - Configurable monthly fuel rations per vehicle category: **General Admin Pool (`140 L` petrol/octane/diesel or `210 m³` CNG under 20% austerity cut)**, **Entitled Officers (`200 L` / `300 m³` + `15–30 L` starter)**, and **Field/UNO (`210–250 L`)**. Flags over-ceiling fuel requests and abnormal `km/L` mileage drops.
10. **Old Spare Parts Return-to-Store Gate (Vehicle & Equipment Repair):**
    - Blocks closing/paying a vehicle or equipment repair bill unless replaced old/unserviceable spare parts are logged as **Returned to Store** (standard Bangladesh government audit requirement).
11. **HRMIS Transfer Clearance Bridge (Module 07) & Treasury Deposit Gate on Auction Disposal:**
    - Generates an **Asset Custody Clearance Certificate** when an officer transfers or retires (bridging to Module 07 LPC); blocks marking an Auction Disposal `Completed` until Treasury Challan deposit proof (`Revenue Module 03` bridge) is uploaded.

---

## 2. Frontend-Only Architecture & Folder Structure

Strictly adheres to `FOLDER-STRUCTURE.md`. Zero backend calls, zero database drivers; all CRUD, PPR 2025 threshold/SLA checks, Three-Way Match + VDS/AIT math, Stock valuation, Asset depreciation, and Fuel ceiling checks run through `services/` backed by a Zustand `persist` store (`localStorage` key: `pakiza_gov360_procurement_v1`).

```text
src/
├── components/
│   ├── ui/                                  # shadcn/ui (New York, Slate)
│   ├── layout/
│   │   ├── ErpShell.tsx                     # 224px white Sidebar + 49px Top Bar (Officers ONLY)
│   │   └── VendorPortalShell.tsx            # Dedicated Vendor Portal Shell (/vendor/* — zero ERP menus)
│   └── shared/                              # Global Reusable Component System (Zero duplication)
│       ├── data-display/
│       │   ├── DataTable.tsx                # Sortable, zebra-striped, 2 light-blue icon actions + MoreVertical
│       │   ├── KpiCard.tsx                  # Stat card with trend pill & drilldown
│       │   ├── DetailHeader360.tsx          # Breadcrumb + Code + StatusPill + SlaBadge + Actions
│       │   ├── EntityTimeline.tsx           # Chronological Package / Custody / Verification timeline
│       │   ├── AuditTrailTable.tsx          # Immutable CRUD + Bid/Estimate Access Audit table
│       │   └── QrLabelCard.tsx              # NEW SHARED: Printable QR/Barcode tag (Assets, Files, Certs)
│       ├── forms/
│       │   ├── FilterBar.tsx                # h-8.5 rounded-lg inline filters + SearchInput + Export/Print
│       │   ├── AdvancedFilterCard.tsx       # h-9.5 rounded-xl collapsible filter card
│       │   ├── FormSectionCard.tsx          # h-10 rounded-xl bg-muted/20 text-xs font-bold fields
│       │   ├── FileUploaderZone.tsx         # Mock file uploader (PDF/JPG/XLSX metadata)
│       │   └── MaskedPiiField.tsx           # Masked Vendor Bank A/C & Sealed Estimate reveal with audit
│       ├── feedback/
│       │   ├── StatusPill.tsx               # Shared across all 10 modules
│       │   ├── SlaCountdownBadge.tsx        # Shared SLA timer (Rule 78(4), Validity, NOA, Security expiry)
│       │   ├── ApprovalChainStrip.tsx       # Shared DOFP approval chain (PE → HOPE → Ministry → CCGP)
│       │   ├── SensitivityBadge.tsx         # Shared Confidential / Sealed Estimate badge
│       │   └── ConfirmActionModal.tsx       # Reason-required modal for Cancel/LD Waive/Write-Off/Debar
│       └── charts/
│           └── GovChartCard.tsx             # Standardized Recharts wrapper
│
└── modules/
    └── procurement-asset/
        ├── module.config.ts                 # 11 Main Menus, 46 Officer entries, 13-Role RBAC matrix
        ├── routes.tsx                       # TanStack Router (/procurement/* & /vendor/*)
        ├── types/
        │   ├── procurement.types.ts         # AppPackage, Requisition, Estimate, Tender, Evaluation, Award, Complaint
        │   ├── contract.types.ts            # Contract, Milestone, Variation, VendorBill, VdsAitBreakdown, Security
        │   ├── store.types.ts               # StockItem, GrnRecord, StockVoucher, PhysicalCount
        │   ├── asset.types.ts               # Asset, CustodyTransfer, MaintenanceLog, Verification, DisposalAuction
        │   └── vehicle.types.ts             # Vehicle, TripLogEntry, FuelIssue, FuelCeilingRule, VendorProfile
        ├── store/
        │   ├── useProcurementStore.ts       # Zustand persist store (pakiza_gov360_procurement_v1)
        │   └── seedData.ts                  # Rich realistic BD Govt demo data (Goods, Works, Consultant, Store, Assets, Fleet)
        ├── services/
        │   ├── planningService.ts           # APP, Rule 24 Strategy, Requisition, Splitting Detector, Budget Check
        │   ├── tenderingService.ts          # Method/Rule 78(4) Guard, e-GP Sync, TOC, TEC/PEC, COI, Debarment, Award/NOA
        │   ├── contractBillingService.ts    # Contracts, Milestones, Variations, Three-Way Match, VDS/AIT, LD, Retention
        │   ├── storeService.ts              # GRN, Stock Ledger (FIFO/Weighted Avg), Issue/Transfer, Expiry, Physical Count
        │   ├── assetDisposalService.ts      # Asset Register, QR, Custody, Depreciation, Verification, Condemnation/Auction
        │   ├── fleetService.ts              # Vehicle Register, Log Book, MoPA Fuel Ceiling & Austerity Cap, Old Parts Gate
        │   └── reportSettingsService.ts     # 10 Govt Reports, PPR/DOFP/VDS Setup, Vendor Register, Audit Log
        ├── hooks/
        │   ├── useProcurementRole.ts        # 13-Role Demo Officer Switcher + Vendor Portal Persona
        │   ├── usePprRulesEngine.ts         # Live Rule 78(4) window, DOFP routing, Validity & LD calculator
        │   └── useVdsAitCalculator.ts       # NBR VDS (SRO 182/2025 + Jul 2026) & AIT deduction calculator
        ├── components/                      # Strictly Procurement/Asset widgets (composing shared/)
        │   ├── PackageProfileTabs.tsx       # 6-tab Package 360 (Overview, Docs/e-GP, Evaluation, Award/Contract, Bills, Audit)
        │   ├── AssetProfileTabs.tsx         # 5-tab Asset 360 (Overview/QR, Custody, Maintenance, Depreciation, Verification)
        │   ├── ThreeWayMatchPanel.tsx       # Visual Contract vs GRN/Measurement vs Invoice + VDS/AIT calculator
        │   ├── SplittingAlertBanner.tsx     # Anti-splitting warning banner
        │   └── MushakVdsCertificateView.tsx # Printable Mushak-6.6 VDS & Payment Advice view
        └── pages/                           # Strictly mirrors the 46 Officer entries + 7 Vendor Portal routes
            ├── dashboard/
            ├── my-desk/
            ├── planning/
            ├── tendering/
            ├── contracts/
            ├── store/
            ├── assets/
            ├── fleet/
            ├── disposal/
            ├── vendors/
            ├── reports-settings/
            └── vendor-portal/               # 7 Vendor Portal pages (/vendor/*)
```

---

## 3. Complete Navigation Architecture & Role Visibility Matrix

### 3.1 Officer ERP Sidebar (11 Main Menus — 46 Zero-Bloat Entries)

13 switchable ERP Roles: `PO` (Procurement Officer), `REQ` (Requisitioner), `TEC` (TEC/PEC Member), `HOPE` (HOPE/Approver), `CM` (Contract Manager/Engineer), `STORE` (Store Keeper), `ASSET` (Asset Officer), `CUST` (Custodian), `TRANS` (Transport Officer), `FIN` (Finance Officer), `LEGAL` (Legal Officer), `ADMIN` (Office Admin), `AUD` (Auditor).

| # | Main Menu | Sub Menu Entry (Route `/procurement/...`) | Visible Roles |
| :-: | :--- | :--- | :--- |
| 1 | **Dashboard** | Procurement & Asset Overview (`/procurement/dashboard`) | All 13 Roles (scoped) |
| 2 | **My Desk** | My Inbox & Follow-Ups (`/procurement/my-desk/inbox`) | All 13 Roles |
| 3 | | Awaiting My Approval (`/procurement/my-desk/approvals`) | HOPE, PO, FIN, CM |
| 4 | | My Requisitions & Custody (`/procurement/my-desk/personal`) | REQ, CUST, All Staff |
| 5 | | My Committees (TOC / TEC / PEC) (`/procurement/my-desk/committees`) | TEC, PO, HOPE |
| 6 | **Planning & Requisition** | APP & Procurement Strategy (Rule 24) (`/procurement/planning/app`) | PO, HOPE, FIN, ADMIN, AUD |
| 7 | | Purchase Requisitions (`/procurement/planning/requisitions`) | REQ, PO, STORE, HOPE |
| 8 | | Stock Check & Consolidation (`/procurement/planning/consolidation`) | PO, STORE |
| 9 | | Specification, BOQ & Cost Estimate (`/procurement/planning/estimate`) | PO, REQ, HOPE, AUD (Sealed) |
| 10 | | Budget & Commitment Check (`/procurement/planning/budget-check`) | PO, FIN, HOPE |
| 11 | **Tendering, Evaluation & Award** | Package Pipeline (All Packages) (`/procurement/tendering/packages`) | PO, HOPE, FIN, LEGAL, AUD |
| 12 | | e-GP Publication & Clarifications (`/procurement/tendering/egp-sync`) | PO, HOPE, AUD |
| 13 | | Opening (TOC) & Evaluation (TEC) (`/procurement/tendering/evaluation`) | TEC, PO, HOPE, AUD |
| 14 | | Award, NOA & Beneficial Ownership (`/procurement/tendering/award`) | PO, HOPE, FIN, LEGAL, AUD |
| 15 | | Consultant Selection (EOI / RFP / PEC) (`/procurement/tendering/consultant`) | PO, TEC, HOPE, AUD |
| 16 | | Bidder Complaints & Review Panel (`/procurement/tendering/complaints`) | LEGAL, HOPE, PO, AUD |
| 17 | **Contract Management** | Active Contracts & Milestones (`/procurement/contracts/active`) | CM, PO, FIN, HOPE, AUD |
| 18 | | Delivery, Measurement & Inspection (`/procurement/contracts/inspection`) | CM, STORE, REQ, PO |
| 19 | | Variations & Time Extensions (`/procurement/contracts/variations`) | CM, PO, HOPE, FIN, LEGAL |
| 20 | | Vendor Bills, 3-Way Match & VDS/AIT (`/procurement/contracts/bills`) | CM, FIN, HOPE, AUD |
| 21 | | Securities, Retention & LD Watch (`/procurement/contracts/securities`) | FIN, CM, PO, LEGAL, AUD |
| 22 | **Store & Inventory** | Goods Received Notes (GRN) (`/procurement/store/grn`) | STORE, CM, FIN, AUD |
| 23 | | Stock Ledger & Valuation (`/procurement/store/ledger`) | STORE, FIN, PO, AUD |
| 24 | | Issue, Return & Transfer (`/procurement/store/movements`) | STORE, REQ, AUD |
| 25 | | Reorder, Expiry & Dead Stock Watch (`/procurement/store/alerts`) | STORE, PO |
| 26 | | Physical Stock Count (`/procurement/store/physical-count`) | STORE, FIN, AUD, HOPE |
| 27 | **Fixed Assets & Custody** | Asset Register (QR & Book Value) (`/procurement/assets/register`) | ASSET, FIN, ADMIN, AUD |
| 28 | | Custody, Allocation & Handover (`/procurement/assets/custody`) | ASSET, CUST, REQ, AUD |
| 29 | | Maintenance & Repair Log (`/procurement/assets/maintenance`) | ASSET, CUST, FIN |
| 30 | | Annual Physical Verification (`/procurement/assets/verification`) | ASSET, FIN, AUD, HOPE |
| 31 | | Loss, Damage & Write-Off (`/procurement/assets/write-off`) | ASSET, LEGAL, HOPE, FIN, AUD |
| 32 | **Fleet, Fuel & Transport** | Vehicle Register & Compliance (`/procurement/fleet/vehicles`) | TRANS, ASSET, ADMIN, AUD |
| 33 | | Allocation, Drivers & Log Book (`/procurement/fleet/logbook`) | TRANS, CUST, AUD |
| 34 | | Fuel Issue & Monthly Ceiling (`/procurement/fleet/fuel`) | TRANS, FIN, HOPE, AUD |
| 35 | | Vehicle Maintenance & Old Parts (`/procurement/fleet/maintenance`) | TRANS, STORE, FIN |
| 36 | **Disposal & Auction** | Condemnation & Reserve Price (`/procurement/disposal/condemnation`) | ASSET, STORE, HOPE, FIN |
| 37 | | Auction Notice, Bidding & Award (`/procurement/disposal/auctions`) | PO, ASSET, HOPE, AUD |
| 38 | | Disposal Proceeds & Treasury Deposit (`/procurement/disposal/proceeds`) | FIN, ASSET, AUD |
| 39 | **Vendors & Debarment** | Vendor Register & Performance (`/procurement/vendors/register`) | PO, CM, FIN, LEGAL, AUD |
| 40 | | BPPA Debarment & Blacklist Check (`/procurement/vendors/debarment`) | PO, TEC, LEGAL, HOPE, AUD |
| 41 | **Reports & Settings** | Procurement & APP Reports (`/procurement/reports/procurement`) | PO, HOPE, ADMIN, AUD |
| 42 | | Contract, VDS/AIT & Payment Reports (`/procurement/reports/contracts`) | FIN, CM, HOPE, AUD |
| 43 | | Store, Asset, Fleet & Disposal Reports (`/procurement/reports/assets`) | STORE, ASSET, TRANS, AUD |
| 44 | | PPR Rules, Thresholds & DOFP Setup (`/procurement/settings/ppr-setup`) | ADMIN, PO, FIN |
| 45 | | Item, Asset Class & Committee Setup (`/procurement/settings/catalog-setup`) | ADMIN, ASSET, STORE |
| 46 | | Audit Trail & Bid-Access Log (`/procurement/settings/audit-log`) | ADMIN, AUD, LEGAL |

### 3.2 Vendor Portal (`/vendor/...` inside `VendorPortalShell`)

Vendors **never** enter `/procurement/*`. All 7 routes below render inside `VendorPortalShell`:

| # | Portal Route | Purpose & Strict Privacy Boundary |
| :-: | :--- | :--- |
| 1 | `/vendor/notices` | Public APP summary, Tender Invitations (linking to `eprocure.gov.bd`), Award Publications & Auction Notices |
| 2 | `/vendor/profile` | Own Trade Licence, TIN/BIN, Bank Info, Beneficial Ownership & Enlistment status (with expiry reminders) |
| 3 | `/vendor/contracts` | Own Active/Completed Contracts, Milestones, Variations & LD terms |
| 4 | `/vendor/deliveries` | Delivery Schedule, Challan upload, Inspection acceptance/rejection notes |
| 5 | `/vendor/bills` | Submitted Invoices, Three-Way Match status, VDS/AIT breakdown, Mushak-6.6 download & Payment status |
| 6 | `/vendor/securities` | Performance Security, Advance Guarantee & Retention Money release dates |
| 7 | `/vendor/complaints` | File formal PPR complaint (PE → HOPE → Review Panel) & view responses to official notices |

---

## 4. Key Page Functional & UI Specifications

### 4.1 Procurement & Asset Overview Dashboard (`/procurement/dashboard`)
- **Top Control Strip:** FY Selector (`FY 2026–27`), Domain Scope Pill (`All / Procurement / Contracts / Store & Assets / Fleet`), PPR Regime Badge (`PPR 2025 Active`), and `+ NEW APP PACKAGE` CTA.
- **6 Standardized `KpiCard`s:**
  1. **APP Execution Rate** (Packages & Value %, e.g., `64% · ৳ 48.2 Cr / ৳ 75.0 Cr`)
  2. **Median Procurement Cycle** (OTM `52d` · RFQ `8d` · Avg Bidders `7.8`)
  3. **Active Contracts & Overdue Deliveries** (e.g., `28 Active · 4 Delayed · LD Accrued`)
  4. **Pending Vendor Bills & Expiring Securities** (alerts 30d before BG/Retention expiry)
  5. **Store Alerts & Fixed Asset Book Value** (Reorder/Expiry items + Total Asset NBV)
  6. **Fleet Fuel Compliance** (Vehicles over MoPA monthly ceiling / expiring Fitness-Tax)
- **4 Recharts Cards (`GovChartCard`):**
  1. **APP Planned vs. Actual Execution by Quarter** (Grouped Bar)
  2. **Procurement Spend by Method** (Donut: OTM, LTM, RFQ, DPM, Framework, Consultant)
  3. **Official Estimate vs. Contract Award Savings** (Comparison Bar)
  4. **Fleet Fuel Consumption vs. MoPA Ceiling** (Horizontal Bar with red cap line)

### 4.2 Package 360 (`/procurement/tendering/packages/:id`)
Opened via the light-blue `Eye` button on any Package row. Uses `DetailHeader360`:
- **Sticky Header:** Package Code (`GD-2026-014`), Title, Method Pill (`OTM` / `LTM` / `RFQ` / `DPM` / `QCBS`), PPR Version (`PPR 2025`), e-GP Tender ID, `StatusPill`, `SlaCountdownBadge` (Tender Validity / NOA clock), `ApprovalChainStrip` (`PE → HOPE → Ministry → CCGP`), and Quick Actions.
- **6 Internal Tabs (Allowed per `ui-instruction.md` inside Detail 360):**
  1. **Overview & Strategy:** APP metadata, Rule 24 Strategy note, Budget Head & Commitment status, Splitting check status, Linked e-Office Nothi Ref.
  2. **Specification, BOQ & Estimate:** Itemized BOQ + **Sealed Cost Estimate** (masked for non-authorized roles with audit-logged reveal).
  3. **e-GP, Pre-Bid & Corrigendum:** Rule 78(4) minimum ad-days verification, Pre-Bid Q&A log, Corrigendum diff view.
  4. **TOC Opening & TEC/PEC Evaluation:** Compulsory **COI Declaration** status per member, BPPA Debarment verification, Responsiveness matrix, Technical/Financial scores, **ALT (Abnormally Low Tender)** check, and TEC Report.
  5. **Award, NOA & Contract:** Beneficial Ownership record, NOA date, Performance Security bank guarantee tracker, Signed Contract summary, and any Bidder Complaints.
  6. **Audit & Bid-Access Log:** Immutable log separating general edits from confidential **Estimate/Bid View Events**.

### 4.3 Vendor Bills, Three-Way Match & VDS/AIT (`/procurement/contracts/bills`)
- Clicking `Process Bill` opens **`ThreeWayMatchPanel`**:
  - **Column 1 (Contract):** Unit rate, quantity, remaining contract value.
  - **Column 2 (GRN / Engineer Measurement):** Verified accepted quantity & date (blocks billing if `qtyBilled > qtyAccepted`).
  - **Column 3 (Invoice & Statutory Deductions):** Auto-computes **Gross Bill**, **LD** (`daysLate × dailyRate%`, capped at max LD%), **Retention %**, **Advance Recovery**, **NBR VDS %** (per SRO 182/2025 + Jul 2026 Start-up Exemption toggle), and **AIT %** → **Net Payable**.
  - Approved bills unlock printable **`MushakVdsCertificateView`** (Mushak-6.6) and publish payment status to Vendor Portal.

---

## 5. Complete Form & Field Specification (All 22 Essential Forms)

All forms use **React Hook Form + Zod**, wrapped in `FormSectionCard`, with **`h-10 rounded-xl bg-muted/20 text-xs font-bold`** inputs. Every monetary field explicitly labels `(Excl. VAT/Tax)` vs `(Incl. VAT/Tax)`.

| # | Form Name | Exact Fields, Types & Zod Validation Rules |
| :-: | :--- | :--- |
| **1** | **APP Package & Rule 24 Strategy** | `fiscalYear` (req), `peOfficeId` (req), `packageCode` (req unique, e.g., `GD-01`), `packageName` (req), `category` (Goods/Works/Physical Services/Consultant), `pprRegime` (PPR 2025 / Legacy PPR 2008), `procurementStrategyNote` (req — Rule 24), `method` (OTM/LTM/RFQ/DPM/Two-Stage/Two-Envelope/Reverse Auction/Framework/QCBS/FBS/LCS/SSS/IC), `estimatedValue` (req `> 0`), `budgetHeadCode` (req), `fundSource` (Revenue/ADP-GoB/Project Aid/Own), `isAdvanceProcurement` (bool), `plannedDates` (Notice, Opening, NOA, Contract, Completion), `egpAppPublishedDate` (opt). |
| **2** | **Purchase Requisition & Consolidation** | `requestingUnitId` (req), `items[]` (`itemId`, `qty > 0`, `unit`, `neededByDate`, `justification`), `storeStockAvailable` (auto from Store), `consolidationGroupId` (opt), `splittingWarningAcknowledged` (req if anti-splitting triggers). |
| **3** | **Specification, BOQ & Official Cost Estimate** | `packageId` (req), `boqLines[]` (`itemDesc` — brand-neutral warning if brand name detected, `qty`, `unit`, `unitRateEstimate`, `rateBasis`: Market Survey/Prior Contract/PWD Rate Schedule), `sppEcoCriteria` (opt — Sustainable Public Procurement), `marketSurveyFiles` (req), `estimateCommitteeIds` (req), `vatPct` / `aitPct`, `totalEstimate` (auto — sealed). |
| **4** | **Method, STD & e-GP Publication** | `packageId` (req), `selectedMethod` (req — validated against PPR 2025 Schedule thresholds), `nonOtmJustification` (req if `method !== 'OTM'`), `stdTemplateCode` (e.g., `PG1/PG3/PW3/PS1`), `egpTenderId` (req on publish), `publishDate` (req), `submissionDeadline` (req — **Rule 78(4) min days enforced**: 10/14/21/28d), `tenderValidityDays` (req `60–150` per PPR 2025), `tenderSecurityAmount` (auto/req except RFQ). |
| **5** | **Pre-Bid Clarification & Corrigendum** | `packageId` (req), `type` (Clarification / Corrigendum / Time Extension), `referenceClause` (req), `previousText` (readonly), `revisedTextOrAnswer` (req), `newSubmissionDeadline` (opt `> old`), `hopeApprovalMemo` (req if deadline/spec changed). |
| **6** | **TOC Tender Opening Sheet** | `packageId` (req), `openingDateTime` (req `>= submissionDeadline`), `tocMembers[]` (req min 3), `submittedBids[]` (`vendorId`, `readOutPrice`, `tenderSecurityPresent`, `discountNote`), `lateOrWithdrawnNotes` (opt). |
| **7** | **TEC / PEC Evaluation & ALT Check** | `packageId` (req), `committeeMemberId` (req), `coiDeclarationSigned` (must be `true`), `bidsEvaluation[]` (`vendorId`, `debarmentCheckPassed` must be `true` to be Responsive, `responsivenessStatus`, `nonResponsiveReason`, `technicalScore`, `evaluatedPrice`, `isAbnormallyLow` auto-flagged if `< 80%` of estimate, `altJustificationAccepted`), `recommendedVendorId` (req), `tecReportFile` (req). |
| **8** | **Award Approval, NOA & Beneficial Ownership** | `packageId` (req), `recommendedVendorId` (readonly), `awardValue` (readonly), `approvingTier` (auto from DOFP: PE / HOPE / Ministry / CCGP), `budgetConfirmed` (must be `true` — blocks Advance Procurement NOA if false), `noaIssueDate` (req `<= validityExpiry`), `securityDueDate` (req), `beneficialOwners[]` (`name`, `nidOrPassport`, `ownershipPct` — PPR 2025 mandatory), `awardPublishedOnEgp` (bool). |
| **9** | **Bidder Complaint & Review Panel** | `packageId` (req), `complainantVendorId` (req), `stage` (PE / HOPE / BPPA Review Panel), `grounds` (req min 25 chars), `evidenceFile` (req), `pausesAwardProcess` (bool), `decision` (Upheld / Dismissed / Re-Evaluate), `decisionDate` & `orderMemo`. |
| **10** | **Consultant TOR, EOI & Negotiation** | `packageId` (req), `selectionMethod` (QCBS/FBS/LCS/QBS/SSS/IC), `torFile` (req), `techWeight` / `finWeight` (e.g., `80/20` sum `=== 100`), `shortlistedFirms[]` (max 6 per PPR), `keyPersonnelCvs[]` (verified), `negotiationMinutes` (req), `finalAgreedFee` (req). |
| **11** | **Contract & Security Registration** | `packageId` (req), `contractNo` (req unique), `vendorId` (readonly), `contractValue` (readonly), `signingDate` (req), `completionDate` (req `> signingDate`), `perfSecurityType` (Bank Guarantee/Pay Order), `perfSecurityAmount` & `expiryDate` (req), `retentionPct` (default 5–10%), `ldDailyRatePct` (default 0.05%) & `ldMaxPct` (default 10%), `defectLiabilityMonths` (num), `milestones[]` (`title`, `dueDate`, `amountPct`). |
| **12** | **Progress, Measurement & Variation** | `contractId` (req), `entryType` (Delivery / Work Measurement / Variation / Time Extension), `milestoneId` (opt), `boqCompletedQty` (num), `inspectionStatus` (Accepted/Partial/Rejected), `variationValueDelta` (num — checks DOFP % cap), `extendedCompletionDate` (opt), `justificationAndProof` (req). |
| **13** | **Vendor Bill, 3-Way Match & VDS/AIT** | `contractId` (req), `billType` (Running/Final/Advance/Retention Release), `linkedGrnOrMeasurementIds` (req — 3-Way Match), `grossClaimedAmount` (req), `daysDelayed` (auto), `ldDeduction` (auto; override requires HOPE approval + reason), `retentionDeduction` (auto), `vdsCategory` (select NBR Schedule: Procurement 10%/Works 10%/ITES 5%/Standard 15%/Startup Exempt), `vdsAmount` (auto), `aitPct` & `aitAmount` (auto), `netPayable` (auto), `mushak66No` (opt). |
| **14** | **Goods Received Note (GRN)** | `contractOrPoId` (req), `challanNo` & `challanDate` (req), `storeId` (req), `lines[]` (`itemId`, `orderedQty`, `receivedQty`, `acceptedQty <= receivedQty`, `rejectedQty`, `batchNo`, `expiryDate`, `isCapitalAsset` auto by Capitalization threshold), `inspectionCommitteeSigned` (must be `true`). |
| **15** | **Stock Issue, Return & Transfer** | `voucherType` (Issue to Unit / Return to Store / Inter-Office Transfer), `storeId` (req), `targetUnitOrStoreId` (req), `lines[]` (`itemId`, `availableStock` readonly, `qty <= availableStock`), `approvedBy` (req), `receiverAcknowledged` (must be `true`). |
| **16** | **Physical Stock Count** | `storeId` (req), `countDate` (req), `committeeIds` (req), `items[]` (`itemId`, `bookQty` readonly, `physicalQty`, `variance` auto), `varianceInvestigationRequired` (auto if any variance `!== 0`), `remarks`. |
| **17** | **Asset Registration & Custody Handover** | **Register:** `assetCode` (auto), `name` (req), `assetClassId` (req — pulls useful life & depreciation method), `purchaseCost` (`>= capitalizationLimit`), `purchaseDate`, `contractId`, `serialNo`, `locationRoom`, `custodianId` (req), `warrantyExpiry`. **Handover:** `assetId`, `fromCustodianId`, `toCustodianId`, `condition`, `handoverDate`, `hrmisTransferClearanceRef` (opt). |
| **18** | **Asset Verification, Maintenance & Write-Off** | `actionType` (Annual Verification / Repair Log / Loss-WriteOff), `assetId` (req), `physicalStatus` (Found-Good/Found-Damaged/Missing), `repairCost` & `vendorId` (if Repair), `warrantyCovered` (auto), `policeGdOrInquiryFile` (req if Missing/Write-Off), `hopeWriteOffApproval` (req to retire). |
| **19** | **Vehicle Register, Log Book & Fuel Issue** | **Log Book:** `vehicleId` (req), `driverId`, `tripDate`, `purpose`, `startOdometer` (auto from last trip), `endOdometer > startOdometer`, `userSigned`. **Fuel:** `vehicleId`, `fuelType` (Octane/Petrol/Diesel/CNG), `litersOrCubicM` (req — checked against **MoPA Monthly Ceiling + 20% Austerity Cap**), `overCeilingApprovalMemo` (req if exceeded), `oldPartsReturnedToStore` (must be `true` on Repair Bill). |
| **20** | **Condemnation, Auction & Treasury Deposit** | `assetOrStockIds[]` (req), `condemnationCommitteeReport` (req), `bookValueTotal` (auto), `reservePrice` (req `> 0`), `auctionDate` & `noticeFile` (req), `winningBidderName` & `winningBidAmount` (req — warning if `< reservePrice`), `treasuryChallanNo` & `depositReceiptFile` (req to close disposal). |
| **21** | **Vendor Register & BPPA Debarment** | `vendorName` (req), `entityType` (Proprietorship/Ltd/JV/Consultant), `tradeLicenceNo` & `expiry` (req), `tin` (req), `bin` (req), `bankDetails` (req masked), `beneficialOwners[]`, `isRegisteredStartup` (bool — VDS Rule 5 Jul 2026 exemption), `debarmentStatus` (Active/Debarred + BPPA ref & expiry). |
| **22** | **PPR 2025, DOFP, VDS & Fleet Setup (Admin)** | `activePprRegime` (PPR 2025 / 2008), `methodThresholds` (RFQ, LTM Goods/Works, OTM Ad Days `10/14/21/28`, Validity `60–150d`), `dofpTiers` (PE / HOPE / Ministry / CCGP limits), `vdsAitRateTable` (SRO 182/2025 + Jul 2026), `capitalizationThreshold` (BDT), `stockValuationMethod` (Weighted Avg / FIFO), `depreciationClasses[]`, `mopaFuelCeilings` (`140L/200L/230L` + `20%` austerity toggle). |

---

## 6. Core TypeScript Domain Models & Stateful Mock Service Invariants

### 6.1 Primary TypeScript Interfaces (`src/modules/procurement-asset/types/`)

```typescript
export type ProcurementMethod =
  | 'OTM' | 'LTM' | 'RFQ' | 'DPM' | 'TWO_STAGE' | 'ONE_STAGE_TWO_ENVELOPE'
  | 'REVERSE_AUCTION' | 'FRAMEWORK' | 'QCBS' | 'FBS' | 'LCS' | 'QBS' | 'SSS' | 'IC';

export type PackageStage =
  | 'APP_PLANNED' | 'REQUISITION_APPROVED' | 'DOCUMENT_READY' | 'PUBLISHED_EGP'
  | 'OPENED_TOC' | 'UNDER_EVALUATION' | 'AWARD_APPROVED' | 'NOA_ISSUED'
  | 'CONTRACT_SIGNED' | 'IN_EXECUTION' | 'COMPLETED' | 'CLOSED'
  | 'COMPLAINT_PAUSED' | 'CANCELLED_RETENDER';

export interface AppPackage {
  id: string;
  packageCode: string;               // e.g. GD-2026-014
  fiscalYear: string;                // 2026-27
  pprRegime: 'PPR_2025' | 'PPR_2008';
  title: string;
  category: 'GOODS' | 'WORKS' | 'PHYSICAL_SERVICES' | 'CONSULTANT';
  method: ProcurementMethod;
  strategyNoteRule24: string;
  estimatedCostExclVat: number;      // Masked from Vendors & general roles
  budgetHeadCode: string;
  budgetConfirmed: boolean;
  isAdvanceProcurement: boolean;     // Blocks NOA until budgetConfirmed === true
  egpTenderId?: string;
  publishDate?: string;
  submissionDeadline?: string;       // Validated against Rule 78(4)
  tenderValidityDays: number;        // 60..150 under PPR 2025
  stage: PackageStage;
  approvingTier: 'PE' | 'HOPE' | 'MINISTRY' | 'CCGP';
  splittingAlertFlag: boolean;
  eOfficeNothiRef?: string;
}
```

### 6.2 Mandatory Client-Side Mock Service Invariants

1. **Zero Self-Approval & Committee COI Lock:** `tenderingService.submitEvaluation()` blocks any TEC/PEC member who has not signed `coiDeclarationSigned: true`, and blocks marking any BPPA-debarred vendor as `Responsive`.
2. **Rule 78(4) & Advance Procurement Guards:** `tenderingService.publishTender()` enforces minimum advertisement days (`10/14/21/28` days based on estimated cost); `issueNoa()` throws an error if `isAdvanceProcurement && !budgetConfirmed` or if `today > validityExpiryDate`.
3. **Three-Way Match + VDS/AIT Enforcement:** `contractBillingService.submitBill()` rejects any invoice line where `billedQty > acceptedGrnQty` and auto-calculates LD, Retention, NBR VDS (with Jul 2026 Registered Start-up Exemption), and AIT.
4. **Old Spare Parts Return & MoPA Fuel Ceiling Guards:** `fleetService.issueFuel()` flags any request breaching the vehicle's monthly ceiling (`140L/200L/230L` adjusted by austerity toggle) unless an `overCeilingApprovalMemo` is attached; `completeVehicleRepair()` requires `oldPartsReturnedToStore: true`.
5. **Auction Treasury Deposit Closure Gate:** `assetDisposalService.closeDisposal()` blocks removing condemned assets from the Asset Register until `treasuryChallanNo` + deposit receipt are logged.
6. **Rich Bilingual Seed Data (`seedData.ts`):** Pre-seed **10 APP Packages** (Goods OTM, Works OTM with ALT check, RFQ with Splitting Warning, Consultant QCBS, Advance Procurement package, Framework Agreement), **6 Active Contracts** (1 delayed with LD, 1 with expiring Performance Security), **15 Store Stock Items** (2 below Reorder Level, 1 near Expiry), **20 Fixed Assets** (with QR codes & depreciation schedules), **6 Government Vehicles** (1 exceeding MoPA 140L ceiling, 1 with expiring Fitness), **2 Condemnation/Auction Cases**, and **8 Vendors** (1 Debarred on BPPA list, 1 Registered Start-up exempt from VDS).

---

## 7. Google Antigravity IDE 6-Phase Execution Plan

Build sequentially in Google Antigravity IDE. Each phase must pass `tsc --noEmit` (zero errors) before starting the next.

| Phase | Build Scope | Verification Gate |
| :-: | :--- | :--- |
| **Phase 1: Foundation, Shared QR Card & Seed** | Promote `QrLabelCard.tsx` to `src/components/shared/data-display/`. Create `src/modules/procurement-asset/types/*`, `module.config.ts` (46 entries + 13-Role RBAC), `useProcurementStore.ts` (`pakiza_gov360_procurement_v1`), and bilingual `seedData.ts`. | `tsc --noEmit` passes; Sidebar renders all 11 groups at `224px`; 13-Role Switcher dynamically filters menus. |
| **Phase 2: PPR 2025, VDS/AIT & Fleet Engines** | Implement all 7 mock services + `usePprRulesEngine.ts` (Rule 78(4), Validity `60–150d`, DOFP routing, Splitting detector, LD) + `useVdsAitCalculator.ts` (NBR VDS 2025/2026 + AIT) + MoPA Fuel Ceiling guard. | Smoke test confirms Rule 78(4) block, Advance Procurement NOA block, Three-Way Match block, VDS/AIT math, and `localStorage` persistence. |
| **Phase 3: Dashboard, My Desk, Planning & Package 360** | Build Overview Dashboard (6 KPIs + 4 Recharts), 4 My Desk pages, 5 Planning/Requisition pages (Forms 1–3 + Splitting banner), and `PackageProfile360` (6 tabs with Sealed Estimate masking). | APP → Requisition → Stock Check → Sealed Estimate flow verified; Audit Log records Estimate reveal events. |
| **Phase 4: Tendering, Evaluation, Award & Contracts** | Build 6 Tendering/Consultant/Complaint pages (Forms 4–10 + COI/Debarment/ALT checks) and 5 Contract/Billing pages (Forms 11–13 + `ThreeWayMatchPanel` + printable `MushakVdsCertificateView`). | End-to-end OTM + Consultant QCBS + Three-Way Match Bill with VDS/AIT & Mushak-6.6 verified. |
| **Phase 5: Store, Fixed Assets, Fleet & Disposal** | Build 5 Store pages (Forms 14–16), 5 Asset pages (`AssetProfile360` + `QrLabelCard`, Forms 17–18), 4 Fleet pages (Form 19 + MoPA Fuel Ceiling & Old Parts gate), and 3 Disposal/Auction pages (Form 20 + Treasury Deposit gate). | GRN auto-capitalizes items `>= threshold` into Asset Register; Fuel ceiling & Auction Treasury Deposit gates verified. |
| **Phase 6: Vendors, Reports, Settings & Vendor Portal** | Build 2 Vendor/Debarment pages (Form 21), 6 Reports & Settings pages (Form 22 + Audit Log), and all 7 `/vendor/*` routes inside `VendorPortalShell`. | Vendor Portal shows own Contracts/Bills/Mushak-6.6 with zero ERP leaks or other bidders' data; full EN/BN toggle verified. |
