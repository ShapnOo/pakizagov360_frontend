# CRIPTON HRIS vs. Pakiza Gov360 HRMIS — Deep Field, Form & View Analysis

**Source Analyzed:** `/Volumes/Office Files/1. Projects/criptonhris`  
**Key Files Inspected:**
- `src/routes/add-employee.tsx` (`6,497` lines — **131 form fields**, **5 master tabs**, **7 repeating arrays**, NID OCR Scanner)
- `src/routes/employee-detail.$id.tsx` (`2,352` lines — **6 master tabs**, Career/Rejoin Timeline, Full Compensation Breakdown)
- `src/components/dashboard/employee-detail-tabs.tsx` (`1,236` lines — **7 tabs**, Sub-section Completion %, Statutory Nominee Hub, Corporate Assets Vault)
- `src/routes/personnel-list.tsx` (`3,760` lines)
- `src/routes/monthly-salary-process.tsx` (`2,968` lines)
- `src/components/dashboard/navigation/personnel.nav.ts` & `payroll.nav.ts`

---

## 1. Why CRIPTON HRIS Feels Like a Real HRIS (Key Lessons)

| Dimension | CRIPTON HRIS (Reference) | Pakiza Gov360 HRMIS (Current) | Lesson to Adopt |
| :--- | :--- | :--- | :--- |
| **Add/Edit Employee Surface** | **Dedicated Full-Page Route** (`/add-employee`) with embedded mode support | Squeezed inside a modal (`ViewModal`) | Real 100+ field employee entry **MUST** be a dedicated full-page workspace with sticky header, progress bar, and bottom save bar. |
| **Form Field Depth** | **131 structured fields** + **7 dynamic repeating lists** + photo/signature/NID scans | ~35 fields (many optional & empty in seed) | Every real HR field (parents EN/BN, spouse, blood, driving license, birth reg, cascading BD address, references, job description, verification) must exist and be populated. |
| **Completion Feedback** | Live **per-section completion %** (`Profile Status` collapsible card) | Only nominee `%` total | Show live **Overall % + Per-Tab Completion %** so HR officers instantly see what's missing before approving. |
| **Document Uploads** | **Row-level file upload** w/ progress bar, `PDF/JPG/PNG` & `5MB` validation, Preview Modal, **Missing Attachment Warning** | Plain text `Ref No` + checkbox only | Add real file-input preview, file type/size validation, attachment badge, and missing-doc warning modal. |
| **Smart Productivity** | **NID OCR Scanner Modal** (Front/Back image preview + auto-fill), **Copy Present → Permanent**, **Custom "+ Add" option** on dropdowns | Only `Copy Present → Permanent` | Add **Mock NID Front/Back OCR auto-fill button** for fast onboarding + clean cascading `Division → District → Upazila → Post Office`. |
| **Employee Detail 360** | Dedicated full-page `/employee-detail/$id` with **Career Timeline**, **Gross-to-Net Salary Breakdown**, **Statutory Nominee Hub**, **Assets Vault**, **Increment History** | Modal only (improved in `e91cb0a`, still missing full JD, References, Experience, Certifications, Assets, Career Timeline) | Add a **full-page route** `/hrmis/employees/:id` (keeping quick modal preview for fast scanning). |
| **Payroll Navigation** | Multi-stage **Maker → Checker → VAT/Tax → Audit → Head → Accounts** approval pipeline | Single `Draft → Verified → Approved → Disbursed` | Adopt the **step-by-step Accounts/Audit/DDO/CAO approval strip** on Pay Bill, Bonus, Arrear & Final Settlement. |
| **Asset Integration** | Built-in **Laptop / Mobile / RFID Access Card** issuance & return fields | External reference only | Cross-link/display issued IT/Govt assets directly inside Employee Profile 360 (reusing Module 06 data). |

---

## 2. Exact Form Architecture to Adopt (5 Master Tabs — Zero Clutter)

Instead of cramming 7 tiny tabs into a modal, **CRIPTON HRIS proves 5 cohesive Master Tabs on a full page** is cleaner and easier for HR data entry:

```text
/hrmis/employees/new  (and /hrmis/employees/:id/edit)
├── Sticky Header: Breadcrumb + Overall Completion % + [Save Draft] [Submit & Verify]
├── Tab 1: Personal & Identity          (Sub-sections: Primary Info | Parents & Spouse | Address EN/BN | Photo/Signature/NID OCR | Emergency Contact | References)
├── Tab 2: Posting, Cadre & Payroll     (Placement | Grade/Pay Scale/Allowances | Bank/EFT/GPF/TIN/PSR | Probation/Confirm | JD & Reporting Line)
├── Tab 3: Qualifications & Experience  (Collapsible Accordions: Academic | Prior Experience | Certifications | Training/FTC | Involvements/Awards)
├── Tab 4: Family, Dependents & Nominee (Spouse | Children Details | Dependents | GPF/Pension/Gratuity Nominees — 100% Rule)
└── Tab 5: Verification, Assets & Docs  (Police/Medical Verification | Issued Govt Assets | Service Dossier Uploads | Verification Sign-Off)
```

**UX Patterns Directly Reused from `add-employee.tsx`:**
- **Collapsible Accordions** inside Tab 3 (`academic` open by default, others collapsed to avoid scroll fatigue).
- **Sub-section Switcher + Completion % Badge** inside Tab 1.
- **Row-level Attachment Upload** with `PDF/JPG/PNG`, `5MB max`, inline progress bar, preview modal, and **Missing Attachment Warning** before submit.
- **Cascading Bangladesh Geo Dropdowns:** `Division → District → Upazila → Post Office` (Present & Permanent + `Same as Present` checkbox).
- **Official + Personal Contacts separated** (`offcEmail`, `offcMobile`, `offcPhoneEx`, `personalEmail`, `personalContact`).

---

## 3. Full 131-Field Audit & Mapping (`CRIPTON HRIS` → `Pakiza Gov360 BD Govt HRMIS`)

Legend: **KEEP** = Use as-is · **ADAPT** = Convert to BD Govt equivalent · **SKIP** = Private/garment-only (do not add to Govt HRMIS)

### 3.1 Tab 1: Personal & Identity (46 Fields)

| CRIPTON Field(s) | Status | BD Govt HRMIS Adaptation / Note |
| :--- | :---: | :--- |
| `id`, `offcId` | **ADAPT** | `employeeCode` (`GOV-2026-XXXX`) + **`gemsId`** (`gems.gov.bd`) |
| `nameEng`, `nameBng` | **KEEP** | Required bilingual names (English + বাংলা) |
| `fatherNameEng`, `fatherNameBng` | **KEEP** | Required for GEMS, Service Book & Passport NOC |
| `motherNameEng`, `motherNameBng` | **KEEP** | Required for GEMS, Service Book & Passport NOC |
| `spouseNameEng`, `spouseNameBng`, `spouseNid`, `spouseContactNo` | **KEEP** | Add `spouseOccupation` + `isGovtEmployee` (for couple posting rule!) |
| `maritalStatus`, `dob`, `gender`, `religion`, `blood` | **KEEP** | Auto-computes `retirementDate` (59 Gen / 60 FF / 65 Autonomous) |
| `nid`, `birthRegNo`, `passportNo`, `drivingLicense` | **KEEP** | Add `passportExpiry`, `tin` (12-digit), `isFreedomFighter`, `recruitmentQuota` (`93/5/1/1`) |
| `membershipNo` | **ADAPT** | Professional Registration No (e.g., IEB / BMDC / Bar Council / BCS Cadre Reg.) |
| `picture`, `signature`, `nidScan`, `certificateScan` | **KEEP** | Official Photo + **Specimen Signature Scan** (needed for Service Book & LPC!) + NID Front/Back Scan (w/ OCR preview) |
| `presDivision`, `presDistrict`, `presUpazila`, `presPostOffice`, `presHouseNo`, `presVillageEng`, `presVillageBng`, `presRoad`, `presOthers`, `presCountry` | **KEEP** | Full structured Bangladesh Present Address (**EN + BN** + cascading Division→District→Upazila→Post Office) |
| `sameAsPresent` + `permDivision` ... `permCountry` | **KEEP** | Full structured Permanent Address + **Home District** (`homeDistrict` — critical for transfer/quota rules!) |
| `offcEmail`, `offcMobile`, `offcPhoneEx`, `personalEmail`, `personalContact` | **KEEP** | Keep **Official** & **Personal** contacts strictly separated |
| `emergencyName`, `emergencyRelation`, `emergencyContact`, `emergencyAltContact`, `emergencyEmail`, `emergencyAddress` | **KEEP** | Include **Alternate Contact Phone**, Email & Full Address |
| `ref1Name`, `ref1Designation`, `ref1Org`, `ref1Contact`, `ref1Email` + `ref2*` + `hasCompanyRef`, `refCompanyName`, `refCompanyRegion`, `refEmployeeId` | **ADAPT** | **2 Gazetted Officer / Academic References** (used for Police Verification & Recruitment dossier) + Internal Dept Reference |

### 3.2 Tab 2: Financial, Placement & Employment (38 Fields)

| CRIPTON Field(s) | Status | BD Govt HRMIS Adaptation / Note |
| :--- | :---: | :--- |
| `dept`, `workingArea`, `sect`, `unit` | **ADAPT** | `ministryOrDirectorate`, `officeId`, `wingOrBranch`, `section` |
| `empType`, `jobNature`, `title`, `grade` | **ADAPT** | `cadreType` (`CADRE` / `NON_CADRE` / `DEPARTMENTAL` / `CONTRACTUAL` / `PROJECT`), `batchLabel`, `designationEn/Bn`, `postId` (linked to Organogram!), **NPS 2015 Grade `1–20`** + `step` |
| `line`, `shift` | **SKIP / ADAPT** | Garment `line` → **SKIP**. `shift` → optional Roster Group for Hospital/Security/Field units only |
| `empStatus`, `joinDate`, `probationPeriod`, `confirmDate`, `holiday` | **KEEP** | `status`, `joiningDate`, `joiningSession` (`Forenoon`/`Afternoon`), `probationMonths` (default `24`), `confirmationDate`, `confirmationMemoNo` |
| `setManager`, `reportingLine` | **ADAPT** | `reportingOfficerId` (**RO** for Leave/ACR) + `countersigningOfficerId` (**CS** for ACR — `BR-14` distinct rule!) |
| `recruitmentType`, `rcNotes` | **ADAPT** | `recruitmentMode` (`BPSC_CADRE`, `NON_CADRE_PSC`, `DIRECT`, `PROMOTION`, `DEPUTATION`) + Memo/GO Ref |
| `gross`, `specialAllowance`, `mobileAllowance`, `internetAllowance`, `utilityAllowance`, `transportAllowance`, `lunchAllowance` | **ADAPT** | Replace flat private allowances with **NPS 2015 Statutory Components**: `basicPay`, `houseRentTier` (`DHAKA_METRO`/`CITY_CORP`/`DISTRICT`), `medicalBdt`, `educationBdt`, `tiffinBdt`, `washingBdt`, `chargeAllowanceBdt`, `chtHillAllowanceBdt`, `sumptuary/telephoneAllowance` |
| `attendanceBonusRate`, `holidayRate`, `behaviorBonus`, `allowanceOption` | **SKIP** | Private factory incentives — **NOT** applicable to Bangladesh Government Payroll |
| `bankPay`, `cashPay`, `paymentMode` | **ADAPT** | Always **`iBAS++ EFT`** (Electronic Fund Transfer) — no cash salary splitting |
| `bankName`, `bankBranch`, `bankAccount`, `routingNumber` | **KEEP** | Exact **9-digit Bangladesh Bank Routing No** + Masked Account No |
| `pfDeduction`, `taxDeduction`, `gratuity` | **ADAPT** | **`gpfAccountNo`**, `gpfSubscriptionPct` (`5–25%`), `gpfBalance`, `welfareFundBdt`, `groupInsuranceBdt`, `aitMonthlyBdt`, **`psrSubmitted` / `psrAckNo` / `tin`** |
| `jobDescription`, `keyDeliverables` | **KEEP** | **Charter of Duties / Job Description** & Key Responsibilities (directly helps ACR/APAR assessment!) |

### 3.3 Tab 3: Qualifications, Experience & Training (5 Repeating Lists)

| CRIPTON List | Exact Fields | BD Govt Adaptation |
| :--- | :--- | :--- |
| **`educationList[]`** | `degree`, `institute`, `passingYear`, `resultGpa`, `attachment`, `attachmentId` | Add `boardOrUniversity`, `subjectOrGroup`, `divisionOrClass` |
| **`experienceList[]`** | `company`, `designation`, `fromDate`, `toDate`, `leavingReason`, `attachment`, `attachmentId` | Pre-government / prior service history + `payScale` |
| **`certifications[]`** | `certificateName`, `organization`, `credentialId`, `issueDate`, `expiryDate` | Professional / IT / Language / Technical certifications |
| **`trainingList[]`** | `trainingTitle`, `institution`, `duration`, `completionDate`, `remarks` | Add `isMandatoryFtc`, `locationType` (`DOMESTIC`/`FOREIGN`), `foreignGoMemoNo` |
| **`involvements[]`** | `activityName`, `role`, `duration`, `description` | Committees, Inquiry Boards, Publications, Awards & Commendations |

### 3.4 Tab 4: Family, Dependents & Nominees

| CRIPTON List | Exact Fields | BD Govt Adaptation |
| :--- | :--- | :--- |
| **`dependents[]`** | `depName`, `depRelation`, `depDob`, `depNid` | Include **Children Education Allowance eligibility**, `isDisabled`, `isStudent`, `isDependentParent` |
| **Nominee (`nominee*`)** | `nomineeName`, `nomineeRelation`, `nomineeNid`, `nomineeContact`, `nomineeShare`, `nomineeAddress` | Upgrade single nominee to **multi-row Nominees[]** covering **`GPF` / `Pension` / `Gratuity` / `Group Insurance`** — **must sum to `100%` (`BR-13`)** |

### 3.5 Tab 5: Verification, Assets & Documents

| CRIPTON Fields | Status | BD Govt Adaptation |
| :--- | :---: | :--- |
| `verificationStatus`, `verifiedBy`, `verificationDate`, `verificationNotes` | **ADAPT** | **Police Verification Status** (`PENDING`/`CLEARED`/`OBJECTION`, SB Ref No) + **Medical Fitness Certificate** (Civil Surgeon Ref No) + **Service Book Verified By** |
| `laptopBrand`, `laptopAssetId`, `mobileBrand`, `mobileAssetId`, `accessCardId`, `equipmentIssuedDate` | **KEEP / LINK** | **Issued Government Assets Vault** (Vehicle/Laptop/Mobile/ID Card/Quarter Allotment — cross-linked with Module 06 Assets!) |
| **`otherDocs[]`** | `docType`, `docTitle`, `docFile` | Appointment GO, Joining Letter, NID, Birth Reg, Passport, FTC Cert, Asset Declaration, ACR/Confirmation Orders |
| **`socialMediaLinks[]`** | **OPTIONAL** | LinkedIn / Official Portal / ResearchGate (optional for senior/technical officers) |

---

## 4. Employee Profile 360 View Upgrades (Inspired by `employee-detail.$id.tsx`)

Adopt these exact visual & structural patterns into **Pakiza Gov360**:

1. **Full-Page Route `/hrmis/employees/:id`** (plus keep quick `Eye` modal preview for fast browsing).
2. **Executive Sticky Header:** Photo + Specimen Signature badge + Name (EN/BN) + `GOV-2026-XXXX` + `GEMS-XXXX` + Grade/Cadre pill + Quick KPIs (`Basic Pay`, `GPF Balance`, `Service Length`, `Retires In`) + Action Buttons (`Edit Full PDS`, `GEMS JSON`, `GEMS A4`, `Service Book A4`, `Issue Transfer/LPC`).
3. **6 Cohesive Desktop Pill Tabs** (clean horizontal strip, no cramped overflow):
   - **Personal & Identity** (Identity + NID/Passport/TIN/Birth Reg + Parents EN/BN + Spouse + Structured Present/Permanent Address + Emergency Contact + References)
   - **Posting, Pay & GPF** (Full **Earnings vs Deductions** breakdown table + **iBAS++ Bank EFT** + **GPF Slab Profit projection** + **PSR Tax Status** + **Charter of Duties / JD** + **RO/CS Reporting Line**)
   - **Qualifications & Experience** (Academic Table + Prior Experience + Certifications + BPATC FTC & Foreign/Local Training + Committees/Awards)
   - **Family, Dependents & Nominees** (Children Education Allowance eligibility + Multi-row Nominees with 100% progress bar)
   - **Career Timeline & Service Book** (**Visual vertical Career/Posting/Promotion/Rejoin Timeline** like `careerTimeline` in `employee-detail.$id.tsx` + Form #3 entry)
   - **Verification, Assets, ACR & Docs** (Police/Medical Verification + Issued Govt Assets Vault + ACR/Asset Declaration summary + Document Vault w/ preview + Disciplinary + Audit Trail)

---

## 5. Additional Patterns from `criptonhris` Worth Bringing to Other HRMIS Pages

- **Personnel List (`personnel-list.tsx`):** Status pill counts directly above table, multi-facet collapsible filter bar, Photo + Name + Code cell, Quick Print **ID Card Setup** view.
- **Salary Process (`monthly-salary-process.tsx`):** Multi-stage check pipeline (`Prepare → Check HR → Check Tax/VAT → Audit → Head Approval → Accounts/EFT Disbursement`), **Employee Salary History** drawer, and **Period Lock** banner.
- **Document Issue (`employee-doc-issue.tsx`):** One-click official certificate generator (Salary Certificate, Experience/Service Certificate, NOC, ID Card, Release Order).
- **Digital Business Card / QR Verify (`QRCodeRenderer.tsx`):** Add QR verification block on **Employee ID Card**, **Pay Slip**, **Passport NOC**, and **LPC**.

---

## 6. Recommended Implementation Order for Pakiza Gov360

| Step | Deliverable | Outcome |
| :---: | :--- | :--- |
| **1** | **Dedicated Full-Page Add/Edit Employee (`/hrmis/employees/new` & `/:id/edit`)** | Replace cramped modal with CRIPTON-grade 5-tab full-page form covering all **kept/adapted BD Govt fields** + completion % bar + NID front/back OCR preview + cascading geo address + file uploads. |
| **2** | **Dedicated Full-Page Employee Profile 360 (`/hrmis/employees/:id`)** | Upgrade with Career Timeline, full Earnings/Deductions breakdown, Charter of Duties, References, Prior Experience, Assets Vault & Document Preview. |
| **3** | **Full Payroll & Pay Fixation Upgrade (`HrmisPayrollPage.tsx`)** | Multi-stage Maker→Tax→Audit→Approve→Disburse pipeline, Variance Inspector, Employee Salary History & Period Lock. |
| **4** | **Employee Doc Issue Hub & ID Card Print** | One-click printable Service Certificate, Salary Certificate, NOC & QR-verified Govt ID Card. |
| **5** | **Deepen Recruitment, Transfer/LPC, Leave, ACR & Disciplinary Forms** | Bring every remaining HRMIS form up to the exact same enterprise standard. |
