# Pakiza Gov360 ERP — Module 07: Universal HRMIS & Payroll
## Frontend-Only Master Engineering Specification (Antigravity Ready)

**Product:** Pakiza Gov360 ERP (Universal Bangladesh Government Sector ERP)  
**Module:** Module 07 — HRMIS & Payroll (`hrmis-payroll`)  
**Scope:** Strictly **Frontend-Only** (Zero Backend, Zero Database — Stateful `localStorage` Mock Service Layer)  
**Universality:** Configurable for **any** Bangladesh Ministry, Division, Directorate (অধিদপ্তর), Field Office, Autonomous/Statutory Body, or Development Project  
**Target IDE:** Google Antigravity IDE  
**UI Design System Authority:** `ui-instruction.md` (HRIS Personnel List Screenshot Final — Supersedes Draft Conflicts)  
**Architecture Authority:** `FOLDER-STRUCTURE.md` (Strict Module Isolation + `src/components/shared/`)  
**Default Language:** English (`en`) with live Bangla (`bn`) i18n toggle  

---

## 1. Ruthless Audit of `07-hrmis-payroll.md` & Bangladesh Statutory Gap Analysis

### 1.1 UI Standard & Component Deduplication Fixes

Auditing `07-hrmis-payroll.md` against `ui-instruction.md`, `FOLDER-STRUCTURE.md`, and Modules 01, 02, 04, 05, and 09 resolves **3 structural conflicts**:

| Audit Area | Draft Spec (`07-hrmis-payroll.md`) | Locked Master Standard (`ui-instruction.md` / `FOLDER-STRUCTURE.md`) | Resolution Applied |
| :--- | :--- | :--- | :--- |
| **Officer Sidebar Width** | States `Sidebar 260px` | **`w-64` (`224px` at `html { font-size: 14px }`)**, white background, right border | **`ui-instruction.md` wins.** Locked to `224px` globally. |
| **Form & Filter Field Radius** | States `Field Radius Rounded-Lg` | Form Fields **`h-10 rounded-xl bg-muted/20 text-xs font-bold`**; Filter Bar **`h-8.5 rounded-lg`**; Advanced Filters **`h-9.5 rounded-xl`** | **`ui-instruction.md` wins.** Strict distinction between Form (`rounded-xl`) and Filter (`rounded-lg`). |
| **Duplicated Local Badges** | Lists `shared-in-module/StatusPill, ApprovalChainStrip, GradeBadge, SlaBadge` | `StatusPill`, `ApprovalChainStrip`, `SlaCountdownBadge`, and `SensitivityBadge` already exist in `src/components/shared/feedback/` | **Deduplicated.** Import those 4 from `src/components/shared/`. Promote **`GradeBadge`** (`Grade 1–20` + Cadre/Non-Cadre pill) to `src/components/shared/feedback/GradeBadge.tsx`. |

---

### 1.2 Eliminating Redundant Menus (75 Bloated Entries → 54 Razor-Sharp Entries)

Your draft had **75 sidebar entries**, many of which were simple status filters split into separate pages. To keep the ERP fast, universal, and zero-bloat, **21 redundant entries were eliminated/merged**, while **6 genuinely missing statutory screens were added**:

| Redundant Draft Menus Cut / Merged | Consolidated Into (Single Clean Screen with Filter Pills) | Why This Is Better |
| :--- | :--- | :--- |
| `Sanctioned Posts` + `Vacant Posts` + `Filled Posts` (3 pages) | **`Posts & Vacancy Register`** (1 page with `All / Filled / Vacant / Additional Charge` stat pills) | Eliminates 3 identical tables showing the exact same post entity. |
| `All Employees` + `Officers` + `Staff` + `Field Office Employees` (4 pages) | **`Employee Directory`** (1 page matching the locked HRIS Personnel List screenshot with `Grade/Class` & `Office` filters) | Prevents fragmenting the master personnel directory across 4 redundant routes. |
| `Parked & Follow-Up` (separate page) | Filter pill inside **`My Inbox`** | Keeps `My Desk` lean and actionable. |
| `Applications & Shortlist` + `Exam & Interview` (2 pages) | **`Candidate Pipeline & Merit List`** (1 workflow screen) | Eliminates jumping between two pages for the same recruitment circular. |
| `Deputation & Lien` + `Additional Charge` + `Posting History` (3 pages) | **`Deputation, Lien & Charge`** (1 screen) + Posting History inside `Employee Profile 360` | Cuts menu clutter while preserving full history. |
| `Roster & Shift` + `Absence & Late Report` (2 pages) | **`Daily Attendance & Roster`** + `Leave, Attendance & ACR Report` | Keeps daily operations and analytics cleanly separated. |
| `DPC & Selection Board` (separate from `Promotion Proposals`) | **`Promotion Proposals & DPC`** (1 integrated workflow) | Proposal eligibility check and DPC minutes belong to the same promotion cycle. |
| `Allowances` + `Deductions` (2 pages) | **`Allowances & Deductions`** (1 unified component adjustment ledger) | Single recurring/one-off payroll component screen. |
| `Gratuity & Leave Encashment` (separate from `Pension Cases`) | **`Pension, Lump Grant & Family Pension`** (1 unified retirement settlement workspace) | In Bangladesh Government, Pension, Gratuity, and 18-Month Lump Grant are processed in one case file. |
| `Show Cause Notices` + `Suspension` (2 separate registers) | Stages/flags inside **`Departmental Proceedings`** | Under Discipline & Appeal Rules 2018, Show Cause and Suspension are procedural stages of a proceeding, not detached tables. |
| `Audit Trail` (in Reports) + `Audit Log` (in Settings) | Single **`Audit Trail & Access Log`** under Reports | Eliminates duplicate audit logs. |

---

### 1.3 12 Critical Bangladesh Government Statutory Requirements Added

Cross-referencing your draft against live Bangladesh Government HR/Payroll standards (**GEMS / MoPA**, **iBAS++**, **Public Service Act 2018**, **Prescribed Leave Rules 1959**, **Discipline & Appeal Rules 2018**, **GPF & Pension Circulars**, and **SRO Rest & Recreation Leave Rules**) surfaced **12 essential capabilities** that are now built directly into this Master Spec:

1. **Universal Institution Profile Engine (`Settings → Institution & Service Rules`):**
   - Makes Pakiza Gov360 truly universal across **Ministries/Divisions**, **Directorates (অধিদপ্তর)**, **Autonomous/Statutory Bodies**, and **Development Projects**.
   - Admin selects institution type and effective-dated rule sets: Retirement Age (`59` General / `60` Freedom Fighter / `65` University/Autonomous), Pay Scale Version (`National Pay Scale 2015` / `2026 Pay Commission` effective-dated tables), Pension Scheme (`Govt Pension + GPF` vs `Contributory PF + Gratuity`), and Quota/Recruitment Policy.
2. **LPC (Last Pay Certificate — Bangladesh Form ATC 5A) Transfer Gate:**
   - Verified under Audit Code Appendix 3 & iBAS++ rules: when an employee transfers, the releasing office **must issue an LPC** with an `LPC Tracking Number` containing basic pay, next increment date, GPF account & balance, Welfare Fund/Group Insurance/Utility deductions, House-Building/Motor Car/Bike advance balances, and Earned Leave balance.
   - **Frontend Guard:** The receiving office cannot activate the employee on its Monthly Pay Bill until the LPC is marked `Issued & Received`, eliminating double-salary risk.
3. **Ex-Bangladesh Leave (বহিঃবাংলাদেশ ছুটি) & Mandatory GO (Government Order) Workflow:**
   - Distinct from Passport NOC. Enforces the 5 statutory GO conditions (no government financial involvement, salary drawn in local currency BDT, no overstay, mandatory departure/return joining report, valid passport), tracks the 35-day commencement window, and allows converting 15-day Rest & Recreation Leave into Ex-Bangladesh Leave.
4. **Rest & Recreation Leave & Allowance (শ্রান্তি ও বিনোদন ছুটি ও ভাতা — SRO 1979):**
   - Permanent revenue-budget employees get **15 days** (deducted from Earned Leave) + **1 month's basic pay** every **3 years**.
   - **Frontend Guards:** Blocks sanction if Earned Leave balance `< 15 days`, blocks backdated sanction, blocks employees on PRL or project/contractual posts, and auto-pushes the 1-month basic allowance to Payroll.
5. **Mandatory Annual Asset Declaration (সম্পদ বিবরণী) Module:**
   - Tracks MoPA-mandated annual submission of immovable property, movable property, and liabilities for all government employees, with confidential sealed-view PII masking and Dashboard compliance tracking.
6. **Prescribed Leave Rules 1959 Dual-Bucket Earned Leave Engine:**
   - **Full Average Pay Earned Leave:** Accrues at `1 day per 11 duty days` (max `4 months` continuous; extendable to `6 months` for medical/pilgrimage/study/recreation).
   - **Half Average Pay Earned Leave:** Accrues at `1 day per 12 duty days` (unlimited accumulation; convertible `2:1` into Full Average Pay up to `12 months` on Medical Certificate).
   - **Casual Leave:** `20 days/calendar year` (max `10 days` at once, `15 days` in CHT; max `3 days` prefix/suffix with gazetted holidays).
   - **Maternity Leave:** `6 months` (separate from Earned Leave, max 2 times in service).
7. **GPF Slab-Based Profit & Non-Refundable Advance Rules (FY 2025–26 / 2026–27):**
   - Monthly subscription configurable `5%–25%` of basic pay (adjustable mid-year per iBAS++ rules).
   - **Configurable Slab-Based Annual Profit:** Up to BDT 15 lakh (`13%`), BDT 15,00,001–30 lakh (`12%`), Above BDT 30 lakh (`11%`).
   - **Advance Caps:** Refundable advance up to `75%` of balance (`80%` for house building), recovered in `12–48` monthly installments; **Non-Refundable Advance** unlocked automatically at **age 52+**.
8. **PRL Partial-Month Split, 18-Month Lump Grant & Pension/Gratuity Calculator:**
   - **Partial-Month PRL Pay Bill:** In the month PRL starts, splits salary into `Active Duty` + `PRL Period` (exact iBAS++ behavior).
   - **18-Month Leave Encashment (Lump Grant):** Sanctioned 3 months prior to PRL; auto-blocked for compulsory retirement as punishment or voluntary resignation `< 25 years` service.
   - **Pension, Gratuity & Family Pension:** Configurable surrender multiplier (`230–265 Tk` per BDT 1 surrendered), 5-year minimum pensionable service for death/incapacity, age `65+` pension uplift, and mandatory Family Pension Document Checklist (Death Certificate, Warishan/Succession Cert, Non-Marriage Cert, Form-3, LPC, GPF Statement).
9. **Statutory BD Payroll Deductions, Bonuses & iBAS++ EFT Export:**
   - Built-in calculation for **Welfare Fund (কল্যাণ তহবিল)**, **Group Insurance (যৌথ বীমা)**, **AIT / Income Tax Deduction & Annual Tax Certificate**, **Festival Bonus (2× Basic)**, **Boishakhi Allowance (20% Basic)**, **Education Allowance**, **Tiffin/Washing/Charge Allowance**, and one-click **iBAS++ EFT / Bank Advice CSV Export**.
10. **Probation, Foundation Training (FTC) & Departmental Exam Gate:**
    - Tracks mandatory Foundation Training (বুনিয়াদি প্রশিক্ষণ) and Departmental Exam pass status as formal eligibility checks before Confirmation and Promotion.
11. **Discipline & Appeal Rules 2018 Procedural Enforcement:**
    - Enforces statutory separation between **Minor Penalties** (`Censure`, `Withholding Promotion/Increment`, `Recovery of Loss`, `Reduction to Lower Stage`) and **Major Penalties** (`Reduction in Rank`, `Compulsory Retirement`, `Removal`, `Dismissal`), requires Framing of Charge → Show Cause → Reply → Inquiry Officer → Personal Hearing before Major Penalty, and auto-calculates **Subsistence Allowance** during Suspension.
12. **GEMS PDS Schema Compatibility & Cross-Module Mock Bridges:**
    - One-click **GEMS PDS JSON/Print Export** matching `gems.gov.bd` fields (Grade 1–20, Cadre/Non-Cadre ID, Batch, Posting, Training, D-ACR status), plus mock bridges to **e-Office (Module 01)**, **Asset Handover (Module 06)**, **Budget Head (Module 08)**, and **Grievance Disciplinary Escalation (Module 09)**.

---

## 2. Frontend-Only Architecture & Folder Structure

Strictly follows `FOLDER-STRUCTURE.md`. Zero backend calls, zero database drivers; all CRUD, leave/payroll/GPF/pension math, LPC transfer locks, and audit trails run through `services/` backed by a Zustand `persist` store (`localStorage` key: `pakiza_gov360_hrmis_v1`).

```text
src/
├── components/
│   ├── ui/                                  # shadcn/ui (New York, Slate)
│   ├── layout/
│   │   ├── ErpShell.tsx                     # 224px white Sidebar + 49px Top Bar (Officers ONLY)
│   │   └── EmployeePortalShell.tsx          # Dedicated Self-Service Shell (/ess/* — zero ERP menus)
│   └── shared/                              # Global Reusable Component System (Zero duplication)
│       ├── data-display/
│       │   ├── DataTable.tsx                # Sortable, zebra-striped, 2 light-blue icon actions + MoreVertical
│       │   ├── KpiCard.tsx                  # Stat card with trend pill & drilldown link
│       │   ├── DetailHeader360.tsx          # Photo + Bold Name + ID + GradeBadge + StatusPill + Actions
│       │   ├── EntityTimeline.tsx           # Chronological Service Book / Posting / Proceeding timeline
│       │   └── AuditTrailTable.tsx          # Immutable who/what/when/field-diff table
│       ├── forms/
│       │   ├── FilterBar.tsx                # h-8.5 rounded-lg inline filters + SearchInput + Export/Print
│       │   ├── AdvancedFilterCard.tsx       # HRIS Screenshot Pattern collapsible filter card (h-9.5 rounded-xl)
│       │   ├── FormSectionCard.tsx          # h-10 rounded-xl bg-muted/20 text-xs font-bold fields
│       │   ├── FileUploaderZone.tsx         # Mock file uploader (PDF/JPG/DOCX metadata)
│       │   └── MaskedPiiField.tsx           # Masked NID / Mobile / Bank A/C with audit-logged reveal
│       ├── feedback/
│       │   ├── StatusPill.tsx               # Shared across all 10 modules
│       │   ├── SlaCountdownBadge.tsx        # Shared SLA timer badge
│       │   ├── ApprovalChainStrip.tsx       # Shared multi-step officer approval bar
│       │   ├── SensitivityBadge.tsx         # Shared Normal / Sensitive / Confidential badge
│       │   ├── GradeBadge.tsx               # NEW SHARED: Grade 1–20 + Cadre/Non-Cadre badge
│       │   └── ConfirmActionModal.tsx       # Reason-required confirmation modal
│       └── charts/
│           └── GovChartCard.tsx             # Standardized Recharts wrapper
│
└── modules/
    └── hrmis-payroll/
        ├── module.config.ts                 # 14 Main Menus, 54 Officer entries, 10-Role RBAC matrix
        ├── routes.tsx                       # TanStack Router (/hrmis/* & /ess/*)
        ├── types/
        │   ├── organogram.types.ts          # Office, OrganogramNode, SanctionedPost
        │   ├── employee.types.ts            # Employee, ServiceBookEntry, Education, Nominee, AssetDeclaration
        │   ├── workflow.types.ts            # Recruitment, PostingOrder, LpcRecord, LeaveApp, AcrRecord, Promotion
        │   ├── payroll.types.ts             # PayScale, PayFixation, PayBill, PayComponent, Arrear, TaxCert
        │   ├── retirement.types.ts          # GpfAccount, GpfAdvance, PrlCase, PensionCase, FamilyPension
        │   └── disciplinary.types.ts        # DepartmentalProceeding, AppealCase, CourtCase
        ├── store/
        │   ├── useHrmisStore.ts             # Zustand persist store (pakiza_gov360_hrmis_v1)
        │   └── seedData.ts                  # Realistic BD Govt universal demo data (EN + BN bilingual)
        ├── services/
        │   ├── organogramService.ts         # Tree builder, Vacancy calculator, Post Creation/Abolition
        │   ├── employeeService.ts           # Directory, Profile 360, Service Book, GEMS PDS export
        │   ├── recruitmentService.ts        # Requisition, Circulars, Merit Shortlist, Joining & FTC/Confirmation
        │   ├── postingService.ts            # Posting Orders, Transfer Requests, LPC Gate, Deputation/Lien
        │   ├── leaveAttendanceService.ts    # Attendance, Prescribed Leave Rules 1959 Engine, Ex-BD GO, R&R Leave
        │   ├── acrComplianceService.ts      # ACR/APAR workflow, Adverse Remarks, Training, Asset Declaration
        │   ├── promotionService.ts          # Gradation List, Eligibility Check, DPC, Increment & Time Scale
        │   ├── payrollService.ts            # Pay Fixation, Monthly Bill, PRL Partial Split, Bonus, AIT, EFT CSV
        │   ├── retirementService.ts         # GPF Slab Profit, Advances (Age 52+ Non-Refundable), PRL/Pension/Lump Grant
        │   ├── disciplinaryService.ts       # Discipline & Appeal Rules 2018 FSM, Subsistence Allowance, Appeals
        │   └── reportService.ts             # Drilldown analytics, CSV/Print exports, Audit Trail
        ├── hooks/
        │   ├── useHrmisRole.ts              # 10-Role Demo Officer Switcher + ESS Employee Persona
        │   ├── useLeaveCalculator.ts        # 1/11 & 1/12 Earned Leave + 2:1 medical conversion calculator
        │   └── usePayrollCalculator.ts      # Effective-dated Pay Scale, Allowances, Deductions, Pension math
        ├── components/                      # Strictly HRMIS-domain widgets (composing shared/)
        │   ├── EmployeeProfileTabs.tsx      # 8-tab Employee Profile 360 body
        │   ├── OrganogramTreeView.tsx       # Interactive collapsible Ministry → Wing → Branch → Post tree
        │   ├── LpcCertificateCard.tsx       # Printable Bangladesh Form ATC 5A LPC view
        │   ├── PaySlipDocument.tsx          # A4 Printable Pay Slip + QR Salary Certificate
        │   ├── ServiceBookLedger.tsx        # Chronological Digital Service Book printable ledger
        │   └── PensionFormulaBreakdown.tsx  # Transparent step-by-step Pension/Gratuity/Lump Grant card
        └── pages/                           # Strictly mirrors the 54 Officer entries + 8 ESS routes
            ├── dashboard/
            ├── my-desk/
            ├── organogram-posts/
            ├── employee-register/
            ├── recruitment/
            ├── posting-transfer/
            ├── attendance-leave/
            ├── acr-compliance/
            ├── promotion-seniority/
            ├── payroll/
            ├── gpf-pension/
            ├── disciplinary-legal/
            ├── reports/
            ├── settings/
            └── ess/                         # 8 Employee Self-Service Portal pages (/ess/*)
```

---

## 3. Global Reusable Component & HRIS Screenshot Standard

All 54 Officer pages follow the **HRIS Personnel List Screenshot Pattern** locked in `ui-instruction.md`:
1. **Top Row (Outside Card):** `PageBreadcrumb` (left) + `Quick Stat / Filter Pills` (e.g., `Total: 420`, `Active: 382`, `On Leave: 18`, `PRL: 9`) + **Uppercase Solid Primary CTA Button** (right, e.g., `+ ADD EMPLOYEE`, `+ RUN PAY BILL`).
2. **Collapsible Advanced Search Filters Card:** White card with **`h-9.5 rounded-xl`** filter selects (`Office`, `Grade 1–20`, `Cadre/Non-Cadre`, `Status`, `Date Range`), quick `SearchInput` (`h-8.5 rounded-lg`), `Reset`, and `Excel / Print / PDF` toolbar.
3. **Table Body (`DataTable`):** Sortable column headers, alternating subtle zebra rows, **Photo Avatar + Bold Name + Employee ID** cell (on all personnel tables), `GradeBadge`, `StatusPill`, `MaskedPiiField`, and **exactly 2 light-blue icon action buttons** (`Eye` View Profile/Modal, `Pencil` Edit/Process) + optional `MoreVertical` overflow menu (`Print Service Book`, `Issue LPC`, `View Pay Slip`, `Initiate Transfer`).
4. **Tabs Rule:** **Zero top-level tabs on list pages.** Tabs are used **only** inside opened Detail 360 views (`Employee Profile 360`, `Pension Case 360`, `Proceeding 360`).

---

## 4. Complete Navigation Architecture & Role Visibility Matrix

### 4.1 Officer ERP Sidebar (14 Main Menus — 54 Zero-Bloat Entries)

10 switchable ERP Officer Roles: `HR` (HR Officer), `EST` (Establishment Officer), `ACC` (Accounts/Payroll Officer), `RO` (Reporting Officer), `LEGAL` (Legal/Disciplinary Officer), `APPROVER` (Approving Chain), `FIELD` (Field Office User), `DESK` (Front Desk), `ADMIN` (Office Admin), `AUD` (Viewer/Auditor).

| # | Main Menu | Sub Menu Entry (Route `/hrmis/...`) | Visible Roles |
| :-: | :--- | :--- | :--- |
| 1 | **Dashboard** | Executive HR & Payroll Dashboard (`/hrmis/dashboard`) | All 10 Roles (scoped) |
| 2 | **My Desk** | My Inbox & Follow-Ups (`/hrmis/my-desk/inbox`) | All 10 Roles |
| 3 | | Awaiting My Approval (`/hrmis/my-desk/approvals`) | APPROVER, RO, HR, ACC |
| 4 | | Returned to Me (`/hrmis/my-desk/returned`) | HR, EST, ACC, FIELD |
| 5 | | My Team (`/hrmis/my-desk/my-team`) | RO, APPROVER, FIELD |
| 6 | **Organogram & Posts** | Organogram Tree (`/hrmis/organogram/tree`) | EST, HR, ADMIN, AUD, APPROVER |
| 7 | | Posts & Vacancy Register (`/hrmis/organogram/posts`) | EST, HR, ADMIN, AUD |
| 8 | | Post Creation & Abolition (`/hrmis/organogram/post-changes`) | EST, APPROVER, ADMIN |
| 9 | | Office Directory (`/hrmis/organogram/offices`) | EST, HR, ADMIN, FIELD, AUD |
| 10 | **Employee Register** | Employee Directory (`/hrmis/employees/directory`) | HR, EST, ACC, RO, FIELD, DESK, AUD |
| 11 | | Digital Service Book (`/hrmis/employees/service-book`) | HR, EST, ACC, LEGAL, AUD |
| 12 | | Retired & Separated (`/hrmis/employees/separated`) | HR, ACC, AUD |
| 13 | **Recruitment** | Vacancy Requisitions (`/hrmis/recruitment/requisitions`) | HR, EST, APPROVER |
| 14 | | Job Circulars (`/hrmis/recruitment/circulars`) | HR, DESK, ADMIN, AUD |
| 15 | | Candidate Pipeline & Merit List (`/hrmis/recruitment/candidates`) | HR, APPROVER, AUD |
| 16 | | Appointment, Joining & Confirmation (`/hrmis/recruitment/joining`) | HR, EST, FIELD, APPROVER |
| 17 | **Posting & Transfer** | Posting & Transfer Orders (`/hrmis/posting/orders`) | HR, EST, APPROVER, FIELD, AUD |
| 18 | | Transfer Requests (`/hrmis/posting/requests`) | HR, RO, APPROVER, FIELD |
| 19 | | LPC, Release & Joining (`/hrmis/posting/lpc-release`) | HR, ACC, FIELD, AUD |
| 20 | | Deputation, Lien & Additional Charge (`/hrmis/posting/special-assignments`) | HR, EST, ACC, APPROVER |
| 21 | **Attendance & Leave** | Daily Attendance & Roster (`/hrmis/attendance/daily`) | HR, RO, FIELD, DESK |
| 22 | | Leave Applications & Ex-BD GO (`/hrmis/attendance/leave-apps`) | HR, RO, APPROVER, FIELD |
| 23 | | Leave Account & R&R Eligibility (`/hrmis/attendance/leave-balance`) | HR, RO, ACC, AUD |
| 24 | | Holiday Calendar (`/hrmis/attendance/holidays`) | HR, ADMIN, FIELD, DESK |
| 25 | **ACR, Training & Compliance** | ACR / APAR Cycles (`/hrmis/acr/cycles`) | HR, RO, APPROVER |
| 26 | | ACR Review & Countersign (`/hrmis/acr/review`) | RO, APPROVER, HR (restricted) |
| 27 | | Training Calendar & Records (`/hrmis/acr/training`) | HR, RO, FIELD, AUD |
| 28 | | Asset Declaration (সম্পদ বিবরণী) (`/hrmis/acr/asset-declaration`) | HR, LEGAL, APPROVER, AUD |
| 29 | **Promotion & Seniority** | Gradation List (Seniority) (`/hrmis/promotion/gradation`) | EST, HR, APPROVER, AUD |
| 30 | | Promotion Proposals & DPC (`/hrmis/promotion/proposals`) | HR, EST, APPROVER |
| 31 | | Promotion Orders (`/hrmis/promotion/orders`) | HR, EST, ACC, APPROVER, AUD |
| 32 | | Annual Increment & Time Scale (`/hrmis/promotion/increment`) | HR, ACC, APPROVER |
| 33 | **Payroll** | Pay Fixation (iBAS++ Ready) (`/hrmis/payroll/fixation`) | ACC, HR, APPROVER, AUD |
| 34 | | Monthly Pay Bill & EFT (`/hrmis/payroll/pay-bill`) | ACC, APPROVER, AUD |
| 35 | | Allowances & Deductions (`/hrmis/payroll/components`) | ACC, HR |
| 36 | | Arrears, Festival & Boishakhi Bonus (`/hrmis/payroll/arrears-bonus`) | ACC, APPROVER, AUD |
| 37 | | Pay Slips & Tax Certificates (`/hrmis/payroll/pay-slips`) | ACC, HR, DESK, AUD |
| 38 | **GPF, Pension & Retirement** | GPF Accounts & Ledger (`/hrmis/retirement/gpf-accounts`) | ACC, HR, AUD |
| 39 | | GPF Advance & Withdrawal (`/hrmis/retirement/gpf-advances`) | ACC, HR, APPROVER |
| 40 | | PRL & Retirement Forecast (`/hrmis/retirement/prl-forecast`) | HR, ACC, EST, AUD |
| 41 | | Pension, Lump Grant & Family Pension (`/hrmis/retirement/pension-cases`) | ACC, HR, APPROVER, AUD |
| 42 | **Disciplinary & Legal** | Departmental Proceedings (`/hrmis/disciplinary/proceedings`) | LEGAL, HR, APPROVER |
| 43 | | Appeal & Review (`/hrmis/disciplinary/appeals`) | LEGAL, APPROVER, AUD |
| 44 | | Administrative Tribunal & Court Cases (`/hrmis/disciplinary/court-cases`) | LEGAL, HR, AUD |
| 45 | **Reports** | Manpower & Vacancy Report (`/hrmis/reports/manpower`) | HR, EST, ADMIN, AUD, APPROVER |
| 46 | | Leave, Attendance & ACR Report (`/hrmis/reports/leave-acr`) | HR, RO, ADMIN, AUD |
| 47 | | Payroll, Tax & iBAS++ Reconciliation (`/hrmis/reports/payroll`) | ACC, ADMIN, AUD, APPROVER |
| 48 | | GPF, Pension & Retirement Forecast (`/hrmis/reports/retirement`) | ACC, HR, ADMIN, AUD |
| 49 | | Audit Trail & Access Log (`/hrmis/reports/audit-trail`) | ADMIN, AUD, LEGAL |
| 50 | **Settings & Admin** | Institution & Service Rules Profile (`/hrmis/settings/institution`) | ADMIN |
| 51 | | Grade, Pay Scale & Components (`/hrmis/settings/pay-scale`) | ADMIN, ACC |
| 52 | | Leave, GPF & Pension Rules (`/hrmis/settings/service-rules`) | ADMIN, HR, ACC |
| 53 | | Approval Chains & Notice Templates (`/hrmis/settings/workflows`) | ADMIN, HR |
| 54 | | GEMS / iBAS++ Export Mapping (`/hrmis/settings/integrations`) | ADMIN, HR, ACC |

### 4.2 Employee Self-Service Portal (`/ess/...` inside `EmployeePortalShell`)

Employees **never** access `/hrmis/*`. All 8 routes below render inside `EmployeePortalShell`:

| # | Portal Route | Purpose & Strict Privacy Boundary |
| :-: | :--- | :--- |
| 1 | `/ess/profile` | Own PDS, Service Book timeline, Nominee & Bank info, plus **Profile Correction Request** form |
| 2 | `/ess/leave` | Live Earned (`1/11` & `1/12`), Casual (`20d`), Maternity & R&R Leave balances + Apply for Leave / Ex-Bangladesh GO |
| 3 | `/ess/attendance` | Own daily attendance calendar, late/absence summary, and Attendance Correction request |
| 4 | `/ess/payroll-gpf` | Download own Monthly Pay Slip, QR Salary Certificate, Annual AIT Tax Certificate, GPF Statement & Apply for GPF Advance |
| 5 | `/ess/applications` | Track status of own Leave, Transfer, GPF Advance, Profile Correction, and R&R Leave requests |
| 6 | `/ess/acr-compliance` | Submit own APAR targets/achievements, **Annual Asset Declaration (সম্পদ বিবরণী)**, and view Training history (never sees confidential ACR grading) |
| 7 | `/ess/notices` | Office circulars, transfer orders, training nominations, and holiday notices applicable to the employee |
| 8 | `/ess/help` | Service Rules FAQ (Leave, GPF, Pension, Ex-BD GO), Citizen/Employee Charter, and HR Helpdesk query |

---

## 5. Key Page Specifications

### 5.1 Executive HR & Payroll Dashboard (`/hrmis/dashboard`)
- **Top Strip:** Institution Profile Badge (e.g., `Ministry of Local Government — Revenue Budget`) + Office Scope Filter + Month/FY Picker + `+ ADD EMPLOYEE` primary CTA.
- **6 Standardized `KpiCard`s:**
  1. **Sanctioned vs. Filled Posts** (e.g., `1,240 / 1,450` — `14.5% Vacancy Rate`)
  2. **Present Today / On Leave** (e.g., `1,108 Present · 64 Leave · 12 Absent`)
  3. **Pending Approvals & Overdue SLA** (click drills to `/hrmis/my-desk/approvals`)
  4. **Current Month Pay Bill Total** (BDT total + `Draft / Verified / Disbursed` status pill)
  5. **Retiring Within 12 Months (PRL Due)** (count + click drills to `/hrmis/retirement/prl-forecast`)
  6. **Compliance Alerts** (Pending ACRs + Pending Asset Declarations + Active Proceedings)
- **4 Recharts Cards (`GovChartCard`):**
  1. **Manpower by Grade Group** (Stacked Bar: Filled vs. Vacant across `Grade 1–9`, `Grade 10`, `Grade 11–16`, `Grade 17–20`)
  2. **12-Month Payroll Expenditure Trend** (Area Chart: Basic + Allowances vs. Deductions)
  3. **Leave Utilization Mix** (Donut Chart: Earned, Casual, Medical, Maternity, Ex-Bangladesh, R&R)
  4. **5-Year Retirement Cliff Forecast** (Bar Chart: Employees reaching retirement age per FY)

### 5.2 Employee Profile 360 (`/hrmis/employees/:id`)
Opened via the light-blue `Eye` icon on `Employee Directory`. Uses `DetailHeader360`:
- **Sticky Header:** Photo Avatar, Bold Name (EN + BN), Employee ID (`GOV-2026-0142`), GEMS ID, `GradeBadge` (`Grade 9 · Cadre`), Current Post & Office, `StatusPill` (`Active` / `On Leave` / `PRL` / `Suspended`), Retirement Countdown (`4 yrs 3 mos left`), and Quick Actions (`Edit PDS`, `Export GEMS JSON`, `Print Service Book`, `Issue Transfer/LPC`).
- **8 Internal Tabs (Allowed per `ui-instruction.md` inside Detail 360):**
  1. **Overview:** Personal Info (`MaskedPiiField` for NID, Mobile, Bank A/C), Family & Nominee split (100% validation bar), Education & FTC/Dept Exam status.
  2. **Service Book:** Chronological `EntityTimeline` + printable `ServiceBookLedger` with Memo No, Effective Date, and Order PDF for every appointment, confirmation, posting, promotion, and increment.
  3. **Leave & Attendance:** Live `1/11` & `1/12` Earned Leave ledger, Casual Leave balance, R&R 3-year cycle tracker, Ex-BD GO history, and monthly attendance summary.
  4. **ACR & Compliance:** Annual ACR/APAR status strip (grades restricted to `RO`/`APPROVER`/`HR`), Training records, and **Asset Declaration (সম্পদ বিবরণী)** yearly compliance table.
  5. **Payroll & Tax:** Current Pay Scale & Step, Pay Fixation history, Monthly Pay Slips, Festival/Boishakhi Bonuses, and Annual AIT Tax Certificate.
  6. **GPF & Pension:** GPF Balance + Slab Profit projection, Active Advances/Installments, PRL Date, and live Pension/Gratuity/18-Month Lump Grant preview.
  7. **Disciplinary:** Active/past proceedings (visible strictly to `LEGAL`, `HR`, `APPROVER` — masked for others).
  8. **Documents & Audit:** Categorized Document Vault + immutable `AuditTrailTable`.

### 5.3 Monthly Pay Bill & iBAS++ EFT Workspace (`/hrmis/payroll/pay-bill`)
- Select `Office` + `Billing Month/Year` → click **`GENERATE PAY BILL`**.
- Automatically pulls all active employees assigned to that office, excludes anyone with `LPC Issued (Released)` and blocks anyone with `LPC Pending Receipt`, applies **PRL Partial-Month Split** if PRL starts mid-month, deducts LWP/unauthorized absence, computes **House Rent (by Dhaka/City/Other tier)**, **Medical**, **Education**, **Tiffin/Washing/Charge Allowance**, **GPF Subscription**, **GPF/House/Car Advance Installments**, **Welfare Fund**, **Group Insurance**, and **AIT**.
- Shows month-over-month **Variance Inspector** (highlighting why total changed: new joining, increment, transfer, arrear, bonus).
- Approval workflow (`Payroll Officer Verify → Approving Authority Approve` — blocks self-approval) → unlocks **`EXPORT iBAS++ EFT CSV`** and **`PUBLISH PAY SLIPS TO ESS`**.

---

## 6. Complete Form & Field Specification (All 22 Universal Forms)

All forms use **React Hook Form + Zod**, wrapped in `FormSectionCard`, with **`h-10 rounded-xl bg-muted/20 text-xs font-bold`** inputs.

| # | Form Name | Exact Fields, Types & Zod Validation Rules |
| :-: | :--- | :--- |
| **1** | **Organogram & Post Setup** | `officeId` (req), `parentOfficeId` (opt), `officeType` (Ministry/Directorate/Field/Autonomous/Project), `wingOrBranch` (req), `postTitleEn` (req), `postTitleBn` (req), `postCode` (req unique), `grade` (1–20 req), `sanctionedCount` (req `>= 1`), `budgetType` (Revenue/Development Project), `recruitmentMode` (BCS Cadre/Non-Cadre PSC/Departmental/Direct/Deputation), `effectiveDate` (req), `memoNo` (req). |
| **2** | **Employee PDS & Nominee** | `fullNameEn` (req), `fullNameBn` (req), `photo` (req), `dob` (req, auto-computes retirement date), `isFreedomFighter` (bool — switches age 59→60), `nid` (req 10/13/17 digits), `tin` (opt 12 digits), `mobile` (req `/^01[3-9]\d{8}$/`), `email` (opt), `presentAddress` & `permanentAddress` (req), `maritalStatus`, `spouseName`, `children` (array: name, dob, isDisabled), `nominees` (array: name, relation, nid, sharePct — **Zod `.refine()` sum === 100%**), `bankName`, `branchName`, `accountNo` (req masked), `routingNo` (req 9 digits), `gemsId` (opt). |
| **3** | **Education & Mandatory Training** | `examTitle` (req), `institutionOrBoard` (req), `passingYear` (req 4-digit), `resultGpa` (req), `subject` (req), `certificateFile` (req), `ftcCompleted` (bool), `ftcBatchAndDate` (opt), `deptExamPassed` (bool). |
| **4** | **Vacancy Requisition & Circular** | `postId` (req), `requestedVacancies` (req `<= currentVacantCount`), `recruitmentAuthority` (PSC/Ministry Committee/Internal), `circularNo` (req), `publishDate` (req), `closingDate` (req `> publishDate`), `minAge` / `maxAge` (req), `qualificationCriteria` (req), `quotaBreakdown` (configurable JSON/rows), `examStages` (multi-select: Preliminary/Written/Viva/Practical). |
| **5** | **Candidate Shortlist & Merit** | `circularId` (req), `candidateName` (req), `nid` (req), `dob` (req — age validated against circular), `mobile` (req), `shortlistStatus` (Eligible/Rejected + reason), `writtenMarks` (num), `vivaMarks` (num), `totalMarks` (auto), `meritPosition` (num), `policeVerificationStatus` (Pending/Cleared/Objection), `medicalStatus` (Pending/Fit/Unfit). |
| **6** | **Appointment, Joining & Confirmation** | `candidateId` (opt) / `employeeId`, `appointmentMemoNo` (req), `appointmentDate` (req), `postId` (req — must be vacant), `joiningDate` (req), `joiningSession` (Forenoon/Afternoon), `probationMonths` (default 24), `serviceBookNo` (auto/req), `confirmationDate` (opt — checks FTC & Dept Exam), `confirmationMemoNo` (opt). |
| **7** | **Posting / Transfer Order** | `employeeId` (req), `currentPostId` (auto), `targetOfficeId` (req), `targetPostId` (req — vacant check), `transferType` (Administrative/Request/Rotation/Promotion), `effectiveDate` (req), `joiningTimeDays` (default 7), `taDaApplicable` (bool), `memoNo` (auto), `remarks` (req). |
| **8** | **LPC (ATC 5A), Release & Joining** | `postingOrderId` (req), `releaseDate` (req), `chargeHandedOver` (must be `true`), `assetClearanceChecked` (bool — Module 06 bridge), `lastPaidMonth` (req), `basicPayAtRelease` (auto), `nextIncrementDate` (auto), `gpfAccountNo` & `gpfRate` (auto), `activeLoansSummary` (auto), `earnedLeaveBalance` (auto), `lpcTrackingNo` (auto `LPC-YYYY-XXXXX`), `newOfficeJoiningDate` (req on receipt), `receivingOfficerId` (req). |
| **9** | **Deputation, Lien & Additional Charge** | `employeeId` (req), `assignmentType` (Deputation/Lien/Additional Charge/Current Charge), `hostOrganization` (req for Deputation), `targetPostId` (req for Charge), `startDate` (req), `endDate` (req `> startDate`), `retainLien` (bool), `salaryPayingOffice` (Parent/Host), `chargeAllowancePct` (auto 10% capped per rule if Additional Charge), `goMemoNo` (req). |
| **10** | **Leave & Ex-Bangladesh GO Application** | `employeeId` (auto/req), `leaveType` (Earned Full/Earned Half/Casual/Maternity/Medical/Rest & Recreation/Study/EOL-LWP), `isExBangladesh` (bool), `destinationCountry` (req if Ex-BD), `passportNo` & `passportExpiry` (req if Ex-BD), `fromDate` (req), `toDate` (req), `totalDays` (auto excluding holidays where applicable), `convertHalfToFullMedical` (bool — 2:1 rule), `reason` (req), `leaveAddress` & `contactMobile` (req), `relievingOfficerId` (req), `supportingDoc` (req for Medical/Maternity/Ex-BD), `goConditionsAccepted` (must be `true` if Ex-BD). |
| **11** | **Attendance Correction** | `employeeId` (auto/req), `date` (req), `originalStatus` (auto), `requestedStatus` (Present/On Official Duty/Tour), `reason` (req), `proofFile` (opt), `approverId` (req). |
| **12** | **ACR / APAR Assessment** | `assessmentYear` (req), `periodFrom` / `periodTo` (req), `employeeId` (auto), `reportingOfficerId` (req `!== employeeId`), `countersigningOfficerId` (req `!== reportingOfficerId`), `aparGoalsAndAchievements` (textarea — self), `competencyScores` (array of criteria, 1–4 or 1–100 scale), `overallGrade` (auto: Outstanding/Very Good/Good/Average/Below Average), `integrityRemarks` (req), `hasAdverseRemark` (bool), `adverseCommunicatedDate` (req if adverse), `employeeRepresentation` (textarea), `expungeDecision` (Retained/Expunged). |
| **13** | **Training & Asset Declaration** | **Training:** `title` (req), `institute` (req), `locationType` (Domestic/Foreign), `isMandatoryFtc` (bool), `startDate` / `endDate`, `nominees` (multi-select), `foreignGoMemoNo` (req if Foreign), `certificateFile`. **Asset Declaration:** `fiscalYear` (req), `immovableAssets` (array: type, location, acquisitionValue), `movableAssets` (array: type, value), `liabilities` (array: lender, amount), `declarationSigned` (must be `true`). |
| **14** | **Gradation List & Promotion Proposal** | `cadreOrPostGroup` (req), `grade` (req), `seniorityBasis` (Merit Position/Joining Date/Date of Confirmation), `rankedEmployees` (ordered array + override reason), `vacantHigherPosts` (auto), `eligibilityChecks` (auto: Service Years, ACR Threshold, No Active Major Proceeding, FTC Passed), `dpcMeetingDate` (req), `dpcRecommendation` (Recommended/Deferred/Not Recommended + reason). |
| **15** | **Annual Increment & Time Scale** | `employeeId` (req), `currentGrade` & `currentStep` (auto), `incrementDate` (default July 1 / configurable), `withheldByPenalty` (auto check from Disciplinary), `newStep` & `newBasicPay` (auto), `isHigherGradeOrTimeScale` (bool), `orderMemoNo` (req). |
| **16** | **Pay Fixation (iBAS++ Ready)** | `employeeId` (req), `fixationReason` (Initial Joining/Promotion/New Pay Scale/Higher Grade/Correction), `payScaleVersionId` (req), `grade` (1–20 req), `step` (req), `newBasicPay` (auto from table), `effectiveDate` (req), `previousBasicPay` (auto), `arrearCalculated` (auto), `ibasFixationRefNo` (opt), `verifiedByAccounts` (bool + remarks). |
| **17** | **Monthly Pay Bill** | `officeId` (req), `billMonth` (1–12 req), `billYear` (req), `billType` (Regular/PRL Partial/Festival Bonus/Boishakhi/Arrear), `employeeLines` (auto computed with override reason), `totalGross` / `totalDeductions` / `totalNet` (auto), `verifierId` (req), `approverId` (req `!== verifierId`), `eftBatchNo` (auto on approval). |
| **18** | **Allowance / Deduction Adjustment** | `employeeId` (req), `componentId` (req — Welfare/Group Insurance/AIT/House Rent Deduction/Utility/Charge Allowance/Loan), `entryType` (Allowance/Deduction), `amountOrPct` (req), `frequency` (Recurring/One-Time), `startMonth` (req), `endMonth` (opt), `orderMemoNo` (req), `remarks` (req). |
| **19** | **GPF Advance / Final Withdrawal** | `employeeId` (auto/req), `currentGpfBalance` (auto), `withdrawalType` (Refundable Advance/Non-Refundable Age 52+/Final Settlement), `purpose` (Medical/House Building/Education/Marriage/Retirement), `requestedAmount` (req — validated `<= 75%` or `80%` House Building), `installments` (12–48 req if Refundable), `monthlyRecovery` (auto), `existingAdvancesCount` (auto `<= 3`), `approvalRemarks`. |
| **20** | **Departmental Proceeding (Rules 2018)** | `employeeId` (req), `allegationGround` (Inefficiency/Misconduct/Desertion/Corruption/Subversion), `chargeFramingDate` (req), `chargeSheetFile` (req), `showCauseIssuedDate` (req), `replyDeadline` (req), `employeeReply` (textarea/file), `isSuspended` (bool), `suspensionDate` (opt), `subsistenceAllowancePct` (auto 50% basic + full allowances), `inquiryOfficerId` (req for Major), `hearingDate` (opt), `inquiryReportFile` (opt), `penaltyCategory` (Exonerated/Minor/Major), `specificPenalty` (enum per Rules 2018), `finalOrderMemoNo`, `appealFiled` (bool). |
| **21** | **PRL, Pension, Lump Grant & Family Pension** | `employeeId` (req), `caseType` (Regular Retirement/Voluntary 25+ Yr/Medical Invalidity/Death in Service-Family Pension), `dob` & `retirementDate` (auto), `qualifyingServiceYears` (auto), `prlStartDate` & `prlEndDate` (auto), `earnedLeaveForEncashment` (auto capped at `18 months` — blocked if compulsory retirement/resignation `<25y`), `lastBasicPay` (auto), `pensionPct` & `surrenderRate` (auto from Setup), `grossPension`, `netMonthlyPension`, `gratuityAmount`, `lumpGrantAmount` (all auto with visible formula), `checklistDocs` (Death Cert, Warishan, Non-Marriage, Form-3, LPC, GPF, Service Book), `ppoNo` (opt). |
| **22** | **Universal Institution & Rules Setup (Admin)** | **Institution:** `institutionNameEn/Bn`, `institutionType` (Ministry/Directorate/Autonomous/Project), `retirementAgeGeneral` (59/65), `retirementAgeFF` (60), `prlMaxMonths` (12), `lumpGrantMaxMonths` (18). **Pay Scale:** `scaleName` (`NPS 2015` / `NPS 2026`), `effectiveFrom`, `grades[1..20]` matrix. **GPF Profit Slabs:** `[{ upTo: 1500000, rate: 13 }, { upTo: 3000000, rate: 12 }, { upTo: Infinity, rate: 11 }]`. **Approval Chains:** `workflowType`, `steps[]`. |

---

## 7. Core TypeScript Domain Models & Stateful Mock Service Invariants

### 7.1 Key TypeScript Interfaces (`src/modules/hrmis-payroll/types/`)

```typescript
export type InstitutionType =
  | 'MINISTRY_DIVISION'
  | 'DIRECTORATE_DEPARTMENT'
  | 'AUTONOMOUS_STATUTORY'
  | 'DEVELOPMENT_PROJECT';

export type EmployeeStatus =
  | 'ACTIVE'
  | 'ON_LEAVE'
  | 'ON_DEPUTATION'
  | 'SUSPENDED'
  | 'PRL'
  | 'RETIRED'
  | 'SEPARATED';

export interface Employee {
  id: string;
  employeeCode: string;              // e.g. GOV-2026-0142
  gemsId?: string;                   // GEMS PDS identifier
  fullNameEn: string;
  fullNameBn: string;
  avatarUrl?: string;
  dob: string;
  isFreedomFighter: boolean;
  retirementDate: string;            // Auto-computed from Institution Profile
  nid: string;                       // Always masked in lists/exports
  mobile: string;
  email?: string;
  currentOfficeId: string;
  currentPostId: string;
  grade: number;                     // 1..20
  step: number;
  basicPay: number;
  cadreType: 'CADRE' | 'NON_CADRE' | 'DEPARTMENTAL' | 'PROJECT';
  budgetType: 'REVENUE' | 'DEVELOPMENT';
  status: EmployeeStatus;
  joiningDate: string;
  confirmed: boolean;
  ftcCompleted: boolean;
  deptExamPassed: boolean;
  lpcStatus: 'CLEAR' | 'ISSUED_AWAITING_JOIN' | 'PENDING_RECEIPT';
  lastRecreationLeaveDate?: string;  // 3-year R&R cycle anchor
  gpfAccountNo: string;
  gpfSubscriptionPct: number;        // 5..25
  gpfBalance: number;
  earnedLeaveFullDays: number;       // 1/11 accrual bucket
  earnedLeaveHalfDays: number;       // 1/12 accrual bucket
  casualLeaveUsedThisYear: number;   // Max 20/yr
  bankAccount: {
    bankName: string;
    branchName: string;
    accountNo: string;
    routingNo: string;
  };
}
```

### 7.2 Mandatory Client-Side Mock Service Invariants

1. **Zero Self-Approval & Step-Skip Prevention:** Every approval workflow (`Leave`, `Posting`, `ACR`, `Promotion`, `Pay Bill`, `GPF Advance`, `Pension`, `Disciplinary`) blocks `actorId === initiatorId` and enforces strict sequential `stepOrder`.
2. **LPC Double-Salary Lock:** `postingService.issueLpc()` transitions the employee to `lpcStatus: 'ISSUED_AWAITING_JOIN'` and removes them from the releasing office's next Pay Bill. `payrollService.generatePayBill()` excludes any incoming employee until `postingService.recordJoiningWithLpc()` completes.
3. **Prescribed Leave Rules 1959 Validation:** `leaveAttendanceService.submitLeave()` enforces Casual Leave `<= 20/yr` & `<= 10` continuous (`15` CHT), Earned Leave balance check (with `2:1` Half-to-Full medical conversion), R&R Leave `>= 15 days` & `>= 3 years` interval & non-PRL/non-project eligibility, and Ex-Bangladesh GO mandatory 5-condition acceptance.
4. **PRL Partial-Month Split & Lump Grant Guard:** `payrollService.generatePayBill()` splits salary lines automatically if `prlStartDate` falls mid-month; `retirementService.calculateSettlement()` blocks 18-Month Lump Grant on compulsory retirement or voluntary resignation `< 25 years`.
5. **GPF Slab-Based Profit & Age 52+ Rule:** `retirementService.projectGpfProfit()` computes tiered profit (`13% / 12% / 11%` from configurable slabs); `submitGpfAdvance()` blocks Non-Refundable Advance if employee age `< 52`.
6. **PII Masking & Immutable Audit Trail:** `employeeService.getList(role)` masks NID, Mobile, and Bank Account unless explicitly unmasked with a logged justification reason. Every state mutation appends an `AuditEntry`.
7. **Rich Bilingual Seed Data (`seedData.ts`):** Pre-seed **24 realistic employees** across a sample Ministry HQ + 2 Field Offices (Grades 1–20, Cadre & Non-Cadre), **35 Sanctioned Posts** (5 Vacant), 2 active Recruitments, 2 Transfers (1 with LPC Issued awaiting joining), 6 Leave applications (including 1 Ex-Bangladesh GO & 1 R&R Leave), 1 ACR cycle with an adverse remark case, 1 Asset Declaration cycle, 1 Draft Monthly Pay Bill with 1 PRL partial-month employee, 2 GPF Advances, 2 Pension/Family Pension cases, and 2 Departmental Proceedings (1 Minor, 1 Suspended Major).

---

## 8. Google Antigravity IDE 6-Phase Execution Plan

Build sequentially in Google Antigravity IDE. Each phase must pass `tsc --noEmit` (zero errors) before starting the next.

| Phase | Build Scope | Verification Gate |
| :-: | :--- | :--- |
| **Phase 1: Foundation, Universal Config & Seed** | Promote `GradeBadge.tsx` to `src/components/shared/feedback/`. Create `src/modules/hrmis-payroll/types/*`, `module.config.ts` (54 entries + 10-role RBAC), `useHrmisStore.ts` (`pakiza_gov360_hrmis_v1`), and bilingual `seedData.ts`. | `tsc --noEmit` passes; Sidebar renders all 14 menus at `224px`; Demo Role Switcher filters menus accurately. |
| **Phase 2: Statutory Calculation Engines & Services** | Implement all 11 mock services + `useLeaveCalculator` (`1/11` & `1/12` + R&R + Ex-BD GO) + `usePayrollCalculator` (effective-dated Pay Scale, PRL partial split, GPF slab profit, Pension/Gratuity/18m Lump Grant, LPC lock). | Console/smoke test confirms LPC double-salary lock, R&R 3-yr guard, GPF age-52+ rule, Lump Grant block, and `localStorage` persistence. |
| **Phase 3: Dashboard, My Desk, Organogram & Employee 360** | Build Executive Dashboard (6 KPIs + 4 Recharts), 4 My Desk pages, 4 Organogram/Posts pages (`OrganogramTreeView`), 3 Employee Register pages (HRIS Screenshot Pattern), and `EmployeeProfile360` (8 tabs + `ServiceBookLedger`). | Personnel List matches locked screenshot pattern; Profile 360 renders all 8 tabs; PII masking logs to Audit Trail; GEMS PDS JSON exports cleanly. |
| **Phase 4: Recruitment, Posting/LPC & Attendance/Leave** | Build 4 Recruitment pages (Forms 4–6), 4 Posting/Transfer pages (Forms 7–9 + printable `LpcCertificateCard`), and 4 Attendance/Leave pages (Forms 10–11 + Ex-BD GO & R&R workflow). | End-to-end Joining → Transfer Order → LPC Issue → New Office Joining verified; Leave approval deducts exact balance. |
| **Phase 5: ACR, Asset Declaration, Promotion, Payroll & Retirement** | Build 4 ACR/Training/Asset Declaration pages (Forms 12–13), 4 Promotion/Increment pages (Forms 14–15), 5 Payroll pages (Forms 16–18 + `PaySlipDocument` + iBAS++ EFT CSV), and 4 GPF/PRL/Pension pages (Forms 19, 21 + `PensionFormulaBreakdown`). | Monthly Pay Bill generates with PRL split & variance check; EFT CSV downloads; Pension/Gratuity/Lump Grant math matches formula breakdown. |
| **Phase 6: Disciplinary, Reports, Universal Settings & ESS Portal** | Build 3 Disciplinary/Legal pages (Form 20 + Subsistence Allowance), 5 Report pages (with drilldown + Audit Trail), 5 Universal Settings pages (Form 22), and all 8 `/ess/*` Employee Self-Service pages inside `EmployeePortalShell`. | Switching Institution Type (`Ministry` vs `Autonomous`) dynamically updates retirement age & rules; ESS Portal has zero ERP leaks; full EN/BN toggle verified. |


---

## 9. Business Analysis Audit & Statutory Gap Addendum (`business-analyst` + 7 BA Skills)

> **Audit Date:** 2026-12-28 | **Scope:** Bangladesh Government HRMIS & Payroll (Frontend-Only Prototype)  
> **Skills Applied:** `business-analyst`, `requirements-gap-auditor`, `ambiguity-hunter`, `business-rule-extractor`, `edge-case-elicitor`, `acceptance-criteria-writer`, `stakeholder-register` / `raci-matrix`, `moscow-prioritisation`.

### 9.1 Requirements Gap Audit (`requirements-gap-auditor`)

| Category | Status | Gap Identified | Required Remediation (Added to Build Scope) |
| :--- | :---: | :--- | :--- |
| **Recruitment Quota (MoPA July 2024 Circular)** | Absent | Form #4 says `"quotaBreakdown (configurable)"` without Bangladesh's updated default split | Pre-seed default quota template: **93% Merit**, **5% Freedom Fighter Children**, **1% Ethnic Minority**, **1% Physically Challenged & Third Gender** (configurable for future circulars). |
| **Passport NOC (অনাপত্তি সনদ)** | Absent | Only Ex-Bangladesh Leave GO exists; officers also apply for standalone **Passport NOC** (MoHA format) | Add `PASSPORT_NOC` request type inside `Leave / NOC` workflow with printable GO/NOC A4 template. |
| **Universal Pension Scheme (Autonomous / New Joiners)** | Absent | Only legacy `GPF + Govt Pension` vs `CPF + Gratuity` mentioned | Add `UNIVERSAL_PENSION_PROTTOY` option in `Institution Profile` (`Settings → Institution & Service Rules`). |
| **Deputation LSC & PC Tracking** | Absent | Transfer/Deputation lacks **Leave Salary Contribution (LSC)** and **Pension Contribution (PC)** tracking | Add `lscAmountBdt`, `pcAmountBdt`, `contributionBearingEntity` fields to Form #9. |
| **Death-in-Service Immediate Welfare Grant** | Absent | Only Family Pension is modeled; immediate **Funeral / Burial Grant & Welfare Fund Lump Grant** is missing | Add `immediateGrantBdt` + `welfareFundClaimStatus` fields to Form #21 (`Death in Service` case type). |
| **PSR Tax Return Proof (Income Tax Act 2023 Sec 264)** | Absent | Payroll tracks AIT deduction, but not **Proof of Submission of Return (PSR)** compliance | Add `psrSubmitted`, `psrFiscalYear`, `psrAckNo` fields to Employee `Payroll & Tax` tab & AIT report. |
| **Confirm-Before-Action Guard (`useConfirm()`)** | Weak | Irreversible actions (`Approve Pay Bill`, `Issue LPC`, `Close Pension`, `Major Penalty`, `Reset Settings`) lack explicit confirmation requirement | Mandate global `useConfirm()` modal (`z-[60]`/`z-[70]`) on **every** Save, Submit, Approve, Return, Reject, Issue, Lock, Close, and Delete action. |
| **Standard Printable Govt Forms (`GovRecordViewModal`)** | Weak | Only `LPC` and `Pay Slip` printable views named | Reuse `GovRecordViewModal` for **Transfer Order**, **Ex-BD Leave GO**, **Passport NOC**, **Show-Cause Notice**, **Suspension Order**, **Confirmation Order**, and **NOC**. |
| **Proxy / Acting Approver Delegation** | Weak | No fallback when `RO` / `APPROVER` is on leave or foreign training | Add `delegateOfficerId` + date window in `My Desk` / `Workflows` so approval chains never deadlock. |
| **Legacy Opening Balance Cutover** | Weak | No way to load pre-existing EL Full/Half, GPF balance, or active loans on Go-Live | Add `Opening Balance Entry / CSV Import` card in `Settings → Integrations`. |
| **iBAS++ Rounding & Precision Rule** | Weak | No numeric rounding rule specified | Lock treasury rounding rule: **round half-up to nearest 1 BDT** per line component (`Math.round()`), and compute net as `sum(roundedGross) - sum(roundedDeductions)`. |
| **Live External Gateways (NID, ZKTeco, EFTN, SMS)** | Deferred | Frontend-Only constraint | Keep mocked with explicit `[DEMO / MOCK]` badges and JSON/CSV export hooks ready for future API swap. |

---

### 9.2 Ambiguity Resolution Register (`ambiguity-hunter`)

| # | Original Spec Wording | Risk / Ambiguity | Tighter, Testable Rewrite |
| :-: | :--- | :--- | :--- |
| **A-01** | `"Grade 1–20"` & `"Cadre/Non-Cadre"` | Unclear class grouping for reports & rules | Map explicitly: `Grades 1–9` = Class I (Gazetted), `Grade 10` = Class II, `Grades 11–16` = Class III (Staff), `Grades 17–20` = Class IV (Support). Keep `cadreType` independent of grade. |
| **A-02** | `"chargeAllowancePct (auto 10% capped per rule)"` | Cap amount and minimum duration omitted | Configure `chargeAllowancePct = 10`, `chargeAllowanceCapBdt` (default `1500` or user-set), and `minChargeDays = 15` (no allowance for leave > 15 days). |
| **A-03** | `"House Rent (by Dhaka/City/Other tier)"` | Exact slab percentages missing | Store editable tier table in `Pay Scale Setup` (`Dhaka Metro`, `City Corp / Divisional HQ`, `District / Other` mapped by basic pay slab `40%–65%` per NPS 2015). |
| **A-04** | `"Festival Bonus (2× Basic)"` | Unclear religion split & pensioner/PRL handling | Apply `1× Basic` per eligible festival (max `2/year` per employee: Eid-ul-Fitr + Eid-ul-Azha, or Durga Puja, or Buddha Purnima / Christmas) + separate flag for `PRL / Pensioner` bonus. |
| **A-05** | `"overallGrade (1–4 or 1–100 scale)"` | Dual scales break chart aggregation | Store canonical `scoreNumeric` (`0–100`); derive label (`90+ Outstanding`, `80–89 Very Good`, `70–79 Good`, `60–69 Average`, `<60 Below Average`). Display legacy 1–4 equivalent only as subtitle. |
| **A-06** | `"age 52+"` (GPF Non-Refundable) | Entering 52nd year vs completed 52 years | Enforce **completed 52 full years** on application date (`today >= dob + 52 years`). |
| **A-07** | `"max 4 months; extendable to 6 months"` | Calendar days vs working days ambiguity | Use **120 calendar days** standard cap and **180 calendar days** for medical/pilgrimage/study/recreation. |

---

### 9.3 Business Rules Register (`business-rule-extractor`)

| Rule ID | Condition (`IF … THEN …`) | Source | Type |
| :---: | :--- | :--- | :---: |
| **BR-01** | IF `actorId === initiatorId` THEN block Approve/Verify action and log violation | Internal Control / Audit | Confirmed |
| **BR-02** | IF `lpcStatus === 'ISSUED_AWAITING_JOIN'` THEN exclude employee from releasing office Pay Bill | Audit Code App. 3 / iBAS++ | Confirmed |
| **BR-03** | IF `lpcStatus === 'PENDING_RECEIPT'` THEN block employee from receiving office Pay Bill | Audit Code App. 3 / iBAS++ | Confirmed |
| **BR-04** | IF `leaveType === 'CASUAL'` AND (`requestedDays > 10` [non-CHT] OR `usedThisYear + requestedDays > 20`) THEN block submission | Prescribed Leave Rules 1959 | Confirmed |
| **BR-05** | IF `leaveType === 'RECREATION'` AND (`earnedLeaveFullDays < 15` OR `yearsSinceLastRR < 3` OR `status === 'PRL'` OR `budgetType === 'DEVELOPMENT'`) THEN block sanction | SRO R&R Leave Rules 1979 | Confirmed |
| **BR-06** | IF `isExBangladesh === true` AND (`goConditionsAccepted !== true` OR `passportExpiry < toDate`) THEN block sanction | MoPA Ex-BD GO Rules | Confirmed |
| **BR-07** | IF `withdrawalType === 'NON_REFUNDABLE'` AND `completedAgeYears < 52` THEN block GPF withdrawal | GPF Rules | Confirmed |
| **BR-08** | IF `withdrawalType === 'REFUNDABLE'` AND `purpose !== 'HOUSE_BUILDING'` AND `requestedAmount > 0.75 * gpfBalance` THEN block (`0.80` for House Building) | GPF Rules | Confirmed |
| **BR-09** | IF `caseType === 'COMPULSORY_RETIREMENT_PENALTY'` OR (`caseType === 'VOLUNTARY'` AND `qualifyingYears < 25`) THEN set `lumpGrantAmount = 0` | Pension & Leave Encashment Rules | Confirmed |
| **BR-10** | IF `isSuspended === true` THEN set `subsistenceAllowance = round(0.50 * basicPay) + fullEligibleAllowances` and freeze annual increment | Discipline & Appeal Rules 2018 | Confirmed |
| **BR-11** | IF `penaltyCategory === 'MAJOR'` AND (`inquiryOfficerId` missing OR `hearingDate` missing) THEN block final penalty order | Discipline & Appeal Rules 2018 | Confirmed |
| **BR-12** | IF `payBill.status === 'DISBURSED'` THEN lock record immutable; adjustments require a new `SUPPLEMENTARY` / `ARREAR` bill | Treasury Rules / iBAS++ | Confirmed |
| **BR-13** | IF `nominees.length > 0` AND `abs(sum(sharePct) - 100) > 0.001` THEN block PDS save | Nominee Validation | Confirmed |
| **BR-14** | IF `reportingOfficerId === employeeId` OR `countersigningOfficerId === reportingOfficerId` THEN block ACR cycle assignment | ACR/APAR Rules | Confirmed |
| **BR-15** | IF `prlStartDate` falls mid-month THEN auto-split Pay Bill row into `ACTIVE_DAYS` + `PRL_DAYS` segments | iBAS++ Behavior | Confirmed |
| **BR-16** | IF `isFreedomFighter === true` THEN `retirementAge = institution.retirementAgeFF` (default `60`), else `institution.retirementAgeGeneral` (default `59`) | Public Service Act 2018 | Confirmed |

---

### 9.4 Critical Edge-Case Catalogue (`edge-case-elicitor`)

| ID | Scenario | Expected System Behavior |
| :---: | :--- | :--- |
| **EC-01** | Employee transfers mid-month and LPC is still pending on Pay Bill generation day | Releasing office pays up to release date only after LPC issued; receiving office sees `Blocked — LPC Pending Receipt` badge. |
| **EC-02** | Employee suspended on the 14th of the month | Split bill line: Days 1–13 at 100% Basic, Days 14–end at 50% Basic subsistence + full eligible allowances. |
| **EC-03** | Employee turns 59 (or 60 FF) on a Friday / Gazetted Holiday | Retirement date stays exact statutory date; PRL starts the following day (`dob + retirementAge`). |
| **EC-04** | Employee requests R&R Leave with `Full EL = 10d` and `Half EL = 40d` | Block R&R Leave — `2:1` Half-to-Full conversion is allowed on **Medical Certificate only**, not for R&R. |
| **EC-05** | Nominee shares entered as `33.33 + 33.33 + 33.34` vs `33.33 × 3` | Accept `100.00` (epsilon `±0.001`); reject `99.99` with inline delta hint (`"Remaining: 0.01%"`). |
| **EC-06** | Employee dies while on PRL (before final retirement) | Allow switching case to `FAMILY_PENSION`, unlock Warishan/Death/Non-Marriage checklist, trigger immediate grant line. |
| **EC-07** | Disbursed Pay Bill contains an erroneous overtime or allowance | Keep original bill immutable; show **`Create Arrear / Recovery Adjustment`** button pointing to Form #18. |
| **EC-08** | Duplicate NID, GEMS ID, or Bank Account entered on Joining (Form #6) | Hard warning / duplicate block showing existing Employee ID. |
| **EC-09** | Retroactive Pay Fixation spanning previous Fiscal Year | Auto-flag `crossFyArrear: true` so Accounts verifies prior-year budget code. |
| **EC-10** | Employee applies for Backdated Ex-Bangladesh Leave after departure date | Block by default; allow only with `SUPER_ADMIN` / `HOE` exception reason logged to Audit Trail. |

---

### 9.5 Testable Acceptance Criteria (`acceptance-criteria-writer`)

```gherkin
AC-01 [LPC Double-Salary Lock]
  Given Employee GOV-2026-0142 has Transfer Order posted to Chattogram Office
  When HQ Office clicks "Issue LPC" (Form #8) and confirms via modal
  Then lpcStatus becomes "ISSUED_AWAITING_JOIN", LPC Tracking No is generated
   And HQ's next Monthly Pay Bill excludes GOV-2026-0142
   And Chattogram's Pay Bill blocks GOV-2026-0142 until "Record Joining with LPC" completes.

AC-02 [R&R Leave 3-Year & Balance Guard]
  Given an employee has earnedLeaveFullDays < 15 OR lastRecreationLeaveDate < 3 years ago
  When submitting Leave Type = "Rest & Recreation"
  Then submission is blocked with exact inline reason showing current EL balance and next eligible date.

AC-03 [GPF Age 52+ Non-Refundable Rule]
  Given an employee's completed age is 51 years 11 months
  When requesting GPF withdrawalType = "NON_REFUNDABLE"
  Then form validation blocks submit and displays the exact date the employee turns 52.

AC-04 [Zero Self-Approval]
  Given active user is the initiator of a Pay Bill / Leave / Promotion / GPF Advance
  When viewing the Approval action bar
  Then the Approve button is disabled with tooltip "Self-approval prohibited".

AC-05 [Major Penalty Procedural Gate]
  Given a Departmental Proceeding proposes penaltyCategory = "MAJOR"
  When inquiryOfficerId or hearingDate is empty
  Then final order submission is blocked citing Discipline & Appeal Rules 2018.

AC-06 [18-Month Lump Grant Eligibility]
  Given a Pension Case has caseType = "COMPULSORY_RETIREMENT_PENALTY"
  When PensionFormulaBreakdown calculates settlement
  Then lumpGrantAmount displays 0 BDT with statutory block explanation.

AC-07 [Disbursed Pay Bill Immutability]
  Given a Monthly Pay Bill status is "DISBURSED"
  When an Accounts officer opens the bill
  Then Edit/Delete controls are hidden and only "Export iBAS++ EFT", "Print", and "Create Adjustment Bill" appear.

AC-08 [PII Masking & Audit Reveal]
  Given any role views Employee Directory or exports CSV
  Then NID, Mobile, and Bank Account render masked
   And clicking "Reveal" triggers ConfirmDialog and appends an immutable PII_REVEAL AuditEntry.
```

---

### 9.6 Stakeholder Register & RACI Matrix (`stakeholder-register` / `raci-matrix`)

| Stakeholder / Role | Influence | Primary Interest / Concern | Key Risk |
| :--- | :---: | :--- | :--- |
| **MoPA / Establishment (`EST`)** | High | Organogram accuracy, vacancies, gradation, FTC/confirmation, ACR | Outdated sanctioned posts / invalid quota split |
| **Accounts / Finance (`ACC` / iBAS++)** | High | Accurate Pay Bill, zero double-salary, AIT, GPF profit, EFT reconciliation | Rounding drift / missing LPC / unauthorized change |
| **Approving Authority (`APPROVER` / HOE)** | High | Fast, compliant sign-offs, executive dashboards, retirement cliff visibility | Self-approval / bypassed steps |
| **HR Officer (`HR`)** | High | Employee PDS, leave balances, R&R, Ex-BD GO, training, GEMS sync | Incomplete Service Book / wrong EL accrual |
| **Reporting Officer (`RO`)** | Medium | Team attendance, leave recommendations, fair ACR scoring | Deadlocked approvals when on leave |
| **Legal / Disciplinary (`LEGAL`)** | High | Rules 2018 compliance, show-cause deadlines, Tribunal/Court cases | Procedural defect invalidating penalty |
| **Field Office User (`FIELD`)** | Medium | Simple daily attendance, local joining/release, printable LPC | Complex UI / slow filters |
| **Employee (`ESS`)** | Medium | Transparent Pay Slips, GPF statement, Leave balance, privacy | Seeing other employees' data or confidential ACR |
| **Auditor / CAG (`AUD`)** | High | Immutable audit trail, zero paper/shadow overrides, reconciliation | Missing field diffs or editable disbursed bills |

**RACI Summary** (`R` = Responsible, `A` = Accountable, `C` = Consulted, `I` = Informed):

| Core Workflow | HR | EST | ACC | RO | LEGAL | APPROVER | AUD | ESS |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Organogram & Post Changes | C | **R** | I | I | — | **A** | I | — |
| Employee PDS & Service Book | **R** | C | I | I | I | **A** | I | C |
| Recruitment & Quota Compliance | **R** | C | I | — | I | **A** | I | — |
| Posting, Transfer & LPC Gate | **R** | C | **R** | I | — | **A** | I | I |
| Leave, R&R & Ex-Bangladesh GO | C | I | I | **R** | — | **A** | I | **R** (apply) |
| ACR / APAR & Asset Declaration | C | I | — | **R** | I | **A** | I | **R** (self) |
| Monthly Pay Bill & iBAS++ EFT | C | I | **R** | — | — | **A** | I | I |
| GPF Advances & PRL / Pension | C | I | **R** | — | I | **A** | I | **R** (apply) |
| Departmental Proceedings (2018) | C | I | I | C | **R** | **A** | I | I |

---

### 9.7 MoSCoW Prioritisation (`moscow-prioritisation`)

| Priority | Features / Scope | Rationale |
| :---: | :--- | :--- |
| **Must Have (Release 1)** | Universal Institution Profile, Organogram & Posts, Employee Directory + Profile 360 (8 tabs), Service Book, Recruitment + Quota (93/5/1/1), Transfer + **LPC Gate**, Prescribed Leave (`1/11`, `1/12`, CL, Maternity, R&R, Ex-BD GO), Monthly Pay Bill + **PRL Split** + iBAS++ EFT CSV, GPF Slab Profit & Age 52+ rule, PRL/Pension/18m Lump Grant, Disciplinary Rules 2018, Global `useConfirm()`, PII Masking + Audit Trail, **8 ESS routes** | Statutory Bangladesh Govt compliance & core end-to-end payroll/HR integrity. |
| **Should Have (Release 1.5)** | Standalone **Passport NOC**, **Universal Pension (Prottoy)** toggle, **Deputation LSC/PC** ledger, **PSR Tax Return** compliance tracker, **Proxy Approver Delegation**, **Opening Balance CSV Import**, **GEMS PDS JSON export**, immediate **Death-in-Service Funeral Grant** | High operational value for autonomous bodies, deputations, and live ministry rollout. |
| **Could Have (Release 2)** | Bilingual print PDF branding variants per Ministry, interactive ACR calibration bell-curve chart, bulk SMS preview composer, multi-year budget projection simulator | Enhances UX & executive polish without blocking core HR/Payroll flows. |
| **Won't Have (Frontend-Only)** | Live ZKTeco biometric device sync, live iBAS++/Sonali/EFTN API calls, live NID/e-KYC verification, real SMS/Email gateway | Explicitly out of scope for Frontend-Only mock prototype. |

---

### 9.8 Business Analyst KPI Framework (`business-analyst`)

| KPI | Target | Measurement / Dashboard Card |
| :--- | :---: | :--- |
| **Post Occupancy Rate** | `≥ 85%` | `Filled Posts / Sanctioned Posts × 100` |
| **LPC Turnaround SLA** | `≤ 5 working days` | Avg days from Transfer Order → LPC Issued |
| **Double-Salary Prevention** | `0 incidents` | Blocked Pay Bill entries with pending LPC |
| **Monthly Pay Bill On-Time Rate** | `100% by 28th` | Disbursed date vs month-end cutoff |
| **ACR & Asset Declaration Compliance** | `≥ 95%` | Submitted / Total Active Employees |
| **PRL Readiness Lead Time** | `≥ 90 days prior` | Cases initiated 3+ months before PRL |
| **Pension Settlement Time** | `≤ 30 working days` | Retirement date → PPO Issued |


---

## 10. Zero-Duplication Master Blueprint: Forms, Fields & BD Govt Official Views

### 10.1 Zero-Duplication Reuse Matrix (`deliverable-consistency-check`)

Every UI primitive below has **ONE canonical location**. **No module-local duplicate** of these components may be created inside `src/modules/hrmis-payroll/`:

| Capability | Canonical Shared Path (Reuse Only) | HRMIS Usage |
| :--- | :--- | :--- |
| Table + Sort + Search + CSV/Print | `src/components/shared/data-table/DataTable.tsx` | All 54 Officer list screens |
| Page Header / Breadcrumb / Pills | `src/components/shared/page-header/PageHeader.tsx` | All 54 Officer screens |
| Official BD Govt Printable A4 View | `src/components/shared/feedback/GovRecordViewModal.tsx` | All 12 Official Govt Print Views (§10.2) |
| Global "Are You Sure?" Confirmation | `src/components/shared/feedback/ConfirmProvider.tsx` (`useConfirm()`) | Every Save, Submit, Approve, Return, Issue, Lock, Close, Delete |
| Modal Shell | `src/components/shared/feedback/ViewModal.tsx` | Profile 360, Add/Edit Forms |
| Searchable Dropdown (Zero raw `<select>`) | `src/components/shared/form/FormSelect.tsx` | All forms & filter bars |
| PII Masking + Audit Reveal | `src/components/shared/forms/MaskedPiiField.tsx` | NID, Mobile, Bank A/C, Asset Declaration |
| Statutory Sensitivity Badge | `src/components/shared/feedback/SensitivityBadge.tsx` | ACR, Asset Declaration, Disciplinary |
| Status / Approval / SLA | `src/components/shared/feedback/StatusPill.tsx`, `ApprovalChainStrip.tsx`, `SlaCountdownBadge.tsx` | All approval & case queues |
| **ONLY New Shared Component** | `src/components/shared/feedback/GradeBadge.tsx` | `Grade 1–20` + Class (`I–IV`) + Cadre/Non-Cadre pill |

---

### 10.2 Complete Bangladesh Government Official Printable Views (12 Standard A4 Formats)

Every official document below renders inside `GovRecordViewModal` with the standard **Bangladesh Government A4 layout**:
- **Top Header:** `গণপ্রজাতন্ত্রী বাংলাদেশ সরকার` • Ministry / Directorate / Office Name • Wing/Section
- **Reference Strip:** `স্মারক নং (Memo No)` (left) • `তারিখ / Date (Bangla + English)` (right) • Classification Pill (`PUBLIC` / `INTERNAL` / `CONFIDENTIAL`)
- **Structured Body:** Key-value official table (no casual card clutter) + exact statutory clause reference
- **Signatory Block:** `প্রস্তুতকারী (Prepared By)` → `যাচাইকারী (Verified By)` → `অনুমোদনকারী (Approved By)`
- **Distribution (`অনুলিপি`):** Standard copy-to list where applicable

| # | Official Govt Document / Form | Standard Ref / Format | Key Sections Rendered in `GovRecordViewModal` |
| :-: | :--- | :--- | :--- |
| **1** | **Last Pay Certificate (LPC)** | **Bangladesh Form ATC 5A** | Tracking No, Employee ID, Grade/Step, Basic Pay, Next Increment Date, GPF A/C & Balance, Welfare/Group Insurance, Active Loans, EL Full/Half Balance, Releasing & Receiving Office Sign-Off |
| **2** | **Monthly Pay Slip & Salary Certificate** | **iBAS++ Pay Slip + QR Verify** | Earnings (`Basic`, `House Rent`, `Medical`, `Education`, `Tiffin/Charge`), Deductions (`GPF`, `Welfare`, `Group Ins`, `AIT`, `Loan Installment`), Net Payable (in figures + words), Bank/EFT Ref |
| **3** | **Annual AIT Tax Certificate** | **Income Tax Act 2023** | Employee TIN & PSR Status, FY Gross Taxable Income, Allowable Deductions, Total Tax Deducted at Source (Challan Refs) |
| **4** | **Digital Service Book Extract** | **Service Book (Form B)** | Personal & Nominee Summary (masked), FTC/Dept Exam Status, Chronological Posting / Promotion / Increment / Leave / Disciplinary Ledger |
| **5** | **Posting / Transfer Order (বদলি আদেশ)** | **Official GO / Office Order** | Memo No, Employee(s), Current Post → Target Office & Post, Joining Time Days, TA/DA Applicability, Release & LPC Instruction, Distribution (`অনুলিপি`) |
| **6** | **Ex-Bangladesh Leave GO (বহিঃবাংলাদেশ ছুটি)** | **MoPA Standard GO** | Country, Passport No & Expiry, Travel Dates (35-day window), Leave Type/R&R Conversion, **All 5 Mandatory Statutory Conditions** printed verbatim |
| **7** | **Passport NOC (অনাপত্তি সনদ)** | **MoHA / Passport Dept Format** | Employee Name, Father/Mother/Spouse, NID, Office/Designation, Permanent Address, Purpose, Validity (6 months), Authorized Seal Block |
| **8** | **Confirmation / Promotion Order** | **Establishment GO** | Memo No, DPC Date, Grade/Step Transition, Effective Date, FTC & Dept Exam Verification Line, Distribution (`অনুলিপি`) |
| **9** | **Show-Cause Notice (কারণ দর্শানোর নোটিশ)** | **Rules 2018 Format** | Charge Sheet Ref, Specific Allegation Ground, Reply Deadline Days, Instruction for Personal Hearing Request, Sealed Confidentiality Banner |
| **10** | **Suspension / Final Penalty Order** | **Rules 2018 Format** | Suspension Effective Date, Subsistence Allowance (`50% Basic + Full Allowances`), Inquiry Officer Findings Summary, Minor/Major Penalty Clause |
| **11** | **PRL, 18-Month Lump Grant & Pension Order (PPO)** | **CAO / iBAS++ Pension Form** | Qualifying Service Years, Last Basic Pay, Step-by-Step Formula Breakdown (Surrender Rate, Gross/Net Pension, Gratuity, Lump Grant), Family Pension Checklist Status |
| **12** | **GEMS PDS Profile Sheet** | **`gems.gov.bd` Compatible** | Grade 1–20, Cadre/Batch, Education, Foreign/Local Training, Posting History, D-ACR Status (JSON export + Printable A4) |

---

### 10.3 Canonical Form Register (25 Exact Forms — Zero Duplicate Fields)

Forms **#1–#22** remain the canonical core forms from **§6**, with the **delta updates** below and **3 new non-overlapping forms (#23–#25)** so every government gap from §9 is captured in **one exact place**:

#### Delta Updates to Existing Forms (§6)
- **Form #4 (Vacancy Requisition & Circular):** Default `quotaBreakdown` pre-seeded to **93% Merit / 5% FF Children / 1% Ethnic Minority / 1% Challenged & Third Gender** (editable per circular).
- **Form #9 (Deputation, Lien & Additional Charge):** Add `lscAmountBdt` (Leave Salary Contribution), `pcAmountBdt` (Pension Contribution), `contributionBearingEntity`, `chargeAllowanceCapBdt`, `minChargeDays` (`15`).
- **Form #12 (ACR / APAR):** Lock canonical internal `scoreNumeric` (`0–100`) mapped to grade labels; store legacy `1–4` scale as derived display only.
- **Form #17 (Monthly Pay Bill):** Enforce `Math.round()` per line component (iBAS++ rounding rule) and `DISBURSED` immutability (supplementary/arrear bill only after disbursement).
- **Form #21 (PRL, Pension & Family Pension):** Add `immediateGrantBdt` (Funeral/Burial + Welfare Fund Lump Grant) and `welfareFundClaimStatus` for `Death in Service` cases.
- **Form #22 (Universal Institution & Rules Setup):** Add `UNIVERSAL_PENSION_PROTTOY` to `pensionScheme` enum (`GOVT_PENSION_GPF` | `CPF_GRATUITY` | `UNIVERSAL_PENSION_PROTTOY`).
- **Employee `Payroll & Tax` Tab (linked to Form #16/#18):** Add `psrSubmitted` (boolean), `psrFiscalYear`, `psrAckNo` (Income Tax Act 2023 Sec 264 compliance).

#### 3 New Forms Added (Zero Overlap with #1–#22)
| # | Form Name & Route | Exact Fields, Types & Validation Rules |
| :-: | :--- | :--- |
| **23** | **Standalone Passport NOC** (`/hrmis/attendance/leave-apps` & `/ess/leave`) | `employeeId` (auto/req), `nocPurpose` (Official / Personal / Medical / Pilgrimage), `fatherName` (req), `motherName` (req), `passportType` (Ordinary / Official / Diplomatic), `previousPassportNo` (opt), `validUntil` (auto `+6 months`), `forwardingOfficerId` (req), `memoNo` (auto), `declarationAccepted` (must be `true`). |
| **24** | **Proxy / Acting Approver Delegation** (`/hrmis/my-desk/inbox` & `/hrmis/settings/workflows`) | `principalOfficerId` (req), `delegateOfficerId` (req `!== principalOfficerId`), `workflowScopes` (multi-select: Leave / Transfer / ACR / Pay Bill / GPF / Pension), `fromDate` (req), `toDate` (req `>= fromDate`), `reason` (req: Leave / Foreign Training / Official Tour), `officeOrderMemoNo` (opt), `isActive` (boolean). |
| **25** | **Legacy Opening Balance Import** (`/hrmis/settings/integrations`) | `employeeId` (req), `asOfDate` (req), `openingElFullDays` (num `>= 0`), `openingElHalfDays` (num `>= 0`), `openingGpfBalanceBdt` (num `>= 0`), `activeHouseLoanBalanceBdt` (num `>= 0`), `activeCarLoanBalanceBdt` (num `>= 0`), `lastRecreationLeaveDate` (opt date), `sourceFileRef` (CSV/manual note), `verifiedByAccounts` (bool — triggers Audit Log). |

---

### 10.4 Verification Summary (Zero Duplication Guarantee)
- **Officer Routes:** Exactly **54** routes (14 main menus — **zero** redundant status-split pages).
- **Employee Self-Service Routes:** Exactly **8** routes under `/ess/*` (**zero** ERP navigation leaks).
- **Forms:** Exactly **25** canonical forms (#1–#22 core + #23 Passport NOC + #24 Proxy Delegation + #25 Opening Balance Cutover).
- **Official Printable A4 Views:** Exactly **12** standardized Bangladesh Government formats — all powered by **one** shared `GovRecordViewModal.tsx`.
- **Confirmation Modals:** All mutating actions powered by **one** shared `useConfirm()` hook (`ConfirmProvider.tsx`).
