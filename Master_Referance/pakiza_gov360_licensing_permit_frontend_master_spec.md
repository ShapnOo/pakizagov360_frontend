# Pakiza Gov360 ERP — Module 05: Licensing & Permit Management (Frontend Master Specification)

**Product:** Pakiza Gov360 ERP (Universal Bangladesh Government Sector ERP)  
**Module:** `05 — Licensing & Permit Management` (`src/modules/licensing-permit/`)  
**Prepared for:** Tahmid Afsar Shapno (Google Antigravity IDE Execution Blueprint)  
**Date:** 23 December 2026  
**Scope:** **Frontend Only** — No Backend, No Database, No Live Server API. Powered by a `services/` layer over a `localStorage`-persisted stateful Mock Store (`pakiza_gov360_licensing_v1`) with mock bridges to Module 01 (`e-office`), Module 02 (`citizen-services`), and Module 04 (`land-property`).  
**Access Boundary:** **Citizens / Businesses NEVER enter the ERP.** Applicants use the 8 public/portal routes under `CitizenPortalShell` (`/portal/licensing/...`); Government Officers use the HRIS `AppShell` (`/licensing-permit/...`).  
**UI Authority:** `ui-instruction.md` (HRIS `criptonhris` Standard — **Screenshot Final**) & Shared Component System (`src/components/shared/`).  
**Statutory Standards:** *Environment Conservation Act 1995 & ECR 2023* (S.R.O. 53/Act/2023 — Green/Yellow/Orange/Red 4-tier matrix), *Fire Prevention and Extinction Act 2003* (Secs 4, 6 non-transferability, Sec 7 NOC), *Local Government Model Tax Schedule* (Trade Licence FY 1 Jul–30 Jun), *BSTI Act 2018*, *Drugs & Cosmetics Act 2023*, and Bangladesh Natural Justice Jurisprudence (Show Cause + Hearing before Cancellation).

---

## 1. Executive Audit & Bangladesh Government Compliance Analysis

### 1.1 Audit of `05-licensing-permit-management.md` Against `ui-instruction.md` & Modules 01–04

| Area | Status in `05-licensing-permit-management.md` | Audit Finding & Locked Resolution |
| :--- | :--- | :--- |
| **UI Spec Conflict (CRITICAL)** | Header stated `Sidebar ২৬০px; Field Radius Rounded-Lg`. | **Conflict Resolved → `ui-instruction.md` Wins.** Officer Sidebar MUST remain **`w-64` (`224px` at 14px root)**, Form Fields **`h-10 rounded-xl` (`14.5px`)**, Filter Fields **`h-8.5 rounded-lg`** / Advanced Filter **`h-9.5 rounded-xl`**. 100% consistent with Modules 01, 02, and 04. |
| **Component Duplication** | Listed `components/shared-in-module/StatusPill, ApprovalChainStrip, SlaBadge` and `certificate/QrCodeBlock` inside `licensing-permit/`. | **Eliminated.** `StatusPill`, `SlaCountdownBadge`, `ApprovalChainStrip`, and `QrCodeDisplay` ALREADY live in `src/components/shared/`. Only `ExpiryBadge` and `RiskCategoryBadge` are newly promoted to `src/components/shared/feedback/`. |
| **Sidebar Gap Found** | Feature #5 & Flow #12 defined **Own Licence Register** (licences held *by* the Ministry itself), but it was **missing from the 66-entry Sidebar**. | **Fixed.** Added **`Own Licences`** under `Licence Register` (total **67 Officer Sidebar entries**) so Ministries can track their own building Fire Licences, vehicle Fitness, and project ECCs. |
| **Universal Configurable Design** | Configurable Licence Catalogue, Fee Schedule, Inspection Checklists, Approval Chains, and Natural Justice Enforcement. | **Approved & Hardened.** Added ECR 2023 4-tier risk matrix, prerequisite licence checks, two-step clearance gating, and non-transferability locks. |

### 1.2 Missing Bangladesh Government Statutory Features Identified & Added

1. **ECR 2023 4-Tier Risk Category Matrix (`GREEN` / `YELLOW` / `ORANGE` / `RED`):** Automatically determines whether a Licence requires **Stage 1 Location Clearance / Design NOC** before Stage 2 Final Licence, sets validity (`5y / 2y / 1y`), enforces mandatory EIA/IEE/Lab reports, and selects the deeper Approval Chain.
2. **Prerequisite Licence Dependency Checker:** Catalogue lets Admin require prerequisite licences (e.g., Fire Licence requires valid Trade Licence; ECC requires Fire Licence + Land Deed). The application wizard auto-verifies active licences already held by the applicant in the Mock Store or prompts upload.
3. **Natural Justice Enforcement Guard (Hard-Coded Business Invariant):** System **blocks** permanent Cancellation unless (a) a Show Cause Notice was issued, (b) the response window elapsed or reply was logged, and (c) Hearing minutes were recorded. Emergency Temporary Suspension follows a separate track with mandatory `reviewDate` and legal justification.
4. **Non-Transferable Statutory Lock (*Fire Act 2003 Sec 6*):** If `isTransferable === false` on a Licence Type, the Transfer form blocks submission and displays a direct `"Start Fresh Application"` button.
5. **Conditional Approval Compliance Tracker:** Conditions attached during Conditional Approval print verbatim on the Licence Certificate AND automatically create follow-up Inspection tasks with deadlines.
6. **Two-Step Clearance Support:** Supports multi-stage permits (e.g., *Location Clearance → ECC*, *Fire Sec 7 Plan NOC → Rule 22 Occupancy → Sec 4 Warehouse Licence*, *Land Use → Construction → Occupancy*).
7. **Double-Payment & Fee-Before-Issue Guard:** Blocks Certificate Issuance if any Demand Note is unpaid and prevents paying the same Demand Note twice.
8. **Live Revocation Propagation to Public QR Verify:** Suspending, cancelling, or letting a Licence expire immediately updates `/portal/licensing/verify` with high-contrast status banners (`ACTIVE` green / `EXPIRED` amber / `SUSPENDED` orange / `CANCELLED` red) — zero PII exposed.
9. **Own Licence Register (Ministry-Held Licences):** Tracks licences the Ministry itself must renew from external agencies (Fire Licence, Vehicle Fitness, Project ECC) with 30/60/90-day alerts and escalation.
10. **Cross-Module Mock Bridges:** Applications, Notices, and Inter-Ministry NOC requests auto-log Dak/Nothi/Smarok references in `e-office`, premises on Ministry land link to `land-property`, and public forms render inside `CitizenPortalShell` (`citizen-services`).

### 1.3 Locked Defaults for Frontend Prototype (Resolving `05-licensing-permit-management.md` Sec 13)

| Open Question | Locked Prototype Default (Configurable in Settings) |
| :--- | :--- |
| **Demo Licence Types Pre-Seeded** | **4** realistic Bangladesh types: (1) **Trade Licence** (FY 1 Jul–30 Jun, annual, capital/category fee + 15% VAT), (2) **Environment Clearance — ECC** (ECR 2023 Green/Yellow/Orange/Red, 2-step Location Clearance, lab test), (3) **Fire Safety Licence** (Fire Act 2003, non-transferable, mandatory inspection, annual), (4) **Product / Commercial Permit** (3-year validity, sample & lab test, BSTI-style). |
| **Fee Timing** | Configurable per Licence Type (`AT_APPLICATION` for Trade Licence; `STAGE_1_APP + STAGE_2_DEMAND_NOTE` for Fire/ECC). |
| **Public Register Fields** | Shows ONLY Licence No, Type, Holder/Business Name, Area/Zone, Issue/Expiry Date, and Status — strictly hides NID, Mobile, Email, and Fee amounts. |
| **Role Switcher** | Supports all **10 ERP Officer Roles** + **Public / Applicant Portal Mode** in the Top Bar switcher. |

---

## 2. Frontend-Only Architecture & Folder Structure

Follows `FOLDER-STRUCTURE.md` and strict unidirectional dependency (`routes → modules → components/shared → components/ui`). Zero cross-module imports.

```text
frontend/src/
├── routes/
│   ├── _authenticated/
│   │   └── licensing-permit/            # ★ 67 Officer Routes (HRIS AppShell — thin wrappers)
│   │       ├── dashboard.tsx
│   │       ├── my-desk/                 # inbox, awaiting-approval, returned, inspection-tasks, parked
│   │       ├── catalogue/               # types, categories-risk, fee-schedule, checklists, terms
│   │       ├── register/                # all, active, expiring-soon, expired, suspended-cancelled, holders, own-licences, $licenceId (Profile 360)
│   │       ├── applications/            # new, verification, query-objection, hearing, rejected, register, $appId
│   │       ├── inspection/              # assign, scheduled, reports, re-inspection, sample-lab
│   │       ├── correspondence/          # notices, inter-ministry, noc-requests, replies-awaited, register
│   │       ├── renewal-changes/         # renewal-due, renewals, amendment, transfer, duplicate, surrender
│   │       ├── enforcement/             # show-cause, suspension, cancellation, fine-penalty, appeal-court
│   │       ├── fee-payment/             # demand-notes, payments, dues-surcharge, refunds, register
│   │       ├── certificate-qr/          # issue, qr-log, public-register, reissue-print
│   │       ├── reports/                 # summary, pendency-sla, renewal-expiry, revenue, enforcement, audit-trail
│   │       └── settings/                # office-area, licence-types, approval-chain, fee-sla, inspection-checklist, notice-templates, audit-log
│   └── _public/portal/licensing/        # ★ 8 Citizen/Business Portal Routes (CitizenPortalShell — NO ERP access)
│       ├── index.tsx                    # All Licences & Citizen Charter Directory
│       ├── apply/$licenceTypeId.tsx     # Multi-step Online Application Wizard
│       ├── my-applications.tsx          # Applicant's Applications + Query Reply + Appeal
│       ├── track.tsx                    # Public Application Tracking
│       ├── my-licences.tsx              # Issued Licences Wallet + PDF Download
│       ├── renew/$licenceId.tsx         # One-Click Renewal Wizard (prefilled)
│       ├── verify.tsx                   # Public QR Licence Verification & Public Directory
│       └── help.tsx                     # Help, FAQ & Licensing Charter
│
├── components/shared/                   # ★ Reused from Modules 01, 02, 04 + 2 New Shared Components
│   ├── (reused unchanged)               # AppShell, AppSidebar, AppTopbar, CitizenPortalShell, PageHeader, AdvancedFilterCard, DataTable, FormSectionCard, FormField Suite, KpiStatCard, ChartCard, StatusPill, SlaCountdownBadge, ApprovalChainStrip, MaskedValue, QrCodeDisplay, StepperWizard, DocumentChecklistUploader, DynamicFormRenderer, CsvImportModal, ConfirmDialog, DetailSheet, MovementTimeline, PrintPreviewModal
│   └── feedback/
│       ├── ExpiryBadge.tsx              # ★ NEW: "Expires in 24d" amber / "Expired 10d ago" red / "Valid" green
│       └── RiskCategoryBadge.tsx        # ★ NEW: ECR 2023 Green / Yellow / Orange / Red risk pill
│
└── modules/licensing-permit/            # ★ Module 05: Self-contained
    ├── menu.ts                          # 67 Officer Sidebar Entries (13 Main Menus, max 2 levels) + 8 Portal items
    ├── index.ts
    ├── constants/                       # licensingConstants.ts (RiskCategories, AppStatuses, LicenceStatuses, EnforcementTypes, StatutoryActs)
    ├── types/                           # catalogue.types.ts, application.types.ts, licence.types.ts, inspection.types.ts, enforcement.types.ts, fee.types.ts
    ├── schemas/                         # All 22 Zod validation schemas (catalogue, application, inspection, approval, enforcement, renewal, fee, admin)
    ├── data/                            # 4 rich Licence Types, 22 Applications, 16 Licences (Active/Expiring/Expired/Suspended/Cancelled), 4 Own Licences, 10 Inspections, 6 Enforcement Cases, 15 Demand Notes
    ├── services/                        # mockLicensingDb.ts (localStorage + e-Office/Land bridge), catalogueService.ts, applicationService.ts, licenceService.ts, inspectionService.ts, correspondenceService.ts, renewalService.ts, enforcementService.ts, feeService.ts, reportService.ts, adminService.ts
    ├── hooks/                           # useLicensingQueries.ts, useLicensingDeskCounts.ts, useLicensingPermissions.ts
    ├── utils/                           # feeSurchargeCalc.ts, validityCalculator.ts, licenceNoGenerator.ts
    ├── components/                      # Module-specific ONLY
    │   ├── licence-profile/             # LicenceProfileHeader.tsx, ValidityTimeline.tsx, ConditionsTracker.tsx
    │   ├── certificate/                 # LicenceCertificatePrintView.tsx (A4 with Seal, QR, Dual Date, Conditions)
    │   └── modals/                      # LicenceAppViewModal.tsx, InspectionReportModal.tsx, ShowCauseModal.tsx, SuspensionCancelModal.tsx, QrVerifyResultCard.tsx
    └── pages/                           # Matches 13 Sidebar Folders 1-to-1 (parameterized list pages for zero duplication)
```

---

## 3. Global Reusable Component System (Zero Inconsistency Guarantee)

Every table, button, search bar, filter card, modal, and form field across Modules 01, 02, 04, and 05 comes exclusively from `src/components/shared/` locked to `ui-instruction.md` (14px root, Inter + Hind Siliguri/Noto Sans Bengali, OKLCH tokens, Screenshot Final):

- **Officer Shell:** `AppShell` + `AppSidebar` (`224px`, 2-level max, light-blue active pill, amber count badges) + `AppTopbar` (`49px`, Role Switcher for 10 Officer Roles + `EN/বাং` + `⌘K`).
- **List Pages:** `PageHeader` (Breadcrumb outside card + Stat/Action Pills + Uppercase Solid Primary CTA) → `AdvancedFilterCard` (4-col collapsible, `h-9.5 rounded-xl`) → `DataTable` (Excel/Print/PDF PII-masked toolbar + Search + Columns + Sort arrows + Alternating rows + **2 light-blue icon buttons `View`, `Process/Edit`** + optional `MoreVertical` overflow).
- **Forms:** `FormSectionCard` + `FormField` Suite (`h-10 rounded-xl bg-muted/20 text-xs font-bold`, `10px` uppercase labels with `*`, inline field-level red errors) + `FormActionBar`.
- **Workflow & Badges:** `ApprovalChainStrip`, `SlaCountdownBadge`, `StatusPill`, `ExpiryBadge` (new), `RiskCategoryBadge` (new), `MaskedValue`, `QrCodeDisplay`, `MovementTimeline`, `DocumentChecklistUploader`, `StepperWizard`, `DynamicFormRenderer`.
- **Charts & KPIs:** `KpiStatCard` + `ChartCard` (Recharts `--chart-1..5`, `CustomChartTooltip`).

---

## 4. Complete Sidebar Menu, Route Map & Role Visibility Matrix

**Officer Role Codes (10 Roles):** `LO` = Licensing Officer | `VER` = Verifier | `INSP` = Inspector | `LEGAL` = Legal Officer | `FIN` = Finance Officer | `APPROVER` = Approving Authority Chain | `FIELD` = Field Office User | `DESK` = Front Desk | `ADMIN` = Office Admin | `AUD` = Viewer/Auditor

| # | Main Menu (13) | Sub Menus (67 Entries) | Route Prefix (`/licensing-permit/...`) | Badge Keys | Primary Roles |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Dashboard** (1) | Dashboard | `/dashboard` | — | All |
| **2** | **My Desk** (5) | Inbox, Awaiting My Approval, Returned To Me, Inspection Tasks, Parked & Follow-Up | `/my-desk/{inbox,awaiting-approval,returned,inspection-tasks,parked}` | `deskInbox`, `deskApproval`, `deskReturned`, `deskInsp`, `deskParked` | All except `AUD` |
| **3** | **Licence Catalogue** (5) | Licence Types, Categories & Risk, Fee Schedule, Document Checklist, Terms & Conditions | `/catalogue/{types,categories-risk,fee-schedule,checklists,terms}` | — | Edit: `ADMIN`; View: All |
| **4** | **Licence Register** (7) | All Licences, Active Licences, Expiring Soon, Expired Licences, Suspended & Cancelled, Licence Holders, **Own Licences** | `/register/{all,active,expiring-soon,expired,suspended-cancelled,holders,own-licences}` | `expiringSoon`, `expiredCount`, `ownExpiring` | All (Profile 360: `/register/$licenceId`) |
| **5** | **Applications** (6) | New Applications, Under Verification, Query & Objection, Hearing, Rejected & Returned, Application Register | `/applications/{new,verification,query-objection,hearing,rejected,register}` | `appNew`, `appVerify`, `appQuery`, `appHearing` | `LO, VER, LEGAL, APPROVER, DESK, FIELD, AUD` |
| **6** | **Inspection & Verification** (5) | Assign Inspection, Scheduled Inspections, Inspection Reports, Re-Inspection, Sample & Lab Test | `/inspection/{assign,scheduled,reports,re-inspection,sample-lab}` | `inspToAssign`, `inspPending`, `labPending` | `LO, INSP, FIELD, APPROVER, AUD` |
| **7** | **Correspondence & NOC** (5) | Notices Issued, Inter-Ministry Letters, NOC / Opinion Requests, Replies Awaited, Letter Register | `/correspondence/{notices,inter-ministry,noc-requests,replies-awaited,register}` | `nocAwaited` | `LO, LEGAL, APPROVER, AUD` |
| **8** | **Renewal & Changes** (6) | Renewal Due, Renewal Applications, Amendment, Transfer of Licence, Duplicate Licence, Surrender | `/renewal-changes/{renewal-due,renewals,amendment,transfer,duplicate,surrender}` | `renewalDue`, `renewalApps` | `LO, VER, FIN, APPROVER, AUD` |
| **9** | **Enforcement & Legal** (5) | Show Cause Notices, Suspension Cases, Cancellation Cases, Fine & Penalty, Appeal & Court Cases | `/enforcement/{show-cause,suspension,cancellation,fine-penalty,appeal-court}` | `showCauseOpen`, `appealsOpen` | `LO, LEGAL, APPROVER, AUD` |
| **10** | **Fee & Payment** (5) | Demand Notes, Payments Received, Dues & Surcharge, Refunds, Fee Register | `/fee-payment/{demand-notes,payments,dues-surcharge,refunds,register}` | `unpaidDemands`, `refundPending` | `LO, FIN, DESK, APPROVER, AUD` |
| **11** | **Certificate & QR** (4) | Issue Certificate, QR Verification Log, Public Register, Reissue & Print | `/certificate-qr/{issue,qr-log,public-register,reissue-print}` | `certToIssue` | `LO, APPROVER, ADMIN, AUD` |
| **12** | **Reports** (6) | Licence Summary, Pendency & SLA, Renewal & Expiry Report, Revenue Report, Enforcement Report, Audit Trail (+ Inspection/Officer/Charter tabs/presets) | `/reports/{summary,pendency-sla,renewal-expiry,revenue,enforcement,audit-trail}` | — | `LO, FIN, LEGAL, APPROVER, ADMIN, AUD` |
| **13** | **Settings & Admin** (7) | Office & Area Setup, Licence Type Setup, Approval Chain Setup, Fee & SLA Setup, Inspection Checklist Setup, Notice Templates, Audit Log | `/settings/{office-area,licence-types,approval-chain,fee-sla,inspection-checklist,notice-templates,audit-log}` | — | `ADMIN` (Audit Log: `ADMIN, APPROVER, AUD`) |

**Citizen / Business Portal Licensing Routes (`/portal/licensing/...` — 8 Items, `CitizenPortalShell`):** `All Licences`, `Apply Online`, `My Applications`, `Track Application`, `My Licences`, `Renew Licence`, `Verify Licence (QR)`, `Help & Charter`.

---

## 5. Page-by-Page Screen Specification

### 5.1 Officer Dashboard (`/licensing-permit/dashboard`)
- **Top `FilterBar`:** Licence Type, Risk Category (`Green/Yellow/Orange/Red`), Office/Zone, Date Range.
- **Row 1 — 6 Clickable KPI Stat Cards (`KpiGrid`):**
  1. New Applications Today (`primary`)
  2. Pending Verification / Inspection / Approval (`warning` + SLA overdue sub-label)
  3. Active Licences (`success`)
  4. Expiring in 30/60/90 Days (`rose`)
  5. Monthly Fee & Fine Collected (`info` — BDT + Dues sub-label)
  6. Active Enforcement & NOC Awaited (`violet`)
- **Row 2 — Charts (`grid-cols-1 xl:grid-cols-3 gap-4`):**
  - Left (2 cols): **Applications Received vs. Licences Issued** (`AreaTrendChart`, 30d/90d/1y).
  - Right (1 col): **Active Licences by Risk Category** (`DonutBreakdownChart` — Green/Yellow/Orange/Red).
- **Row 3:** **Urgent Action Queue** (SLA Overdue Applications, Expiring Own/Holder Licences, Show Cause Deadlines, Overdue NOC Replies) in compact Dashboard Table format.

### 5.2 ★ Licence Profile 360 (`/licensing-permit/register/$licenceId`)
- **Sticky Header:** Licence No (copyable), Licence Type, `RiskCategoryBadge`, Holder/Business Name, live `StatusPill` (`ACTIVE`/`SUSPENDED`/`CANCELLED`/`EXPIRED`), `ExpiryBadge`, Issue & Expiry Dates (Dual Calendar), inline `QrCodeDisplay`, and role-gated Quick Actions (`Renew`, `Amend`, `Issue Show Cause`, `Suspend/Cancel`, `Print A4 Certificate`).
- **7 Internal Tabs (Allowed ONLY inside opened Licence Profile 360):**
  1. **Overview:** Holder & Business details (`MaskedValue` NID/Mobile), Premises address (with link to Land Profile if on Ministry land), Legal Basis (Act/Section), Transferability flag, Active Conditions list.
  2. **Applications:** Full history of New, Renewal, Amendment, Transfer, Duplicate, Surrender applications.
  3. **Inspection:** Inspection reports, checklist pass/fail score, site photos, Sample & Lab Test results, Re-inspection log.
  4. **Fee & Payments:** Demand Notes, paid receipts, late Surcharges, Fines, Refunds.
  5. **Enforcement:** Show Cause notices, Hearing minutes, Suspension/Cancellation orders, Appeals, Court Stay orders.
  6. **Documents:** Uploaded checklists, Inter-Ministry NOC letters, issued Certificate versions.
  7. **History:** Complete `MovementTimeline`, `ApprovalChainStrip` history, and immutable Audit Log.

### 5.3 Key Module Screens (All Composed from Shared `PageHeader` + `AdvancedFilterCard` + `DataTable`)
- **My Desk (5 pages) & Applications (6 pages):** Clicking any application opens `LicenceAppViewModal` (shows Applicant summary, Prerequisite Licence check, Verification status, Inspection report, NOC status, Demand/Payment status, `ApprovalChainStrip`, and role-gated next-step buttons — **blocks Approval if mandatory Inspection or NOC is incomplete**).
- **Inspection & Verification (5 pages):** `Assign Inspection` (inspector workload indicator), `Scheduled Inspections`, `Inspection Reports` (dynamic checklist renderer per Licence Type + photo upload + Pass/Objection/Re-inspect decision), `Re-Inspection`, `Sample & Lab Test` (Sample ID, Lab name, Test parameters, Pass/Fail certificate).
- **Enforcement & Legal (5 pages):** `Show Cause Notices` (response deadline countdown), `Suspension Cases` (temporary + mandatory review date), `Cancellation Cases` (**hard-locked until Show Cause + Hearing completed**), `Fine & Penalty` (statutory limit validator + auto Demand Note), `Appeal & Court Cases` (enforces different adjudicating officer than original decision-maker + Court Stay lock).
- **Certificate & QR (4 pages):** `Issue Certificate` queue (**blocks if Demand Note unpaid**; opens A4 preview with Seal, Signature, Conditions, Dual Date, SVG QR), `QR Verification Log` (scan audit), `Public Register` (zero-PII public view), `Reissue & Print` (marks previous duplicate invalid).
- **Citizen / Business Portal (`/portal/licensing/...` — 8 pages):** All Licences + Citizen Charter cards, 5-step Online Apply Wizard (auto-checks prerequisite licences & renders dynamic fields), Track Application, My Licences wallet with A4 Download, 1-click Renewal Wizard (prefills prior data + auto-calculates late surcharge), and Public QR Verification page.

---

## 6. Complete Form & Field Specification (All 22 Forms)

All forms strictly use `FormSectionCard`, `FormField` (`h-10 rounded-xl bg-muted/20 text-xs font-bold`), Zod validation with **field-level inline red errors**, and `FormActionBar`. Required fields are marked `*`.

| # | Form Name | Exact Fields, Types & Validation Rules |
| :--- | :--- | :--- |
| **1** | **Admin — Licence Type Setup** | `nameBn*`, `nameEn*`, `code*` (unique), `riskCategory*` (`GREEN`/`YELLOW`/`ORANGE`/`RED`), `legalBasis*` (Act & Section), `issuingAuthority*`, `areaScope*`, `eligibleApplicants*` (`INDIVIDUAL`/`BUSINESS`/`ORG`), `eligibilityText`, `prerequisiteLicenceTypeIds` (MultiSelect), `requiresLocationClearance*` (Yes/No), `validityValue*` + `validityUnit*` (`DAYS`/`MONTHS`/`YEARS`/`FISCAL_YEAR`), `isRenewable*`, `renewalWindowDays`, `lateSurchargeRule` (`PERCENT`/`FIXED` + value), `feeCalculationType*` (`FIXED`/`CATEGORY`/`CAPITAL`/`AREA`), `vatPercent` (default `15`), `paymentTiming*` (`AT_APPLICATION`/`POST_APPROVAL`/`TWO_STAGE`), `inspectionRequired*`, `nocRequired*` + `nocAgencies`, `hearingRequired`, `isTransferable*`, `approvalChainId*`, `slaWorkingDays*`, `termsHtml*`, `citizenCharterHtml*`, `effectiveFrom*`. |
| **2** | **Generic Licence Application** | `licenceTypeId*`, `applicationMode*` (`NEW`/`RENEWAL`/`AMENDMENT`), `applicantType*` (`INDIVIDUAL`/`SOLE_PROP`/`PARTNERSHIP`/`COMPANY`/`ORG`), `fullName*`, `nidNumber*` (10/13/17 digits), `dob`, `mobile*` (11 digits + OTP mock), `email`, `address*`, `hasRepresentative` (if Yes: `repName*`, `repRelation*`, `repNid*`, `repMobile*`, `repAuthDoc*`), `declaration*` (checkbox), `signatureOrConsent*`. |
| **3** | **Business / Entity Info** | `entityName*`, `businessCategory*`, `ownershipType*`, `capitalOrInvestmentBdt` (Number), `tinNumber`, `binVatNo`, `rjscRegNo` (required if Company), `premisesAddress*`, `holdingNo`, `ward`, `zone`, `premisesOwnership*` (`OWNED`/`RENTED`), `rentAgreementExpiry` (if Rented), `employeeCount`, `prevLicenceNo` (if Renewal/Amendment), `otherActiveLicences`. |
| **4** | **Trade Licence (Sample)** | `businessScheduleClass*` (Model Tax Schedule), `paidUpCapitalBdt*`, `shopAreaSqft`, `signboardAreaSqft`, `holdingTaxReceiptNo`, `ownerPhoto*`, `nidCopy*`, `tinCert`, `rentOrOwnershipDeed*`, `deedOrIncorporation` (conditional), `fiscalYear*` (`2026-2027`). |
| **5** | **ECC / Fire Licence (Sample)** | `projectOrBuildingClass*`, `riskCategory*` (`GREEN`/`YELLOW`/`ORANGE`/`RED`), `landAreaDecimal*`, `buildingAreaSqft*`, `processDescription*`, `machineryList`, `layoutPlan*`, `landDeedOrMutation*`, `locationClearanceNo` & `date` (required for Yellow/Orange/Red), `etpAndWastePlan` (ECC), `fireSafetyEquipmentPlan` (Fire), `safetyOfficerName*`, `designation*`, `mobile*`. |
| **6** | **Document Upload Row** | `docType*` (from Checklist), `docNo`, `issueDate` (≤ today), `issuingAuthority`, `file*` (PDF/JPG/PNG ≤ 5MB), `expiryDate`, `applicantNote`, `officerVerifyStatus` (`OK`/`MISSING`/`WRONG` + reason). |
| **7** | **Fee / Demand & Payment** | `demandNoteNo` (auto), `refAppOrLicenceNo` (auto), `feeBreakdown` (auto read-only: Base, VAT 15%, Surcharge, Fine, Total), `paymentMethod*` (`ONLINE`/`EKPAY`/`A_CHALLAN`/`BANK`/`COUNTER`), `transactionOrChallanNo*` (unique), `paymentDate*`, `receiptFile`. |
| **8** | **Officer Verification** | `appNo` (auto), `verifier` & `date` (auto), `checklistResults*` (per-doc `OK`/`MISSING`/`WRONG` + note), `historyChecked*` (checkbox: prior licences/dues/suspensions reviewed), `outcome*` (`PROCEED`/`SEND_QUERY`/`RECOMMEND_REJECT`), `queryText` (if Query). |
| **9** | **Inspection Report** | `refNo` (auto), `inspector` (auto), `inspectionDateTime*`, `siteLocation*`, `presentPersons`, `checklistResponses*` (dynamic per Licence Type: `PASS`/`OBJECTION`/`NA`), `measurements`, `sitePhotos*`, `sampleCollected` (if Yes: `sampleNo*`, `labId*`), `objectionDetails`, `rectificationDays`, `recommendation*` (`APPROVE`/`RE_INSPECT`/`REJECT`), `signature`. |
| **10** | **Approval / Return** | `refNo` & `step` (auto), `decision*` (`RECOMMEND`/`APPROVE`/`APPROVE_CONDITIONAL`/`RETURN`/`REJECT`), `conditions` (required if conditional), `reason*` (min 10 chars on Return/Reject), `nextStep` (auto from Chain), `remarks` (self-approval & step-skip blocked). |
| **11** | **Licence Certificate Issue** | `appNo` (auto), `licenceNo` (auto unique), `holderInfo` (auto read-only), `issueDate*` (≥ today), `expiryDate` (auto from Catalogue validity), `conditionsHtml` (auto + extra), `signatoryPostId*`, `sealAndSignature` (auto), `qrCode` (auto), `printCopies`, `deliveryMode*` (`PORTAL`/`COUNTER`/`POST`). |
| **12** | **Renewal Application** | `prevLicenceNo*` (auto-validates not Cancelled/Surrendered), `holderSummary` (auto), `hasChanges*` (`NO`/`YES` + `changeDetails*`), `duesAndSurchargeSummary` (auto), `updatedDocs*`, `declaration*`. |
| **13** | **Amendment / Transfer** | `licenceNo*` (**Transfer blocked if `isTransferable === false`**), `changeType*` (`NAME`/`ADDRESS`/`SCOPE`/`OWNERSHIP`/`TRANSFER`), `oldValue` (auto), `newValue*`, `reason*`, `newHolderDetails` (`name*`, `nid*`, `tin`, `eligibilityDocs*` — if Transfer), `duesClearedProof*`, `supportingDocs*`, `fee` (auto). |
| **14** | **Suspension / Cancellation** | `licenceNo*`, `actionType*` (`TEMP_SUSPENSION`/`CANCELLATION`), `allegationReason*`, `legalBasis*`, `evidenceRef*`, `showCauseIssued*` & `date` (**mandatory for Cancellation**), `hearingDate` & `minutes` (**mandatory for Cancellation**), `suspensionUntil` & `reviewDate` (mandatory for Suspension), `orderTextAndAppealPath*`. |
| **15** | **Appeal Application** | `originalOrderNo*` & `date*`, `refAppOrLicenceNo*`, `appealGrounds*` (min 20 chars), `supportingDocs`, `requestHearing*` (Yes/No), `lawyerOrRep` (optional + auth letter), `contactMobileOrEmail*`. |
| **16** | **Notice Issue** | `noticeType*` (`HEARING`/`SHOW_CAUSE`/`EXPIRY_WARNING`/`GENERAL`), `refLicenceOrAppId*`, `recipients*`, `subject*`, `bodyHtml*`, `replyDeadline*` (future date), `hearingDateAndVenue`, `publishToPortal*`, `deliveryChannels*` (`POTROJARI`/`PORTAL`/`SMS`/`EMAIL`). |
| **17** | **NOC / Opinion Request** | `refAppOrLicenceId*`, `targetMinistryOrAgency*`, `queryDetails*`, `attachedDocs`, `expectedReplyDate*`, `reminderDate` (auto), `letterDraftHtml*`. |
| **18** | **Enforcement / Fine** | `refLicenceOrCaseId*`, `violationSummary*`, `legalBasis*`, `fineAmountBdt*` (validated against statutory ceiling), `dueDate*`, `paymentStatus*` (`UNPAID`/`PAID`/`INSTALLMENT`), `receiptNo`, `nextAction`. |
| **19** | **Hearing Record** | `caseOrAppNo` (auto), `hearingDateTime*`, `venue*`, `chairOfficer*`, `attendees*`, `statementSummary*`, `submittedDocs`, `decisionOrRecommendation*`, `nextHearingDate`. |
| **20** | **Admin — Fee & SLA Setup** | `licenceTypeId*`, `subClass`, `feeAmountOrRate*`, `vatPercent`, `surchargeRuleType` + `value`, `effectiveFrom*`, `stepSlaDays*`, `escalationTriggerDays`. |
| **21** | **Admin — Inspection Checklist** | `licenceTypeId*`, `items*` (repeatable: `label*`, `responseType*` `PASS_FAIL`/`YES_NO`/`NUMBER`/`TEXT`, `photoRequired`, `mandatory`, `legalRef`), `effectiveFrom*`. |
| **22** | **Admin — Approval Chain** | `workType*` (`NEW`/`RENEWAL`/`AMENDMENT`/`SUSPENSION`/`CANCELLATION`/`FINE`), `licenceTypeOrRisk`, `steps*` (ordered `postTitle*`, `role*`, `isFinalDecision*`), `valueOrRiskThreshold`, `delegationRule*`, `effectiveFrom*`. |

---

## 7. Core TypeScript Interfaces & Stateful Mock Service Contract

```typescript
export type LicensingRole =
  | 'LO' | 'VER' | 'INSP' | 'LEGAL' | 'FIN' | 'APPROVER' | 'FIELD' | 'DESK' | 'ADMIN' | 'AUD';

export type RiskCategory = 'GREEN' | 'YELLOW' | 'ORANGE' | 'RED';

export type LicenceStatus =
  | 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'SHOW_CAUSE' | 'SUSPENDED' | 'CANCELLED' | 'SURRENDERED';

export interface LicenceTypeConfig {
  id: string;
  code: string;                        // e.g. "LIC-TL", "LIC-ECC", "LIC-FIRE", "LIC-CM"
  nameBn: string;
  nameEn: string;
  riskCategory: RiskCategory;
  legalBasis: string;                  // e.g. "Fire Prevention and Extinction Act, 2003 (Sec 4)"
  prerequisiteTypeIds: string[];
  requiresLocationClearance: boolean;
  validityValue: number;
  validityUnit: 'DAYS' | 'MONTHS' | 'YEARS' | 'FISCAL_YEAR';
  isRenewable: boolean;
  isTransferable: boolean;             // false for Fire Licence (Sec 6)
  inspectionRequired: boolean;
  nocRequired: boolean;
  baseFeeBdt: number;
  vatPercent: number;                  // default 15
  lateSurchargePercent: number;
  slaWorkingDays: number;
  customFields: DynamicFieldDef[];
  inspectionChecklist: InspectionCheckItem[];
}

export interface IssuedLicence {
  id: string;
  licenceNo: string;                   // e.g. "LIC-2026-FIRE-00142"
  licenceTypeId: string;
  isOwnMinistryLicence: boolean;       // true for Own Licence Register
  holderName: string;
  holderNid: string;                   // Masked via MaskedValue; hidden on Public QR
  businessName: string;
  premisesAddress: string;
  linkedLandId?: string;               // Bridge to Module 04
  issueDate: string;
  expiryDate: string;
  status: LicenceStatus;
  conditions: { id: string; text: string; dueDate?: string; complied: boolean }[];
  qrVerificationCode: string;
  suspensionReviewDate?: string;
  cancellationOrderRef?: string;
}
```

### Mock Service Layer (`src/modules/licensing-permit/services/`)
- `mockLicensingDb.ts` persists to `localStorage` (`pakiza_gov360_licensing_v1`) with 4 pre-seeded Licence Types, 22 Applications spanning every stage, 16 Issued Licences (Active, Expiring Soon, Expired, Suspended, Cancelled), 4 Own Ministry Licences, 10 Inspections, 6 Enforcement Cases, and 15 Demand Notes.
- Enforces hard business invariants in frontend services: blocks Approval without mandatory Inspection/NOC, blocks Certificate Issue when unpaid, blocks Cancellation without Show Cause + Hearing, blocks Transfer when `isTransferable === false`, blocks Appeal by original decision-maker, and syncs live badge counts across all 67 Sidebar entries.

---

## 8. Google Antigravity IDE — Phased Execution Plan

Reusing `AppShell`, `CitizenPortalShell`, `src/styles/index.css`, and `src/components/shared/` from Modules 01, 02, and 04, execute Module 05 in 6 clean sprints:

| Phase | Goal & Deliverables | Verification Gate |
| :--- | :--- | :--- |
| **Phase 1: New Badges & Module Core** | Add `ExpiryBadge` and `RiskCategoryBadge` to `src/components/shared/feedback/`. Build `licensing-permit/` `constants/`, `types/`, `schemas/` (22 Zod schemas), `utils/` (Fee/VAT/Surcharge calc, Validity calc), `data/`, `services/mockLicensingDb.ts`, and `menu.ts` (67 Officer + 8 Portal entries). | Verify Fee+15% VAT+Surcharge math, FY 30 June expiry calculation, and Role Switcher for all 10 roles. |
| **Phase 2: Dashboard, My Desk, Catalogue & Register 360** | Build `DashboardPage` (6 KPIs + Recharts + Urgent Queue), `MyDeskQueuePage` (5 routes), all 5 `Licence Catalogue` pages, all 7 `Licence Register` pages (including **Own Licences**), and **`LicenceProfilePage` (360 View with 7 internal tabs & Conditions tracker)**. | Verify clicking any Licence opens Profile 360; Own Licences show separate ministry renewal alerts. |
| **Phase 3: Applications, Inspection & Correspondence/NOC** | Build all 6 `Applications` pages + `LicenceAppViewModal`, all 5 `Inspection & Verification` pages (dynamic checklist, site photos, re-inspection, sample & lab test), and all 5 `Correspondence & NOC` pages (with Inter-Ministry reminder SLA). | Confirm Approval button stays locked until mandatory Inspection Report & NOC reply are recorded. |
| **Phase 4: Renewal/Changes, Enforcement/Legal & Fee/Payment** | Build all 6 `Renewal & Changes` pages (with non-transferable Fire Licence lock), all 5 `Enforcement & Legal` pages (with Natural Justice Show Cause + Hearing lock before Cancellation, and different-officer Appeal guard), and all 5 `Fee & Payment` pages (double-payment lock). | Test Cancellation lock (fails without Show Cause + Hearing → succeeds after both logged → QR immediately shows `CANCELLED`). |
| **Phase 5: Certificate/QR, Reports & Settings** | Build all 4 `Certificate & QR` pages (A4 Print Preview with Dual Date, Seal, Conditions, SVG QR), all 6 `Reports` pages (PII-masked exports + Charter Compliance), and all 7 `Settings & Admin` pages. | Issue a Licence → preview A4 Certificate → verify live entry in QR Verification Log & Public Register. |
| **Phase 6: 8 Citizen Portal Licensing Routes & Final QA** | Build all 8 `/portal/licensing/...` pages inside `CitizenPortalShell` (All Licences/Charter, Apply Wizard with prerequisite check, Track, My Licences, 1-click Renew, Public QR Verify, Help). Test all 67 Officer + 8 Portal links, Dark Mode, `EN/বাং`, and `vite build`. | Zero 404s, zero console/TS errors, zero PII on Public QR Verify, 100% `ui-instruction.md` parity with Modules 01, 02, and 04. |
