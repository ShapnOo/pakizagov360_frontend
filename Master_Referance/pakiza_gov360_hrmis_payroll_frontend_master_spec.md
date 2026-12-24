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
