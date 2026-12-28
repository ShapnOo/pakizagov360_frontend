# CRIPTON HRIS vs. Pakiza Gov360 HRMIS — Full System-Wide Analysis (All 14 Modules)

**Reference Codebase:** `/Volumes/Office Files/1. Projects/criptonhris`  
**Target System:** **Pakiza Gov360 — Module 07: Universal HRMIS & Payroll** (Bangladesh Government Standard)

This document analyzes **EVERY single HR, Payroll, Attendance, Leave, Recruitment, KPI, Increment, Separation, Welfare, Disciplinary, Approval, Configuration, Admin, SSP, Collaboration, and Reporting module** inside `criptonhris` — mapping what to **`ADOPT`**, **`ADAPT FOR BD GOVT`**, or **`SKIP (Private/Garment-only)`** so Pakiza Gov360 becomes a true enterprise-grade Bangladesh Government HRMIS (zero minimal forms, zero shallow views, zero private-sector bloat).

---

## 1. Executive Verdict: Why `criptonhris` Feels Enterprise-Grade

| Area | `criptonhris` Standard | `PakizaGov360` Current Gap | Fix Priority |
| :--- | :--- | :--- | :---: |
| **Forms & Entry UX** | **Dedicated full-page routes** (not tiny modals), 5 cohesive tabs, live completion %, cascading BD geo dropdowns, row-level file upload w/ 5MB check & preview, missing-attachment warning, NID OCR scanner | Most forms squeezed into small `ViewModal` dialogs with 4–6 fields | **P0** |
| **Approval Pipelines** | **Multi-stage departmental chains** (e.g., Salary: `Submit → HR → VAT/Tax → Audit → Head → Accounts`; Maternity: `Welfare → Medical → HR → Payment`) | Flat 1-click approve or 3-state status | **P0** |
| **Employee 360 & Docs** | Full-page `/employee-detail/$id`, Career/Rejoin Timeline, Gross→Net breakdown, Assets Vault, Document Issue Hub, ID Card & QR Business Card | Modal Profile 360 improved (`e91cb0a`), still missing full-page view, Career Timeline, Doc Issue Hub & ID Card Print | **P0** |
| **Attendance & Roster** | Manual Attendance + **Employee Job Card** (monthly calendar/punch grid) + Shift Control Center + Holiday/Security Roster | Simple table only (no Job Card grid, no manual correction form, no shift roster builder) | **P1** |
| **Leave & Maternity** | Bulk Leave, **5-stage Maternity workflow**, **Earn Leave Process (Year/Month)** + encashment workflow | Single leave table (no bulk leave, no maternity stage tracker, no EL accrual/encashment batch process) | **P1** |
| **KPI / ACR & Increment** | Full 360° KPI cycle (`Dashboard → Cycles → Criteria → Self → Peer → Workflow → Final Report`) + **Single/Multi/Proposed/Queue Increment** | Single ACR list + 1-click batch increment (no criteria scoring, no increment queue/approval chain) | **P1** |
| **Separation & Clearance** | Resignation → **Departmental Clearance Checklist** → Clearance Approval → Config → Payment/Final Settlement → **Exit Documents** | Only Retired/Separated read-only list | **P1** |
| **Field & Column RBAC** | Dedicated **Field & Column Permission Matrix** + Dynamic Dashboard Maker | Static role-to-menu visibility only | **P2** |
| **Collaboration / Ops** | **Phonebook / Officer Directory**, **Notice Board**, **HR Policy**, **JD Library**, **Department SOP** | Missing inside HRMIS | **P2** |

---

## 2. Module-by-Module Deep Analysis (All 14 `criptonhris` Modules)

### Module 1: Personnel Info & Employee Entry
- **`criptonhris` Screens:**
  - `personnel-list` (3,760 lines — status pills, multi-facet filters, photo + name + code)
  - `add-employee` (6,497 lines — **131 fields**, **5 master tabs**, **7 repeating arrays**, NID Front/Back OCR, Specimen Signature, per-section completion %)
  - `employee-detail.$id` (2,352 lines — **Career/Rejoin Timeline**, full Salary breakdown, Nominee Hub, Assets Vault, Increment History)
  - `employee-account-information` & `bulk-account-upload` (Bank/EFT bulk CSV)
  - `id-card-setup` (Official printable ID Card w/ QR code)
  - `employee-doc-issue` (One-click NOC, Salary Cert, Experience Cert, Release Order generator)
  - `set-hod` / `set-manager` (Bulk Reporting Officer / Wing Head assignment)
  - `change-employee-status` (Active / Leave / Suspended / PRL / Retired w/ effective date & memo)
  - `disciplinary-lefty` (Unauthorized absence / desertion tracker)
- **BD Govt Adaptation (`PakizaGov360`):**
  - **ADOPT:** Dedicated full-page `/hrmis/employees/new` (`/:id/edit`) + `/hrmis/employees/:id`, **Bulk Bank/EFT Account CSV**, **ID Card Print w/ QR**, **Official Certificate Issue Hub** (Salary Cert, Experience Cert, Release Order, Passport NOC), **Bulk RO/HOE Assignment**, **Change Status Form (w/ Memo No & Audit)**, **Unauthorized Absence / Desertion Tracker** (links to Rules 2018!).
  - **ADAPT:** `offcId` → `GOV-2026-XXXX` + **`gemsId`**; `pfDeduction` → **`GPF`**; `cashPay` → **REMOVED** (`iBAS++ EFT` only); `line` → **SKIP**.

---

### Module 2: Attendance, Shift & Roster
- **`criptonhris` Screens:**
  - `manual-attendance` & `pending-manual-attendance` (Entry + Approval queue)
  - `employee-job-card` (Full monthly calendar/matrix showing daily In, Out, Late, Early Out, OT, Weekend, Holiday, Leave, Absent)
  - `create-roster`, `shift-control-center`, `shift-roster-assignment`, `security-roster`, `company-holiday`
- **BD Govt Adaptation:**
  - **ADOPT:** **Employee Monthly Job Card** (printable A4 attendance card per officer!), **Manual Attendance Entry + Approval Queue**, **Duty Roster** (for Field Offices, Hospitals, Security, Drivers), **Holiday Calendar CRUD** (Public / Executive / Weekend Override).
  - **SKIP:** Factory OT-focused garment shift lines.

---

### Module 3: Leave & Maternity Management
- **`criptonhris` Screens:**
  - `leave-application`, `bulk-leave`, `leave-list`, `leave-approve`
  - **5-Stage Maternity Leave:** `Welfare Verification → Medical Verification → HR Verification → Maternity Payment → Report`
  - **Earn Leave Engine:** `earn-leave-process` (Year/Month accrual) + `earn-leave-workflow` (Submit → HRD → Audit → Plant Head → Pay Report)
- **BD Govt Adaptation:**
  - **ADOPT:** **Bulk Leave Entry** (natural disaster/special govt order), **Maternity Leave 6-Month Verification Flow** (Medical Cert → HR → Approval → Pay Continuity), **Annual Earned Leave Accrual & Encashment Workflow** (`1/11` Full & `1/12` Half Avg Pay + PRL 18-Month Lump Grant).
  - **KEEP GOVT UNIQUE:** **Rest & Recreation (R&R — 15 days / 3 yrs)**, **Ex-Bangladesh GO (5 statutory conditions)**, **Standalone Passport NOC (Form #23)**.

---

### Module 4: KPI Performance / ACR & Evaluation
- **`criptonhris` Screens:**
  - `kpi-dashboard`, `kpi-cycles`, `kpi-task-name` (Criteria Setup), `kpi-setting` (Grade Bands)
  - `kpi-self-assessment`, `kpi-peer-review`, `kpi-assessment-workflow`, `kpi-final-report`, `kpi-report`
- **BD Govt Adaptation:**
  - **ADOPT:** **Structured Multi-Criteria Scoring Sheet** (instead of 1 bare score box!), **Annual Cycle Management** (open/close dates, pending tracker), **Self-Assessment (Part 1) → Reporting Officer (Part 2) → Countersigning Officer (Part 3)** workflow strip (`BR-14` `RO ≠ Emp ≠ CS`), **Adverse Remark Communication & Representation tracker**.
  - **SKIP:** Open `360° Peer Review` (not standard for statutory BD Govt ACR/APAR).

---

### Module 5: Increment & Promotion
- **`criptonhris` Screens:**
  - `increment` (Single), `increment-multiple` (Batch), `propose-increment`, `increment-queuelist`
  - **3-Tier Approval:** `approve-increment-gadget` → `approve-increment-hr` → `final-approve-increment`
  - `increment-report` & `increment-history`
- **BD Govt Adaptation:**
  - **ADOPT:** **Single Increment / Pay Fixation Form**, **Batch July 1st Increment Queue** (shows eligible vs held-back due to penalty/LWP!), **3-Tier Approval** (`HR/Est → Accounts → Approving Authority`), **Full Employee Increment & Fixation History Timeline**.

---

### Module 6: Payroll, Bonus, Advance, Loan & Final Settlement
- **`criptonhris` Screens:**
  - `monthly-salary-process`, `monthly-salary-details`, `monthly-salary-payable`, `dept-wise-salary-sheet`, `summary-salary-sheet`, `monthly-lefty-salary-sheet`, `employee-salary-history`
  - **6-Stage Salary & Bonus Submission Pipeline:** `Submit → Check Salary → Check VAT/Tax → Check Audit → Check Head → Check Accounts`
  - `payroll-period-lock` (Immutable closed month!)
  - `payroll-advance` & `advance-salary-process` (**7-stage flow**)
  - `loan-application` & `loan-list` (with detailed application modal + printable schedule)
  - `payroll-deductions`, `employee-tax-pay`
  - `festival-allowance` (**4-stage**), `yearly-bonus-process`, `final-settlement` & `final-settlement-configuration`
- **BD Govt Adaptation:**
  - **ADOPT:**
    - **6-Stage Official Pay Bill Pipeline:** `DDO/Accounts Prepare → Verify → Tax/AIT Check → Pre-Audit → Approving Authority → Disbursed (Locked/Immutable)`
    - **Detailed Pay Fixation Form #16** (Reason, Effective Date, Prev vs New Grade/Step/Basic, **Cross-FY Arrear flag**, iBAS++ Ref No)
    - **Department/Office-Wise & Summary Salary Sheets**
    - **Employee Salary History** (month-by-month ledger)
    - **Loan Application & Amortization Schedule** (House Building / Car / Computer / Motorcycle Loan — standard BD Govt loans!)
    - **Festival Bonus (100% Basic) & Boishakhi (20% Basic)** batch generation w/ approval chain
    - **Final Settlement / Retirement Settlement Workspace** (GPF + Gratuity + 18m Lump Grant − Active Loans − Recoveries)
  - **SKIP:** Private `attendanceBonusRate`, `lunchRequisition`, `behaviorBonus`, `extra-ot-report`, `night-allowance` (except optional hospital/security shift units).

---

### Module 7: e-Recruitment & Candidate Assessment
- **`criptonhris` Screens:**
  - `recruitment-basic-list` (Application Queue), `recruitment-candidate-selection`, `recruitment-candidate-selection-approval`
  - `recruitment-basic-setup`, `recruitment-basic-entry`, `recruitment-basic-info-list`
  - `recruitment-configuration`, `recruitment-ie-list`, `recruitment-hr-list`, `recruitment-assessment-list`
- **BD Govt Adaptation:**
  - **ADOPT:** **Structured Evaluation/Scorecards** (Written + Practical + Viva + Quota Tag + Age Validation against Circular), **Candidate Selection Approval Gate**, **Police Verification + Medical Fitness Checklists** before Appointment Letter GO.
  - **KEEP GOVT UNIQUE:** **July 2024 MoPA Quota (`93% Merit / 5% FF Children / 1% Ethnic / 1% Challenged & 3rd Gender`)**, BPSC vs Ministry Committee mode.
  - **SKIP:** Garment `IE (Industrial Engineering)` machine/stitch assessments.

---

### Module 8: Separation, Retirement & Exit Clearance
- **`criptonhris` Screens:**
  - `separation-resignation-request`, `separation-clearance` (multi-department NOC checklist!), `separation-clearance-approval`, `separation-clearance-configuration`
  - `separation-company-initiated`, `separation-payment`, `separation-exit-documents`
- **BD Govt Adaptation:**
  - **ADOPT:** **Multi-Wing No-Dues Clearance Checklist** (Accounts/Loans, Store/IT Assets [Module 06], Library, Transport, Accommodation/Quarter, Disciplinary Clear) before **LPC** or **Final Pension/PRL Release**!
  - **ADAPT:** `Exit Documents` → **Release Order, Experience/Service Certificate, LPC (ATC 5A), PPO (Pension Payment Order), GPF Final Statement**.

---

### Module 9: Welfare & Disciplinary Action
- **`criptonhris` Screens:**
  - `absent-counseling`, `welfare-verification`
  - `disciplinary-showcause-notices`, `disciplinary-warning-letters`, `disciplinary-case-files`
- **BD Govt Adaptation:**
  - **ADOPT:** Separate **Show-Cause Notices**, **Warning/Censure Letters**, **Full Case File 360** (Timeline: Charge → Show-Cause → Reply → Inquiry Officer → Hearing → Final Order → Appeal → Tribunal), **Welfare Fund Claim Verification** (for Death-in-Service Immediate Grant!).

---

### Module 10: Centralized Approvals Hub & Workflow Engine
- **`criptonhris` Screens:**
  - `all-approvals`, `pending-approvals`, `work-flows` (visual/configurable chain!)
  - Grouped counters: **HR Approvals** (SSP, Personnel, Personal Info Change, Doc Verification, Manual Attendance, JD, KPI, Increment, Transfer, OT, Festival) + **Payroll Approvals** (Advance, Loan, Salary Sheets)
- **BD Govt Adaptation:**
  - **ADOPT:** Upgrade `HrmisMyDeskPage` into a **real Centralized Approvals Hub** with category filter pills (`Leave`, `Ex-BD GO`, `NOC`, `Transfer/LPC`, `Pay Bill`, `GPF`, `Pension`, `ACR`, `Promotion`, `Doc Verification`, `Profile Change`) + **Configurable Workflow Matrix** inside Settings.

---

### Module 11: Configuration & Master Data Setup
- **`criptonhris` Screens:**
  - `configure-structure`, `company-setup`, `configure-personnel`, `configure-employment`, `configure-time`, `configure-compensation`, `configure-tax`, `payroll-configure`, `salary-sheet-configuration`, `configure-education`, `configure-policies`, `maternity-configuration`, `configure-letter`
- **BD Govt Adaptation:**
  - **ADOPT:** Rich tabbed Settings covering **Institution Profile & Pension Scheme** (incl. `Prottoy`), **Organogram Levels**, **NPS 2015 Pay Scale Matrix (Grade × Step!)**, **House Rent / Allowance / Deduction Rules**, **AIT Tax Slabs & Rebate Rules**, **Leave & GPF Slab Profit Rules (`13/12/11%`)**, **Official Letter/GO Templates** (Transfer, LPC, NOC, Ex-BD GO, Show-Cause, PPO).

---

### Module 12: User, Role & Field-Level Permission Matrix
- **`criptonhris` Screens:**
  - `user-management`, `permission-management`, **`field-column-permission-setup`**, `dashboard-maker`
- **BD Govt Adaptation:**
  - **ADOPT:** **Field & Column Permission Matrix** (e.g., which role can view/reveal `NID`, `Bank A/C`, `ACR Score`, `Asset Declaration`, `Disciplinary History`, `Basic Pay` — directly backs `BR-01` & PII masking!).

---

### Module 13: Self-Service Portal (SSP / ESS) & Core Ops
- **`criptonhris` Screens:**
  - `ssp-new-requisition`, `ssp-my-requisition`, `ssp-my-attendance`, `ssp-request-manual-attendance`, `ssp-approve-manual-attendance`
  - `phonebook` (searchable officer directory), `notice`, `hr-policy`, `jd-list`, `department-sop`, **Digital Business Card (QR)**
- **BD Govt Adaptation:**
  - **ADOPT:** Add **Profile Correction Request**, **Manual Attendance Correction**, **Digital Govt Officer ID / QR Contact Card**, **Official Notice Board**, **Service Rules / Policy Library**, and **Officer Phonebook** inside `/ess/*`!

---

### Module 14: Comprehensive HR & Payroll Reports Suite
- **From `criptonhris` (Adapt ALL to BD Govt):**
  - **HR Reports:** New Joining Info, Employee Info (Compliance/GEMS), Separation/Retirement List, Employee Count (Office/Grade/Gender/Cadre), Leave Summary & Details, Daily & Monthly Attendance, Without In/Out (Missing Punch), Increment Queue List
  - **Payroll Reports:** Monthly Salary Details, Office/Wing-Wise Salary Sheet, Summary Salary Sheet, Employee Salary History, Arrear/Festival/Boishakhi Sheet, Earned Leave Encashment Report, Final Settlement Report, Bank/iBAS++ EFT Advice, Tax/AIT Deduction & Reconciliation

---

## 3. Complete 131-Field Audit Summary (`add-employee.tsx`)

| Tab | `criptonhris` Count | Key Fields Kept / Adapted for BD Govt |
| :--- | :---: | :--- |
| **1. Personal & Identity** | **46** | Photo, **Specimen Signature**, NID/Front-Back OCR, Birth Reg, Passport/Expiry, Driving License, Blood Group, TIN, Quota, **Parents (EN/BN)**, **Spouse (EN/BN/NID/Occupation/Govt-Emp)**, **Cascading BD Address (EN/BN + Same as Present)**, **Home District**, Official vs Personal contacts, Emergency Contact (w/ Alt Phone), **2 Gazetted/Academic References + Internal Ref** |
| **2. Posting, Cadre & Pay** | **38** | Office/Wing/Section, Sanctioned Post, **NPS 2015 Grade `1–20` + Step**, House Rent Tier, Cadre/Batch, Budget Type, Joining Session, Probation/Confirm, **RO & CS (`BR-14`)**, **iBAS++ EFT Bank + 9-digit Routing**, **GPF A/C/Sub%/Balance**, **PSR Sec 264**, **Charter of Duties / JD** |
| **3. Qualifications & Exp.** | **5 Lists** | `educationList[]` (w/ file upload), `experienceList[]` (w/ file upload), `certifications[]`, `trainingList[]` (FTC + Foreign GO), `involvements[]` (Committees/Awards) |
| **4. Family & Nominees** | **2 Lists** | `dependents[]` / `childrenDetails[]` (Edu. Allowance & Disability), **`nominees[]`** (Multi-row GPF/Pension/Gratuity — **exact `100%` rule `BR-13`**) |
| **5. Verification, Assets & Docs** | **12+ List** | Police Verification (SB Ref), Medical Fitness (CS Ref), **Issued Govt Assets** (Laptop/Mobile/ID/Quarter), `otherDocs[]` (w/ `PDF/JPG/PNG` `5MB` upload, progress bar & missing-attachment warning), optional `socialMediaLinks[]` |

---

## 4. Recommended Master Upgrade Roadmap (All of Pakiza Gov360 HRMIS)

| Phase | Target | Concrete Deliverable |
| :---: | :--- | :--- |
| **U-1** | **Employee Add/Edit** | Dedicated full-page `/hrmis/employees/new` & `/:id/edit` — 5-tab `criptonhris`-grade form w/ completion %, NID OCR mock modal, Specimen Signature, cascading BD address, 2 References, JD, row-level file upload w/ preview & missing-attachment warning |
| **U-2** | **Employee Profile 360** | Dedicated full-page `/hrmis/employees/:id` — Career/Posting Timeline, full Earnings→Deductions breakdown, Charter of Duties, Prior Experience, Assets Vault, Doc Issue Hub & QR ID Card |
| **U-3** | **Payroll, Fixation & Settlement** | Upgrade `HrmisPayrollPage.tsx` — **6-stage approval pipeline**, Period Lock, **Detailed Pay Fixation Form #16** (cross-FY arrear), Variance Inspector, Employee Salary History, **Govt Loan Schedule** & Office-Wise Salary Sheet |
| **U-4** | **Attendance, Job Card & Leave** | Add **Employee Monthly Job Card** calendar/matrix, Manual Attendance Entry & Approval queue, Bulk Leave, **Maternity 6-mo verification stages**, and **EL Accrual/Encashment batch workflow** |
| **U-5** | **ACR, Increment & Recruitment** | Multi-criteria **ACR/APAR scorecard** (3-part Self→RO→CS), **Single/Multi/Queue Increment w/ 3-tier approval**, and **Recruitment Evaluation Scorecard** (w/ Police/Medical checklist before GO) |
| **U-6** | **Clearance, Disciplinary & Reports** | **Multi-Wing Exit Clearance Checklist**, full Show-Cause/Warning/Case File 360, **Centralized Approvals Hub**, **Field/Column Permission Matrix**, and full **HR + Payroll Reports Suite** |

---

## 5. UI/UX & Design System Reconciliation (`criptonhris` vs. `PakizaGov360`)

### 5.1 Design Token Comparison (Direct CSS Audit)

Both projects share the **exact same `oklch` design token foundation**:

| Token | `criptonhris/src/styles.css` | `PakizaGov360/src/styles/index.css` | Status |
| :--- | :--- | :--- | :---: |
| `--radius` | `0.75rem` | `0.75rem` | **Exact Match** |
| `--primary` | `oklch(0.48 0.19 255)` (Deep Blue) | `oklch(0.48 0.19 255)` (Deep Blue) | **Exact Match** |
| `--background` | `oklch(0.965 0.01 250)` | `oklch(0.965 0.01 250)` | **Exact Match** |
| `--card` / `--sidebar` | `oklch(1 0 0)` | `oklch(1 0 0)` | **Exact Match** |
| `--border` / `--input` | `oklch(0.92 0.008 250)` | `oklch(0.92 0.008 250)` | **Exact Match** |
| `--success` / `--warning` / `--info` / `--destructive` | Identical `oklch` values | Identical `oklch` values + `--violet`, `--rose` | **Exact Match** |
| Fonts | `Inter` only | `Inter`, **`Hind Siliguri`**, **`Noto Sans Bengali`** | **Gov360 Stronger (Bilingual)** |

### 5.2 Visual & Ergonomic Gaps to Reconcile (Why `criptonhris` Looks Sharper)

| UI Surface | `criptonhris` Visual Standard | What Went Wrong in `PakizaGov360` HRMIS | Reconciled Standard to Enforce Everywhere |
| :--- | :--- | :--- | :--- |
| **Form Canvas** | **Dedicated Full-Page Form** with sticky top progress bar, clean card sections, generous padding, and bottom action bar | Multi-tab forms stuffed inside `ViewModal` | Dedicated full-page routes for large entries (`/hrmis/employees/new`, `/hrmis/employees/:id/edit`, Pay Fixation, Monthly Pay Bill) |
| **Detail 360 Header & Palette** | Clean **Card + Primary Deep Blue** accents, pill tabs (`bg-card/60 backdrop-blur-md border rounded-xl p-1.5`), clear icon badges | Inconsistent ad-hoc dark-emerald gradient inside Profile 360 modal | Keep **100% consistent Gov360 Deep Blue (`--primary`) + White Card** aesthetic across Officer ERP; reserve green-emerald govt header **only** for A4 Official Print Views & Citizen/ESS portals |
| **KPI Cards** | Tinted light cards (`tintMap`: `primary`, `success`, `warning`, `info`, `violet`, `rose`) with **solid shadow icon box + sparkline + delta + subText** | Plain bordered KPI boxes with zero sparkline or semantic tint | Always reuse `PakizaGov360` shared `StatCard` / `KpiGrid` with sparklines, deltas & clickable drilldowns |
| **Tabs (Desktop vs Mobile)** | Horizontal **pill tab strip** (`rounded-xl`, crisp active state, icons) on desktop + **searchable dropdown switcher** on mobile | Plain tiny rectangular buttons that wrap awkwardly | Single shared **Pill Tab Strip** inside Detail 360 & full-page forms (zero top-level tabs on list pages) |
| **Data Display Density** | Structured icon-headed cards, **label/value aligned rows** (never `—` blank dashes everywhere), clear badges & status pills | Sparse tables & raw `<p>Label: Value</p>` blocks | Populate **100% realistic seed data**, align every field with structured `KvRow` / tables, add clear status & completion pills |
| **Form Inputs & Sub-Sections** | `h-10 rounded-xl bg-muted/20`, crisp uppercase tracking labels, **collapsible accordions**, **per-section completion %** badges, **inline upload progress bars** | Compact ungrouped grids with no visual section rhythm | Wrap every form group in a clean `FormSectionCard` with section icon, description, and live completion indicator |
| **Action Buttons & Tables** | Photo/Initials avatar + Bold Name + Mono Code, light-blue `Eye` / `Pencil` icon buttons, overflow actions, Excel/Print/PDF toolbar | Missing `Pencil` / workflow actions on several HRMIS tables | Consistent `DataTable` toolbar + `Eye` (View 360) + `Pencil` (Edit) + contextual action menu on every HRMIS register |
| **Official Print vs App UI** | Distinct clean A4 printable layout (`Salary Slip`, `Job Card`, `ID Card`, `Exit Docs`) with QR | Mixes print feel inside standard modal | App UI stays modern deep-blue ERP; **`GovRecordViewModal`** renders crisp `গণপ্রজাতন্ত্রী বাংলাদেশ সরকার` A4 official prints |

### 5.3 Concrete Reconciliation Rule Going Forward
1. **Keep `PakizaGov360`'s shared token system & shared components** (`DataTable`, `PageHeader`, `FormSelect`, `StatCard`, `ViewModal`, `GovRecordViewModal`, `useConfirm()`) — **zero duplicate CSS or parallel UI libraries**.
2. **Apply `criptonhris`'s layout ergonomics** — dedicated full-page forms & Profile 360, pill tabs with icons, collapsible accordions, completion % meters, rich semantic KPI cards, clean deep-blue visual hierarchy, and realistic fully-populated mock data.
3. **Strict Color Discipline:**
   - **Officer ERP (`/hrmis/*`):** Deep Blue (`--primary`) + White Card + subtle semantic tints (`success`/`warning`/`info`/`violet`/`rose`).
   - **ESS Portal (`/ess/*`) & Official A4 Print (`GovRecordViewModal`):** Bangladesh Government Emerald/Monochrome Official identity.
