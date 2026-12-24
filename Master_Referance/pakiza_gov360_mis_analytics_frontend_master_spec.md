# Pakiza Gov360 ERP — Module 10: Universal MIS & Analytics Dashboard
## Frontend-Only Master Engineering Specification (Antigravity Ready)

**Product:** Pakiza Gov360 ERP (Universal Bangladesh Government Sector ERP)  
**Module:** Module 10 — MIS & Analytics Dashboard (`mis-analytics`)  
**Scope:** Strictly **Frontend-Only** (Zero Backend, Zero Database — Stateful `localStorage` Mock Analytics & Aggregation Layer)  
**Universality:** Configurable for **any** Bangladesh Ministry, Division, Directorate (অধিদপ্তর), City Corporation, Autonomous Body, or Public University — **Read-Only Analytical Overlay** over Modules 01–09 (never mutates operational source records)  
**Target IDE:** Google Antigravity IDE  
**UI Design System Authority:** `ui-instruction.md` (HRIS Screenshot Final — Supersedes Draft Conflicts)  
**Architecture Authority:** `FOLDER-STRUCTURE.md` (Strict Module Isolation + `src/components/shared/`)  
**Default Language:** English (`en`) with live Bangla (`bn`) i18n toggle  

---

## 1. Ruthless Audit of `10-mis-analytics-dashboard.md` & Bangladesh Statutory Gap Analysis

### 1.1 UI Standard & Component Deduplication Fixes

Auditing `10-mis-analytics-dashboard.md` against `ui-instruction.md`, `FOLDER-STRUCTURE.md`, and finalized Modules 01, 02, 04, 05, 07, and 09 resolves **3 structural conflicts**:

| Audit Area | Draft Spec (`10-mis-analytics-dashboard.md`) | Locked Master Standard (`ui-instruction.md` / `FOLDER-STRUCTURE.md`) | Resolution Applied |
| :--- | :--- | :--- | :--- |
| **Officer Sidebar Width** | States `Sidebar 260px` | **`w-64` (`224px` at `html { font-size: 14px }`)**, white background, right border | **`ui-instruction.md` wins.** Locked to `224px` across all 10 modules. |
| **Form & Filter Field Radius** | States `Field Radius Rounded-Lg` | Form Fields **`h-10 rounded-xl bg-muted/20 text-xs font-bold`**; Filter Bar **`h-8.5 rounded-lg`**; Advanced Filters **`h-9.5 rounded-xl`** | **`ui-instruction.md` wins.** Strict split enforced across all analytics filters and forms. |
| **Duplicated Dashboard Components** | Lists local `components/dashboard/KpiCard, TrafficLight, TrendChart` | `KpiCard`, `GovChartCard`, `DataTable`, `FilterBar`, `StatusPill`, `ApprovalChainStrip`, `SensitivityBadge`, and `AuditTrailTable` already exist in `src/components/shared/` | **Deduplicated.** Reuse existing shared cards/charts directly. Promote **`TrafficLightBadge`** (`Green / Amber / Red / Grey-NoData`) and **`DataFreshnessPill`** to `src/components/shared/feedback/`. |

---

### 1.2 Eliminating Menu Bloat (71 Fragmented Entries → 37 Razor-Sharp Entries)

Your draft split individual charts into **71 separate pages** (e.g., 28 separate single-metric pages just to view the 9 operational modules, plus 10 split pages for KPI Catalogue & Data Quality). In a real Ministry MIS, executives want **unified, drillable analytical workspaces**, not 71 fragmented menus. We cut **34 redundant/fragmented entries** while preserving 100% of analytical power and adding **2 high-impact statutory pages**:

| Fragmented Draft Menus Cut / Merged | Consolidated Into (Clean Unified Workspace) | Why This Is Better |
| :--- | :--- | :--- |
| `Executive Brief` + `Meeting Brief Pack` (2 pages) | **`Executive Brief & Meeting Pack`** (1 A4 print-ready pack builder) | Same workflow: generating the Secretary's meeting brief with prior action items. |
| `Inbox` + `My KPIs` + `My Alerts` (3 pages) | **`My KPIs & Alerts`** (1 focal-point workbench) | Focal points respond to alerts and red KPIs in one place. |
| `Strategic Plan` + `Annual Performance Plan` (2 pages) | **`3-Year Strategic & Annual Plan`** (GPMS 2026 + APA toggle) | Under GPMS, Annual Plans cascade directly from the 3-Year Strategic Plan. |
| `Quarterly Review` + `Evidence & Verification` (2 pages) | **`Quarterly Review & Evidence`** (1 gated workflow) | Progress cannot be verified without attached evidence on the same screen. |
| 28 separate pages across `Service Delivery (6)`, `Office & File (5)`, `Finance & Procurement (6)`, `HR (5)`, `Land/Licensing/Grievance (6)` | **9 Deep Module Scorecards** (1 dedicated drill-down dashboard per ERP module: e-Office, Citizen Services, Land, Licensing, Grievance, Revenue, Budget & ADP, Procurement & Asset, HRMIS) | Cuts 19 redundant single-chart pages; each module scorecard holds its KPIs, charts, bottlenecks, and record drill-down cleanly. |
| `KPI Catalogue` + `Indicator Definitions` + `Target Setup` + `Benchmarks` (4 pages) | **`KPI Dictionary & Targets`** (1 versioned catalogue with target/benchmark drawers) | Eliminates jumping across 4 screens to configure one indicator. |
| `Data Freshness` + `Completeness` + `Validation Issues` (3 pages) | **`Freshness, Completeness & Issues`** (1 Data Quality Command Center) | All 3 are facets of data health for the exact same sources/offices. |
| `Access & Export Audit` (Data Quality) + `Audit Log` (Settings) | Single **`Access & Export Audit Trail`** | Eliminates duplicate audit logs. |

---

### 1.3 10 Critical Bangladesh Government MIS & Statistical Standards Added

Cross-referencing your draft against live Bangladesh Cabinet Division, IMED, BBS, and Open Data standards surfaced **10 essential executive and compliance capabilities**:

1. **GPMS 2026 (Governance Performance Monitoring System) + Legacy APA Dual-Mode:**
   - Verified from Cabinet Division's October 2025 / 2026 rollout: GPMS replaces the 1-year APA with a **3-to-5 Year Strategic Plan**, **Annual Performance Plan**, **Outcome/Quality-focused Indicators** (not just output counts), and **Strategic Performance Report**. The spec supports both **GPMS (default)** and **APA (legacy comparison)** via configurable framework settings.
2. **Cabinet Division's Five Accountability Tools (সুশাসনের ৫টি জবাবদিহিমূলক উপকরণ) Dedicated Scorecard:**
   - Every Bangladesh Ministry, Directorate, and Agency is audited on 5 mandatory governance tools: **(1) Citizen's Charter (সেবা প্রদান প্রতিশ্রুতি)**, **(2) GRS (অভিযোগ প্রতিকার ব্যবস্থা)**, **(3) NIS / Integrity Strategy (শুদ্ধাচার)**, **(4) RTI Proactive Disclosure (স্বপ্রণোদিত তথ্য প্রকাশ নির্দেশিকা, ২০১৮)**, and **(5) e-Governance & Innovation**. Added as a dedicated executive scorecard page.
3. **IMED ADP Monthly Review Standard (Physical Progress % vs. Financial Progress %):**
   - Verified against `imed.gov.bd` monthly ADP reviews: Bangladesh Ministries evaluate every development project on **Physical Progress % vs. Financial Progress %**, **GoB vs. Project Aid (PA)** utilization, **RADP (Revised ADP)** variance, and **Slow-Moving / Red-Flagged Projects**. Built directly into `Budget, ADP & IMED Progress`.
4. **Statistical Honesty Engine (Median + Mean + P90 + Denominator + Stale Grey Rule):**
   - Every duration KPI (File Disposal, Service SLA, Grievance Resolution) displays **Median**, **Mean**, **Oldest Pending Item**, and **Exact Denominator (`n = ...`)** side-by-side so extreme outliers cannot hide behind averages.
   - **Zero vs. Missing Separation:** Offices that have not submitted data render as **`Grey — No Data Reported`** (never `0` and never `Green`).
5. **Statistical Disclosure Control (Small-Cell Suppression `< 5`):**
   - Prevents re-identification of citizens or officers in disaggregated charts/tables and Open Data exports: whenever a demographic or unit cell has `count > 0 && count < 5`, the UI and CSV export automatically suppress the cell as `< 5 (Suppressed)`.
6. **Mandatory Red-KPI Exception Explanation & Meeting Action Loop:**
   - A Red KPI cannot be cleared or marked "Reviewed" in a Monthly Coordination Meeting until the assigned Module Focal Point submits a **Root-Cause Explanation**, **Corrective Action**, and **Target Recovery Date** — which automatically spawns a tracked **Follow-Up Action** (bridged to e-Office).
7. **Zero-Dependency Interactive Bangladesh GIS Choropleth (8 Divisions / 64 Districts):**
   - Frontend-only lightweight **SVG/GeoJSON Choropleth Map** (zero Google Maps/Mapbox API keys or external map billing required!) with color-blind-safe legend, distinct `Grey (No Data)` hatch pattern, click-to-drill-down to District/Upazila offices, and a **paired accessible data table** alongside the map.
8. **Cross-System Reconciliation Engine (Gov360 vs. National Systems):**
   - Side-by-side reconciliation ledger comparing Gov360 internal totals against imported summary figures from **iBAS++** (Budget/Payroll), **e-GP / PROMIS** (Procurement), **GEMS** (HR/Vacancy), **D-Nothi** (File Pendency), and **GRS** (Grievances) — highlighting variance % and requiring written resolution before Secretary review.
9. **`data.gov.bd` Open Government Data (OGD) Publishing Standard:**
   - Structured metadata schema matching Bangladesh Open Data Portal (`Topic`, `Publisher`, `Tags`, `Geographic Granularity`, `Update Frequency`, `License`, `Methodology Note`) with mandatory **PII Scan & Small-Cell Check** and multi-step approval before publishing to `/public/mis/open-data` (CSV + JSON download).
10. **Bangladesh Fiscal Year (`July 1 – June 30`) & Lakh/Crore Number Formatting Engine:**
    - Native toggle between **BDT Lakh/Crore (`৳ ৪৫.২০ কোটি`)** and standard numeric formatting, plus FY quarters (`Q1: Jul–Sep`, `Q2: Oct–Dec`, `Q3: Jan–Mar`, `Q4: Apr–Jun`) across all charts, filters, and reports.

---

## 2. Frontend-Only Architecture & Folder Structure

Strictly adheres to `FOLDER-STRUCTURE.md`. Module 10 is a **read-only analytical layer** over Modules 01–09 (reading aggregated mock snapshots via its own `services/`, never importing directly from other modules' internals). Persisted state lives in `localStorage` (`pakiza_gov360_mis_v1`).

```text
src/
├── components/
│   ├── ui/                                  # shadcn/ui (New York, Slate)
│   ├── layout/
│   │   ├── ErpShell.tsx                     # 224px white Sidebar + 49px Top Bar (Officers ONLY)
│   │   └── PublicOpenDataShell.tsx          # Public Summary & Open Data Shell (/public/mis/* — zero ERP menus)
│   └── shared/                              # Global Reusable Component System (Zero duplication)
│       ├── data-display/
│       │   ├── DataTable.tsx                # Sortable, zebra-striped, 2 light-blue icon actions + MoreVertical
│       │   ├── KpiCard.tsx                  # Stat card with trend, denominator, TrafficLight & click drilldown
│       │   ├── DetailHeader360.tsx          # Breadcrumb + Code + TrafficLight + DataFreshness + Actions
│       │   └── AuditTrailTable.tsx          # Immutable access, definition-version & export audit table
│       ├── forms/
│       │   ├── FilterBar.tsx                # h-8.5 rounded-lg inline filters (FY, Quarter, Office, Search)
│       │   ├── AdvancedFilterCard.tsx       # h-9.5 rounded-xl collapsible filter card
│       │   └── FormSectionCard.tsx          # h-10 rounded-xl bg-muted/20 text-xs font-bold fields
│       ├── feedback/
│       │   ├── StatusPill.tsx               # Shared across all 10 modules
│       │   ├── ApprovalChainStrip.tsx       # Shared approval chain strip
│       │   ├── SensitivityBadge.tsx         # Shared Public / Internal / Confidential classification badge
│       │   ├── TrafficLightBadge.tsx        # NEW SHARED: Green / Amber / Red / Grey (Stale/No Data)
│       │   └── DataFreshnessPill.tsx        # NEW SHARED: Live / Fresh / Stale (>24h) / Missing
│       └── charts/
│           └── GovChartCard.tsx             # Standardized Recharts wrapper (Bar, Line, Area, Donut, Funnel, Heatmap)
│
└── modules/
    └── mis-analytics/
        ├── module.config.ts                 # 9 Main Menus, 37 Officer entries, 10-Role RBAC matrix
        ├── routes.tsx                       # TanStack Router (/mis/* & /public/mis/*)
        ├── types/
        │   ├── kpi.types.ts                 # KpiDefinition, KpiSnapshot, Target, Benchmark, ExceptionExplanation
        │   ├── performance.types.ts         # StrategicPlan, AnnualPlan, FiveAccountabilityTool, EvidenceItem
        │   ├── analytics.types.ts           # ModuleAnalyticsSummary, DrilldownRecord, GisRegionMetric
        │   ├── report.types.ts              # ReportDefinition, ScheduledReport, MeetingBriefPack, SubmissionItem
        │   └── governance.types.ts          # DataSource, QualityIssue, ReconciliationItem, OpenDataDataset, AlertRule
        ├── store/
        │   ├── useMisStore.ts               # Zustand persist store (pakiza_gov360_mis_v1)
        │   └── seedData.ts                  # Rich cross-module BD Govt mock analytics (FY 2026–27, 8 Divisions, 64 Districts)
        ├── services/
        │   ├── executiveService.ts          # Overview, Red Exceptions, Meeting Brief Pack, Follow-Up Actions
        │   ├── performanceService.ts        # GPMS/APA Plans, Weighted 100-pt Scorecard, 5 Accountability Tools, Evidence
        │   ├── domainAnalyticsService.ts    # Aggregations & Drilldown drawers for all 9 ERP modules + Cross-Module queries
        │   ├── gisService.ts                # Division/District/Upazila Choropleth & Office Ranking (Zero vs Missing)
        │   ├── reportBuilderService.ts      # Custom Report Builder, Scheduled Reports, CSV/JSON/Print Export + Audit
        │   ├── governanceService.ts         # KPI Dictionary Versioning, Data Quality, Reconciliation, Open Data, Alerts
        │   └── publicSummaryService.ts      # Approved Public Summary & Small-Cell Suppressed Open Data feeds
        ├── hooks/
        │   ├── useMisRole.ts                # 10-Role Demo Switcher (Executive, Planning, Analyst, Steward, etc.)
        │   ├── useStatEngine.ts             # Median, Mean, P90, FY Quarter, BDT Lakh/Crore & Small-Cell (<5) utils
        │   └── useHierarchyDrilldown.ts     # Stateful Ministry → Directorate → Division → District → Office breadcrumb
        ├── components/                      # Strictly MIS-domain widgets (composing shared/)
        │   ├── BangladeshChoroplethMap.tsx  # Zero-dependency SVG Choropleth (8 Divisions / 64 Districts + Legend)
        │   ├── DrilldownRecordDrawer.tsx    # Click any KPI/Chart number → inspect underlying module records
        │   ├── KpiDefinitionModal.tsx       # One-click Formula, Source, Owner, Version & Limitations inspector
        │   ├── MeetingBriefPrintView.tsx    # A4 Executive Brief Pack print layout with timestamps & watermarks
        │   └── ReportBuilderCanvas.tsx      # Drag/select KPI + Dimension + Chart live preview builder
        └── pages/                           # Strictly mirrors the 37 Officer entries + 6 Public Summary routes
            ├── executive/
            ├── my-desk/
            ├── performance/
            ├── analytics/                   # 9 deep cross-module analytical scorecards
            ├── gis/
            ├── reports/
            ├── governance/
            ├── settings/
            └── public/                      # 6 Public Summary & Open Data pages (/public/mis/*)
```

---

## 3. Complete Navigation Architecture & Role Visibility Matrix

### 3.1 Officer ERP Sidebar (9 Main Menus — 37 Zero-Bloat Entries)

10 switchable ERP Roles: `EXEC` (Secretary/Head), `PLAN` (Planning/GPMS Officer), `ANALYST` (MIS Analyst), `FOCAL` (Module Focal Point), `FIELD` (Field Office Manager), `STEWARD` (Data Steward), `APPROVER` (Approval Chain), `DESK` (Helpdesk), `ADMIN` (Office Admin), `AUD` (Auditor).

| # | Main Menu | Sub Menu Entry (Route `/mis/...`) | Visible Roles |
| :-: | :--- | :--- | :--- |
| 1 | **Executive Command** | Ministry Overview (`/mis/executive/overview`) | All 10 Roles (scoped) |
| 2 | | Exceptions & Red KPIs (`/mis/executive/exceptions`) | EXEC, PLAN, ANALYST, FOCAL, APPROVER |
| 3 | | Executive Brief & Meeting Pack (`/mis/executive/meeting-pack`) | EXEC, PLAN, ANALYST, APPROVER |
| 4 | | Public Summary Preview (`/mis/executive/public-preview`) | EXEC, STEWARD, APPROVER, ANALYST |
| 5 | **My Desk** | My KPIs & Alerts (`/mis/my-desk/kpis-alerts`) | All 10 Roles |
| 6 | | Follow-Up Actions (`/mis/my-desk/actions`) | EXEC, PLAN, FOCAL, FIELD, APPROVER |
| 7 | | My Saved Reports (`/mis/my-desk/reports`) | All 10 Roles |
| 8 | **Performance & GPMS** | 3-Year Strategic & Annual Plan (`/mis/performance/plans`) | EXEC, PLAN, APPROVER, AUD |
| 9 | | KPI Scorecard & Weighting (`/mis/performance/scorecard`) | EXEC, PLAN, ANALYST, FOCAL, AUD |
| 10 | | Five Accountability Tools (`/mis/performance/accountability-tools`) | EXEC, PLAN, FOCAL, APPROVER, AUD |
| 11 | | Quarterly Review & Evidence (`/mis/performance/quarterly-review`) | EXEC, PLAN, FOCAL, APPROVER, AUD |
| 12 | | Strategic Performance Report (`/mis/performance/report`) | EXEC, PLAN, APPROVER, AUD |
| 13 | **Operations & Citizen Analytics** | e-Office & File Pendency (`/mis/analytics/e-office`) | EXEC, ANALYST, FOCAL, FIELD, AUD |
| 14 | | Citizen Services & Charter SLA (`/mis/analytics/citizen-services`) | EXEC, ANALYST, FOCAL, FIELD, AUD |
| 15 | | Land & Property Portfolio (`/mis/analytics/land-property`) | EXEC, ANALYST, FOCAL, AUD |
| 16 | | Licensing & Enforcement (`/mis/analytics/licensing`) | EXEC, ANALYST, FOCAL, FIELD, AUD |
| 17 | | Grievance & GRS Root Cause (`/mis/analytics/grievance`) | EXEC, ANALYST, FOCAL, FIELD, AUD |
| 18 | **Finance, HR & Asset Analytics** | Revenue & Collection (`/mis/analytics/revenue`) | EXEC, ANALYST, FOCAL, AUD |
| 19 | | Budget, ADP & IMED Progress (`/mis/analytics/budget-adp`) | EXEC, PLAN, ANALYST, FOCAL, AUD |
| 20 | | Procurement & Asset Cycle (`/mis/analytics/procurement-asset`) | EXEC, ANALYST, FOCAL, AUD |
| 21 | | HRMIS, Vacancy & Payroll (`/mis/analytics/hrmis`) | EXEC, ANALYST, FOCAL, AUD |
| 22 | **GIS & Field Performance** | National & District Choropleth Map (`/mis/gis/map`) | EXEC, PLAN, ANALYST, FIELD, AUD |
| 23 | | Division, District & Office Ranking (`/mis/gis/hierarchy`) | EXEC, PLAN, ANALYST, FIELD, AUD |
| 24 | | Field Visits & Coverage (`/mis/gis/coverage`) | EXEC, ANALYST, FIELD, AUD |
| 25 | **Reports & Builder** | Report Catalogue & Export (`/mis/reports/catalogue`) | All 10 Roles (classification-gated) |
| 26 | | Custom Report Builder (`/mis/reports/builder`) | ANALYST, PLAN, STEWARD, ADMIN |
| 27 | | Scheduled Reports (`/mis/reports/scheduled`) | ANALYST, PLAN, ADMIN, EXEC |
| 28 | | External Submission Tracker (`/mis/reports/submissions`) | PLAN, STEWARD, EXEC, APPROVER, AUD |
| 29 | **KPI & Data Governance** | KPI Dictionary & Targets (`/mis/governance/kpi-catalogue`) | ANALYST, PLAN, STEWARD, ADMIN, AUD |
| 30 | | Data Source Register (`/mis/governance/sources`) | STEWARD, ANALYST, ADMIN, AUD |
| 31 | | Freshness, Completeness & Issues (`/mis/governance/quality`) | STEWARD, ANALYST, FOCAL, ADMIN, AUD |
| 32 | | Cross-System Reconciliation (`/mis/governance/reconciliation`) | STEWARD, ANALYST, EXEC, AUD |
| 33 | | Access & Export Audit Trail (`/mis/governance/audit`) | ADMIN, AUD, STEWARD |
| 34 | **Alerts, Open Data & Settings** | Alert Rules & Escalations (`/mis/settings/alerts`) | ADMIN, ANALYST, PLAN |
| 35 | | Open Data Publishing (data.gov.bd) (`/mis/settings/open-data`) | STEWARD, APPROVER, ADMIN, AUD |
| 36 | | Dashboard Layout & Hierarchy (`/mis/settings/layout-hierarchy`) | ADMIN, EXEC, ANALYST |
| 37 | | Analytics Roles & Classification (`/mis/settings/roles`) | ADMIN |

### 3.2 Public Summary & Open Data Portal (`/public/mis/...` inside `PublicOpenDataShell`)

Citizens **never** access `/mis/*`. Only approved, PII-free, small-cell-suppressed (`>= 5`) summary datasets appear here:

| # | Public Route | Purpose & Safeguards |
| :-: | :--- | :--- |
| 1 | `/public/mis/service-performance` | Public Citizen Charter Promised vs. Actual Median delivery times across services |
| 2 | `/public/mis/accountability` | Ministry's Five Accountability Tools & GPMS/APA public progress summary |
| 3 | `/public/mis/budget-projects` | Aggregated Budget execution & ADP Physical vs. Financial progress summary |
| 4 | `/public/mis/grievance-summary` | Aggregated GRS disposal rate, median resolution time & CSAT score (zero officer names) |
| 5 | `/public/mis/open-data` | Searchable `data.gov.bd`-compatible catalog with one-click CSV & JSON download + metadata |
| 6 | `/public/mis/methodology` | Plain-language Data Dictionary explaining formulas, update frequency & known limitations |

---

## 4. Key Page Functional & UI Specifications

### 4.1 Ministry Overview (`/mis/executive/overview`)
- **Top Control Strip:** FY Selector (`FY 2026–27` / `FY 2025–26`), Quarter/Month filter, Hierarchy Breadcrumb (`Ministry HQ` → drillable to Directorate/Division/District), `DataFreshnessPill` (`8/9 Sources Fresh · 1 Stale`), BDT Format toggle (`Lakh/Crore` vs `Numeric`), and `+ CREATE BRIEF PACK` CTA.
- **Top 5–6 Executive `KpiCard`s (strictly following dashboard restraint):**
  1. **Citizen Charter Compliance** (e.g., `84.2%` · Median `4.5d` vs Promised `7d` · `n = 14,280`)
  2. **e-Office File Pendency (>15d Overdue)** (e.g., `186 Files` · Median Disposal `3.2d`)
  3. **Budget Execution & ADP Progress** (e.g., `Fin: 41.8%` · `Phys: 46.2%` · `৳ 1,240.5 Cr`)
  4. **Grievance Disposal Rate (Within SLA)** (e.g., `89.4%` · Median `14d` · `CSAT 4.2/5`)
  5. **GPMS / APA Weighted Score** (e.g., `78.6 / 100` · `4 Red KPIs`)
  6. **Data Quality & Reporting Health** (e.g., `92% Offices Reported` · `5 Missing`)
- **Interactive Drill-Down:** Clicking any KPI number or chart bar opens `DrilldownRecordDrawer` showing the exact underlying list (with source module badge & "Open in Source Module" deep link), preserving filter state on close.
- **Red Exceptions Strip:** Immediate table of Red KPIs showing `TrafficLightBadge`, `Owner`, `Explanation Status` (`Submitted` vs `Overdue`), and 2 light-blue icon buttons (`Eye` Inspect KPI Definition/Trend, `MessageSquare` Submit/Review Explanation).

### 4.2 Five Accountability Tools Scorecard (`/mis/performance/accountability-tools`)
- Dedicated Cabinet Division compliance tracker showing live weighted scores & evidence status for all 5 mandatory pillars:
  1. **Citizen's Charter** (Services published, actual vs. promised SLA, monitoring committee meetings)
  2. **Grievance Redress System (GRS)** (GRO/Appellate appointed, monthly disposal %, appeal rate)
  3. **National Integrity Strategy (NIS)** (Quarterly meetings, asset declaration compliance %, ethics training)
  4. **RTI Proactive Disclosure** (Designated Officer updated, 20d/24h disposal %, proactive disclosures)
  5. **e-Governance & Innovation** (e-Nothi adoption %, digitized services, innovation pilots)

### 4.3 Budget, ADP & IMED Progress (`/mis/analytics/budget-adp`)
- **Dual-Axis IMED Chart:** Project-by-project **Physical Progress % vs. Financial Progress %** comparison bar chart (immediately flags projects where financial spending outpaces physical completion or vice versa!).
- **GoB vs. Project Aid (PA) Utilization** + **Audit Objections Aging Table** + **iBAS++ Reconciliation Status Banner**.

### 4.4 National & District Choropleth Map (`/mis/gis/map`)
- **Left (65%):** Zero-dependency interactive SVG **Bangladesh Choropleth Map** (toggle `8 Divisions` or `64 Districts`) driven by any selected KPI (`Charter Compliance`, `Grievance Disposal`, `Vacancy Rate`, `ADP Progress`). Uses distinct color bands + **`Grey Hatched = No Data Reported`**.
- **Right (35%):** Synchronized sortable **Accessible Ranking Table** with search, showing Region Name, Metric Value, Denominator `n`, Freshness Pill, and Drill-Down button.

### 4.5 Custom Report Builder (`/mis/reports/builder`)
- 3-pane visual composer: **Left** (Pick KPIs from Catalogue + Dimensions + Filters — auto-blocks mixing Confidential KPIs into a Public report), **Center** (Live Recharts / Table Preview with Small-Cell `< 5` suppression active), **Right** (Classification tag, Save to Catalogue, Schedule Delivery, or Export CSV/Print A4).

---

## 5. Complete Form & Field Specification (All 18 Essential Forms)

All forms use **React Hook Form + Zod**, wrapped in `FormSectionCard`, with **`h-10 rounded-xl bg-muted/20 text-xs font-bold`** inputs. (Trimmed from 22 draft forms to 18 by merging redundant target/benchmark and layout/hierarchy sub-forms cleanly.)

| # | Form Name | Exact Fields, Types & Zod Validation Rules |
| :-: | :--- | :--- |
| **1** | **KPI Dictionary & Target Setup** | `kpiCode` (req unique), `nameEn` (req), `nameBn` (req), `definition` (req min 20 chars — what's included/excluded), `formulaExpression` (req), `unit` (Count/Percent/BDT/Days/Hours/Score), `statMethod` (Median+Mean/Sum/Ratio), `sourceModule` (enum: Modules 01–09 / External), `refreshFrequency` (Real-time/Daily/Weekly/Monthly/Quarterly), `ownerRoleOrUnit` (req), `polarity` (HigherBetter/LowerBetter), `targetValue` (req num), `amberThreshold` (req), `redThreshold` (req — validated against polarity), `dimensions` (multi-select: Office/District/Service/Gender/Rural-Urban), `classification` (Public/Internal/Confidential), `sdgTargetCode` (opt, e.g., `SDG 16.6`), `benchmarkValue` & `benchmarkSource` (opt), `effectiveFrom` (req date — bumps version on edit). |
| **2** | **Strategic & Annual Plan (GPMS / APA)** | `frameworkType` (GPMS 3-Year / APA Annual), `fiscalYear` (req, e.g., `2026-27`), `strategicObjective` (req), `activityName` (req), `kpiId` (req from Dictionary), `weight` (req `1–100` — **Zod `.refine()` total plan weight === 100%**), `targetValue` (req), `responsibleUnitId` (req), `interMinistryDependency` (opt), `evidenceType` (System Auto / Official Order / Inspection Report / Survey). |
| **3** | **Quarterly Progress & Evidence** | `planItemId` (req), `quarter` (Q1/Q2/Q3/Q4), `achievedValue` (auto if System KPI; editable with `manualOverrideReason` if Manual), `evidenceFiles` (req if `evidenceType !== 'System Auto'`), `explanation` (req if Amber/Red), `correctiveAction` (req if Red), `recoveryTargetDate` (req if Red). |
| **4** | **Red KPI Exception Explanation** | `kpiId` (req), `period` (req), `rootCauseCategory` (Staff Shortage/Procurement Delay/Budget Release/IT-Data Gap/Legal Stay/Other), `detailedCause` (req min 25 chars), `correctiveAction` (req min 20 chars), `expectedRecoveryDate` (req `> today`), `escalationSupportNeeded` (opt), `createFollowUpAction` (bool default `true`). |
| **5** | **Custom Report Builder** | `reportTitle` (req), `purpose` (req), `selectedKpiIds` (req min 1), `dimensions` (multi-select), `filters` (FY, Quarter, Office, District), `chartType` (Bar/Line/Area/Donut/Funnel/Choropleth/Table), `comparisonMode` (None/PriorPeriod/YoY/Target), `viewerRoles` (multi-select), `classification` (auto-elevated to highest selected KPI's classification — cannot downgrade Confidential to Public). |
| **6** | **Scheduled Report Delivery** | `reportId` (req), `frequency` (Daily/Weekly/Monthly/Quarterly), `deliveryTimeBst` (req `HH:mm` Asia/Dhaka), `recipients` (multi-select), `format` (PDF/CSV/Both), `triggerCondition` (Always/OnlyIfRedKpi/OnlyOnVariance), `endDate` (opt). |
| **7** | **Alert Rule & Escalation** | `ruleName` (req), `targetType` (KPI Threshold / Data Freshness / Reconciliation Variance), `kpiOrSourceId` (req), `operator` (`>` / `<` / `StaleHours >`), `thresholdValue` (req num), `notifyRoles` (multi-select), `escalationRole` (req), `escalateAfterWorkingDays` (req `1–15`), `messageTemplate` (req with `{{kpi}}`, `{{value}}` tokens), `isActive` (bool). |
| **8** | **Alert Acknowledgement & Response** | `alertId` (req), `rootCause` (req), `actionTaken` (req min 15 chars), `resolutionEta` (req date), `requestRuleAdjustment` (bool + reason). |
| **9** | **Meeting Brief Pack Generator** | `meetingType` (Monthly Coordination / ADP Review / GPMS Quarterly / Ad-hoc Secretary Brief), `meetingDate` (req), `chairperson` (req), `fiscalYearAndPeriod` (req), `includedModuleScopes` (multi-select), `includeRedExceptions` (bool default `true`), `includePriorActionTracker` (bool default `true`), `distributionList` (multi-select). |
| **10** | **Meeting Follow-Up Action** | `briefPackId` (opt) / `kpiId` (opt), `directiveText` (req min 20 chars), `assignedUnitOrOfficer` (req), `dueDate` (req), `syncToEOfficeLetter` (bool), `progressUpdate` (opt), `completionEvidence` (req to close), `closureApproverId` (req). |
| **11** | **Data Source Register** | `sourceName` (req), `sourceType` (Gov360 Module / National System / Manual Upload / Survey), `stewardOfficerId` (req), `expectedRefreshCadence` (req), `slaStaleHours` (req num), `linkedKpiIds` (multi-select), `knownLimitations` (opt). |
| **12** | **Data Quality Issue Log** | `issueType` (Missing Office Data / Stale Feed / Sum Mismatch / Sudden Spike / Schema Error), `sourceId` (req), `affectedOfficeId` (opt), `description` (req), `impactedKpiIds` (multi-select), `assignedTo` (req), `dueDate` (req), `resolutionNoteAndProof` (req on close). |
| **13** | **Cross-System Reconciliation** | `gov360Source` (req), `externalSystem` (iBAS++ / e-GP / GEMS / D-Nothi / GRS / IMED), `period` (req), `metricName` (req), `gov360Value` (auto num), `externalValue` (req num), `variance` (auto computed), `varianceExplanation` (req if `variance !== 0`), `authoritativeFigure` (Gov360 / External / Under Audit), `approvedBy` (req). |
| **14** | **Open Data Publishing (`data.gov.bd`)** | `datasetTitle` (req), `topic` (Governance/Finance/Infrastructure/Society/Land/Health/Education), `description` (req), `kpiIds` (req — strictly `Public` classification only), `granularity` (National/Division/District/Upazila), `updateFrequency` (req), `methodologyNote` (req plain language), `piiAndSmallCellVerified` (must be `true`), `publishDate` (req). |
| **15** | **External Submission Tracker** | `submissionTitle` (req), `recipientBody` (Cabinet Division / Finance Division / IMED / Planning Commission / BBS / Parliamentary Committee), `dueDate` (req), `submittedDate` (opt), `memoOrRefNo` (req if submitted), `proofFile` (req if submitted), `status` (Pending/Drafting/Submitted/Returned). |
| **16** | **Controlled Export Request** | `reportOrKpiId` (req), `periodAndFilters` (auto), `format` (CSV/JSON/PDF Print), `classification` (auto), `purpose` (req if Internal/Confidential), `approverId` (req if Confidential). |
| **17** | **Dashboard Layout & Hierarchy Setup** | `targetRole` (req), `topFiveKpiIds` (ordered array, max 5–6), `defaultFy` (req), `officeNodeName` (req), `officeLevel` (Ministry/Directorate/Division/District/Upazila/Office), `parentNodeId` (opt), `geoCode` (BBS Geo Code), `effectiveFrom` (req). |
| **18** | **Analytics Role & Classification Setup** | `roleCode` (req), `allowedOfficeScope` (All / Own Directorate / Own District / Own Office), `maxClassification` (Public / Internal / Confidential), `canExport` (bool), `canEditKpiDefinition` (bool default `false`), `canApproveOpenData` (bool default `false`). |

---

## 6. Core TypeScript Domain Models & Stateful Mock Service Invariants

### 6.1 Primary TypeScript Interfaces (`src/modules/mis-analytics/types/kpi.types.ts`)

```typescript
export type TrafficLight = 'GREEN' | 'AMBER' | 'RED' | 'GREY_NO_DATA';
export type DataClassification = 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL';

export interface KpiDefinition {
  id: string;
  kpiCode: string;                   // e.g. KPI-CS-001
  version: number;                   // Increments on formula/definition change
  nameEn: string;
  nameBn: string;
  definition: string;
  formulaExpression: string;
  unit: 'COUNT' | 'PERCENT' | 'BDT' | 'DAYS' | 'HOURS' | 'SCORE';
  sourceModule:
    | 'EOFFICE' | 'CITIZEN_PORTAL' | 'REVENUE' | 'LAND'
    | 'LICENSING' | 'PROCUREMENT' | 'HRMIS' | 'BUDGET' | 'GRIEVANCE' | 'EXTERNAL';
  ownerUnit: string;
  polarity: 'HIGHER_BETTER' | 'LOWER_BETTER';
  targetValue: number;
  amberThreshold: number;
  redThreshold: number;
  classification: DataClassification;
  sdgTargetCode?: string;
  effectiveFrom: string;
}

export interface KpiSnapshot {
  kpiId: string;
  fiscalYear: string;                // e.g. 2026-27
  periodLabel: string;               // e.g. Q2 (Oct-Dec 2026)
  officeScopeId: string;
  value: number | null;              // null => GREY_NO_DATA (never 0)
  medianValue?: number;
  meanValue?: number;
  oldestPendingDays?: number;
  denominator: number;               // Always shown alongside % or median
  priorPeriodValue?: number;
  status: TrafficLight;
  freshness: 'FRESH' | 'STALE' | 'MISSING';
  lastUpdatedAt: string;
  explanationSubmitted: boolean;
}
```

### 6.2 Mandatory Client-Side Mock Service Invariants

1. **Read-Only Source Integrity:** Module 10 never edits operational records of Modules 01–09; `Data Quality Issues` log discrepancies and route corrective actions back to the source module focal point.
2. **Stale / Missing Data Honesty:** If `snapshot.value === null` or `hoursSince(lastUpdatedAt) > source.slaStaleHours`, `TrafficLight` automatically computes to `GREY_NO_DATA` (never green, never zero-padded).
3. **Small-Cell Suppression (`< 5`):** `useStatEngine.suppressSmallCell(count)` converts any `0 < count < 5` to `'< 5'` in all disaggregated views, GIS tooltips, and Public Open Data exports.
4. **Classification Escalation Guard:** In `Custom Report Builder` and `Open Data Publishing`, selecting any `INTERNAL` or `CONFIDENTIAL` KPI immediately blocks `PUBLIC` publishing with an inline Zod error.
5. **100% Plan Weighting & Red-KPI Explanation Gate:** `performanceService.savePlan()` enforces exact `sum(weights) === 100`; `executiveService.closeRedReview()` blocks closing a Red KPI review unless a written `ExceptionExplanation` is attached.
6. **Immutable Audit Trail:** Every KPI definition version bump, Confidential view, Open Data publication, and CSV/PDF export appends an `AuditEntry` to `useMisStore`.
7. **Rich Bilingual Cross-Module Seed Data (`seedData.ts`):** Pre-seed **24 KPI Definitions** spanning all 9 ERP modules + GPMS + Five Accountability Tools, **FY 2026–27 Q1/Q2 snapshots** across **8 Divisions & 64 Districts** (including 4 deliberately Red KPIs, 1 Stale Source, and 3 Unreported Districts to demonstrate Grey handling), **6 ADP Projects** (Physical vs. Financial variance), **4 Cross-System Reconciliations** (iBAS++, e-GP, GEMS, D-Nothi), **5 Open Data Datasets**, and **10 Standard Report Catalogue entries**.

---

## 7. Google Antigravity IDE 6-Phase Execution Plan

Build sequentially in Google Antigravity IDE. Each phase must pass `tsc --noEmit` (zero errors) before starting the next.

| Phase | Build Scope | Verification Gate |
| :-: | :--- | :--- |
| **Phase 1: Foundation, Shared Badges & Seed** | Promote `TrafficLightBadge.tsx` and `DataFreshnessPill.tsx` to `src/components/shared/feedback/`. Create `src/modules/mis-analytics/types/*`, `module.config.ts` (37 entries + 10-Role RBAC), `useMisStore.ts` (`pakiza_gov360_mis_v1`), and bilingual `seedData.ts` (24 KPIs + 8 Divisions/64 Districts). | `tsc --noEmit` passes; Sidebar renders all 9 groups at `224px`; Role Switcher filters menus accurately. |
| **Phase 2: Statistical Engine & Mock Services** | Implement `useStatEngine.ts` (Median/Mean/P90, FY quarters, BDT Lakh/Crore, Small-Cell `< 5` suppression) + all 7 mock services (`executiveService`, `performanceService`, `domainAnalyticsService`, `gisService`, `reportBuilderService`, `governanceService`, `publicSummaryService`). | Smoke test confirms Grey-vs-Zero freshness rule, `< 5` suppression, 100% GPMS weight check, and `localStorage` persistence. |
| **Phase 3: Executive Command, My Desk & GPMS Performance** | Build 4 Executive Command pages (`Ministry Overview`, `Exceptions & Red KPIs`, `Executive Brief & Meeting Pack` with A4 print view, `Public Preview`), 3 My Desk pages, and 5 Performance/GPMS pages (including `Five Accountability Tools` and `Quarterly Review & Evidence`). | Clicking any KPI opens `DrilldownRecordDrawer`; Red KPI requires explanation; Meeting Pack prints cleanly to A4. |
| **Phase 4: All 9 Cross-Module Domain Scorecards** | Build the 5 Operations & Citizen Analytics pages (`e-Office`, `Citizen Services`, `Land`, `Licensing`, `Grievance`) and 4 Finance/HR Analytics pages (`Revenue`, `Budget/ADP/IMED Physical vs Financial`, `Procurement/Asset`, `HRMIS`). | Every chart uses `GovChartCard` (Recharts); Median + Mean + Denominator shown; IMED Physical vs Financial chart renders accurately. |
| **Phase 5: Interactive GIS Choropleth, Reports & Builder** | Build `BangladeshChoroplethMap.tsx` (zero-dependency SVG 8 Divisions / 64 Districts + Grey No-Data hatch + paired table), 3 GIS pages, and 4 Reports pages (`Catalogue`, live `Custom Report Builder`, `Scheduled Reports`, `External Submission Tracker`). | Map click drills down cleanly; Report Builder enforces classification guard and exports CSV/JSON + logs to Audit Trail. |
| **Phase 6: Data Governance, Open Data, Settings & Public Portal** | Build 5 Governance pages (`KPI Dictionary`, `Sources`, `Freshness/Quality`, `Cross-System Reconciliation`, `Audit Trail`), 4 Settings pages (`Alerts`, `Open Data data.gov.bd`, `Layout/Hierarchy`, `Roles`), and all 6 `/public/mis/*` routes inside `PublicOpenDataShell`. | Publishing an Open Data dataset makes it live on `/public/mis/open-data` with CSV/JSON download; Public portal has zero ERP leaks; full EN/BN toggle verified. |
