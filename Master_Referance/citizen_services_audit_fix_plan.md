# Citizen Services Portal — Panel Audit Fix Plan

- **Prepared from:** Citizen Services Portal — Panel Audit (Tahmid Afsar Shapno, 22 Dec 2026)
- **Product:** Pakiza Gov360 ERP — Module 02 (`src/modules/citizen-services/`)
- **Goal:** Close every P0/P1/P2 gap across the Public Citizen Portal (`/portal/*`), Officer Back-Office (`/citizen-services/*`), View Modals, Forms, Security/Masking, and Real QR/Upload flows.
- **Execution rule:** Each phase is self-contained, verified with `npm run build && npm test`, and committed individually (local only).

> **Note on Standing Decisions:**
> - Officer Back-Office keeps `SUPER_ADMIN` default, `260px` sidebar, `rounded-lg` fields, and **no duplicate Global Search sidebar item** (handled by topbar `⌘K` — intentionally 57/58).
> - Public Citizen Portal (`/portal/*`) will default to **Bangla (`bn`)** with a crisp `EN / বাং` toggle, and move the Demo Citizen Switcher & Officer Desk link behind a subtle demo-mode indicator so public views look production-authentic.

---

## Phase Overview (12 Phases)

| Phase | Title | Priority | Target Score Impact |
| --- | --- | --- | --- |
| **Phase 1** | Citizen Payment Flow & Demand Note Settlement | 🔴 P0 | Fixes dead-end `PAYMENT_PENDING` / `DEMAND_NOTE_ISSUED` |
| **Phase 2** | Citizen Query Reply, Feedback, Appeal & Withdraw | 🔴 P0 | Fixes dead-end `QUERY_SENT` / `REJECTED` |
| **Phase 3** | Real Scannable QR Codes & Real File Upload + Vault Reuse | 🔴 P0 | Replaces mock QR & fake PDF stub |
| **Phase 4** | Service Detail + 7-Col Charter Page & Citizen Bangla-First UI | 🔴 P0 | Complete pre-apply info & Bangla labels/toasts |
| **Phase 5** | Citizen Tracking Privacy (Mobile 2FA) & Header Cleanup | 🔴 P0 | Closes privacy leak & hides raw switcher/officer button |
| **Phase 6** | Officer Verification Form & Inspection Report Form | 🔴 P0 | Document-level checks, findings, photos, recommendations |
| **Phase 7** | Rich Application View Modals (Citizen Detail + Officer Modal) | 🟠 P1 | Full human-readable fields, previews, actions, linked Dak |
| **Phase 8** | My Desk Scoping, Assign/Reassign/Bulk Assign & Park Action | 🟠 P1 | Officer-owned queues & no missing actions |
| **Phase 9** | Universal Service Setup CRUD (Catalogue, Fees, Form Builder, Charter) | 🟠 P1 | Turns read-only catalogue into full configurable admin |
| **Phase 10** | Approval Guards, Certificate Preview/Expiry/Correction & Reissue | 🟠 P1 | No self-approval, Admin block, accurate expiry & reissue |
| **Phase 11** | Enriched Service Fields, Validation, Representative Mode & Portal Auth | 🟡 P2 | Trade/Water/Cert/NOC fields, inline errors, OTP login mock |
| **Phase 12** | Masking Consistency, Audit CSV Guard, Notifications, Responsive Nav & Reports | 🟡 P2 | End-to-end polish, SMS logs, tablet/mobile nav, filters |

---

## Phase 1 — Citizen Payment Flow & Demand Note Settlement
**Files:** `PublicCitizenPortal.tsx`, `CitizenPortalShell.tsx`, `cspService.ts`, `mockCspDb.ts`
- Add `/portal/payments` page showing citizen's pending **Application Fees**, **Demand Notes**, and **Paid Receipts**.
- Add **Pay Now** step inside `/portal/apply` when `paymentTiming === "AT_APPLICATION"` and `totalAmount > 0`.
- Support payment method selection (`ekPay`, `A-Challan`, `MFS`, `Card`, `Bank`) with realistic mock confirmation, transaction ref, and `PAID` status update.
- Add **Pay Demand Note** action directly inside `/portal/my-applications` and the Citizen Detail modal when status is `DEMAND_NOTE_ISSUED`.
- Build printable **Receipt Modal** showing:
  - Submission / payment date & time
  - Fee breakdown (base, VAT, signboard/other tax, total)
  - Amount in words (English/Bangla helper)
  - Method, TXN/Challan ref, Document list, and next step
- Remove dead-end for `PAYMENT_PENDING` and `DEMAND_NOTE_ISSUED`.

---

## Phase 2 — Citizen Query Reply, Feedback, Appeal & Withdraw
**Files:** `PublicCitizenPortal.tsx`, `cspService.ts`
- On `/portal/my-applications` & Citizen Detail Modal, when status is `QUERY_SENT`:
  - Show officer's exact **query text**, **sent date**, and **reply deadline**.
  - Add **Query Reply Form** (mandatory reply text + optional supplementary document upload).
  - Submitting resumes SLA (`slaPaused: false`), marks query `REPLIED`, moves status back to `UNDER_VERIFICATION`, logs history + SMS/Email comm log.
- When status is `REJECTED`:
  - Show clear rejection reason code & explanation.
  - Add **Reapply / Appeal** button that opens a pre-filled draft or logs an appeal note.
- When status is `SUBMITTED` / `PAYMENT_PENDING` / `QUERY_SENT`:
  - Add **Withdraw Application** action with confirmation & reason.
- When status is `CERTIFICATE_ISSUED`:
  - Add **Rate & Feedback** form (1–5 stars: overall, time satisfaction, officer behaviour, comment; low rating offers grievance escalation flag).
- Wire all actions cleanly so **no application status is a dead end**.

---

## Phase 3 — Real Scannable QR Codes & Real File Upload + Vault Reuse
**Files:** `QrCodeDisplay.tsx`, `PublicCitizenPortal.tsx`, `AssistedCounterPage.tsx`, `CertificatesPage.tsx`, `ApplicationViewModal.tsx`
- Upgrade `QrCodeDisplay.tsx` to render a **real scannable QR code** (pure TS SVG matrix generator or lightweight zero-bloat QR library encoding the actual verification URL `${origin}/portal/verify?cert=...` or `${origin}/portal/track?trk=...`).
- Add a reusable **`FileUploadPicker`** component:
  - Real `<input type="file">` with `accept` validation (PDF/JPG/PNG) & max MB size check.
  - Stores a Data URL (for small files ≤ 1.5 MB demo limit) or Object URL for **real inline preview** (`<iframe>` for PDF, `<img>` for image).
  - Shows file name, size, **Preview** button, and **Remove / Replace** button.
  - Add **"Pick from Citizen Vault"** option inside `/portal/apply` and Query Reply.
- Remove fake `#mock-pdf` auto-creation where users choose to upload real files (keep optional quick-sample button clearly labeled *"Use Demo Sample"*).

---

## Phase 4 — Service Detail + 7-Col Charter Page & Citizen Bangla-First UI
**Files:** `PublicCitizenPortal.tsx`, `CitizenPortalShell.tsx`, `useAppStore.ts` (or portal-scoped language state), `cspConstants.ts`
- Add `/portal/services/:serviceId` (or clean modal/route) **Service Detail & Citizen Charter View** showing before applying:
  - Description, Recipient types (`G2C`/`G2B`/`G2G`)
  - **Eligibility rules** (from seed data)
  - **Document Checklist** including *"Where to get"* (`whereToGetEn`/`whereToGetBn`), allowed formats & max size
  - **Fee & VAT formula**, payment timing, and payment methods
  - **Citizen Charter 7-column summary**: delivery method, time limit, responsible officer designation, phone, email, grievance contact
  - Primary **"Apply Now"** button
- Make `/portal/*` default to **Bangla (`bn`)** on first open (without changing Officer Back-Office English default!).
- Sweep **every** label, button, status badge, validation message, placeholder, and toast in `PublicCitizenPortal.tsx` & `CitizenPortalShell.tsx` so Bangla mode shows zero raw English status codes like `QUERY_SENT`.
- Add `/portal/help` **Help & FAQ** page displaying `db.faqs` grouped by category + 333 Helpline card.

---

## Phase 5 — Citizen Tracking Privacy (Mobile 2FA) & Header Cleanup
**Files:** `PublicCitizenPortal.tsx`, `CitizenPortalShell.tsx`
- On `/portal/track`:
  - Require **Tracking Number + Registered Mobile Number (last 4 digits or full 11 digits)** before revealing application details.
  - Remove clickable sample tracking chips from public view (move into an unobtrusive *"Demo Hint"* collapsible only when demo toggle is active).
- On `/portal/verify`:
  - Support reading `?cert=` / `?trk=` URL query parameters so scanning a QR code opens the verification result immediately!
- Header & Demo Switcher cleanup:
  - Remove raw unmasked mobile numbers from the Citizen Switcher.
  - Move **Demo Citizen Switcher** and **Officer Desk** button into a subtle collapsible `"Demo Controls"` bar at the bottom/drawer so screenshots & public demos look clean and privacy-safe.

---

## Phase 6 — Officer Verification Form & Inspection Report Form
**Files:** `ApplicationViewModal.tsx`, `cspService.ts`, `cspTypes.ts`
- Replace one-click Verification with a structured **Document Verification Panel**:
  - Per-document status selector: `PENDING` / `VERIFIED` / `DEFICIENT` / `WRONG` (using searchable `FormSelect`)
  - Mandatory remark when marking `DEFICIENT` or `WRONG`
  - **Preview** button for attached document (real image/PDF inline preview)
  - Highlights **Missing Mandatory Documents** from `service.documentChecklist`
  - Mandatory overall verification note before forwarding to Inspection / Approval
- Replace one-click Inspection Complete with a real **Inspection Assignment & Report Form**:
  - **Assign Inspector** (searchable `FormSelect`), inspection date/time, optional *"Notify citizen via SMS"* toggle (logs to `db.commLogs`)
  - **Inspection Report Form**: visited address, findings, measurements (optional), site photos (real image upload preview), and recommendation (`RECOMMENDED` / `CONDITIONAL` / `NOT_RECOMMENDED`)
  - Persists to `application.inspectionReport` and updates status to `INSPECTION_DONE` with audit log.

---

## Phase 7 — Rich Application View Modals (Citizen Detail + Officer Modal)
**Files:** `ApplicationViewModal.tsx`, `PublicCitizenPortal.tsx`
- **Citizen Detail Modal (`/portal/my-applications` & `/portal/track`):**
  - Plain-language large status banner (Bangla/English) + visual **step progress bar**
  - Promised SLA due date & countdown
  - Active **Query Box** with inline reply trigger
  - **Payment & Receipt** summary with Pay Now / Print Receipt
  - Uploaded Documents list with Preview
  - **Certificate Download/Print** when issued
  - Rejection reason & **Appeal/Reapply** button when rejected
  - Quick Help / 333 link
- **Officer `ApplicationViewModal.tsx`:**
  - Full applicant contact block (address, email, NID/mobile with **audited reveal + reason modal**)
  - Assigned Officer & Inspector names
  - **Human-readable Form Values** mapped to `service.customFields` labels (no raw camelCase keys!)
  - Real **Document Preview** + **Missing Mandatory Docs** indicator
  - Previous applications by same citizen
  - **Clickable Linked e-Office Dak** button (navigates directly to `/e-office/dak/:id` if matching Dak exists in `pakiza_gov360_eoffice_v5`)

---

## Phase 8 — My Desk Scoping, Assign/Reassign/Bulk Assign & Park Action
**Files:** `ApplicationsListPage.tsx`, `ApplicationViewModal.tsx`, `useCspDb.ts`, `cspService.ts`
- Scope **My Desk** queues (`Inbox`, `Awaiting Action`, `Inspections`, `Query / Returned`, `Completed By Me`, `Parked`) to the active officer role/post (with a clean `"My Desk / Full Office"` toggle matching `e-Office`).
- Add **Assign / Reassign Officer** action inside `ApplicationViewModal.tsx` and row actions (searchable `FormSelect`).
- Add **Bulk Assign** and **Bulk Close** with `ConfirmDialog` + audit log on `ApplicationsListPage.tsx`.
- Add **Park / Unpark** action with mandatory follow-up date & reason (so the Parked queue is actually usable and populated by officers).
- Add **Close / Archive** action with mandatory close reason & `ConfirmDialog`.

---

## Phase 9 — Universal Service Setup CRUD (Catalogue, Fees, Form Builder, Charter)
**Files:** `ServiceCataloguePage.tsx`, `CspSettingsPage.tsx`, `cspTypes.ts`
- **All Services:** Add **Create Service** & **Edit Service** modal (code, EN/BN name, category, recipient types, SLA days, pause-on-query, inspection required, validity months, fee type, base fee, VAT %, payment timing, status toggle).
- **Service Categories:** Add **Create / Edit / Delete Category** modal.
- **Document Checklists:** Add **Add / Edit / Delete Checklist Item** per service (required flag, format/size limit, *"where to get"* EN/BN).
- **Fee Schedule:** Inline **Edit Fee & VAT** modal per service.
- **Form Builder:** Support **`select` field type with options editor**, **Edit existing field**, **Reorder up/down**, and `section` grouping.
- **Citizen Charter Setup:** Editable **7-column Charter form** per service.
- **Notification Templates:** Editable **template body, channel, language & placeholders** modal.

---

## Phase 10 — Approval Guards, Certificate Preview/Expiry/Correction & Reissue
**Files:** `ApplicationViewModal.tsx`, `CertificatesPage.tsx`, `cspService.ts`, `slaWorkingDays.ts`
- **Approval Guards:**
  - Block **self-approval** (if `actorPostId === assignedOfficerPostId` where applicable)
  - Block **`ADMIN`** from performing substantive final approval (only `AUTH` / `SUPER_ADMIN` can approve)
  - Add distinct **Conditional Approval** option + **Validity From / To** dates inside the Approve form
- **Certificate Issue:**
  - Add **Live A4 Certificate Preview** before issuing
  - Add **Signatory picker** (authorized roles only) & editable **Issue Date**
  - Add **"I have verified all details"** confirmation checkbox before final issue
- **Accurate Expiry & Verification:**
  - Fix expiry calculation to use **calendar months** (not `validityMonths * 20` working days!)
  - Dynamically report **`EXPIRED`** on Verify screen when `expiryDateIso < today`
- **Certificate Correction / Reissue:**
  - Add **Reissue / Correct** workflow: marks old cert `SUPERSEDED` with `replacedByCertNo`, issues corrected cert linked back to the application, records audit log
- **Rich A4 Certificate View:** Organization name/logo, validity dates, approval conditions, and **service-specific fields** (e.g., Business Name/Address for Trade Licence) on both Officer & Citizen views.

---

## Phase 11 — Enriched Service Fields, Validation, Representative Mode & Portal Auth
**Files:** `mockCspSeedData.ts`, `AssistedCounterPage.tsx`, `PublicCitizenPortal.tsx`
- Enrich seeded custom fields for the 4 flagship services:
  - **Trade Licence (12 fields):** add Business Type, Business Address, BIN/TIN, Previous Licence No, Capital/Investment, Signboard sq ft
  - **Water Connection (11 fields):** add New/Transfer type, Owner Name, Sewerage option, Pipe Size, Holding No, Floor Count, Connection Purpose
  - **Certificate (8 fields):** add Subject/Person Name, DOB, Father/Mother Name, Permanent Address, Family Member List
  - **NOC (6 fields):** add Exact Location, Detailed Description, Area/Size, Adjacent Landmark
- Add **Declaration checkbox** + typed/drawn **Signature confirmation** + applicant info summary + **Service Area coverage hint** inside `/portal/apply`.
- Add **Representative / UDC Operator Mode** inside `AssistedCounterPage.tsx` (toggle: Self / Representative; captures Rep Name, NID, Authorization Letter upload, Operator Declaration).
- Add inline field errors (not toast-only) across `/portal/apply`, Query Reply, Verification, Inspection, and Service Setup.
- Add mock **Citizen Registration / Login / OTP** screen + **Profile Edit** modal (with NID verification badge) on `/portal`.

---

## Phase 12 — Masking Consistency, Audit CSV Guard, Notifications, Responsive Nav & Reports
**Files:** `MaskedValue.tsx`, `DataTable` exports, `cspService.ts`, `CitizenPortalShell.tsx`, `OfficerDashboardPage.tsx`, `CspReportsPage.tsx`
- **Consistent PII Masking:**
  - Mask NID & Mobile inside **CSV exports** (export masked strings unless explicitly authorized)
  - Require **reason prompt** and append **audit log entry** (`PII_REVEALED`) whenever an officer clicks Reveal on `MaskedValue`
- **Automatic SMS/Email Comm Logs:**
  - Append real entries into `db.commLogs` on **Query Sent**, **Inspection Scheduled**, **Demand Note Issued**, **Approved**, **Rejected**, and **Certificate Issued**
- **Responsive Navigation:**
  - Show compact top navigation on **tablet (`md`–`lg`)** instead of hiding links
  - Ensure Mobile bottom nav / menu drawer gives access to **Certificates**, **Payments**, **Profile**, and **Help/FAQ**
- **Dashboard & Report Improvements:**
  - Add **Date Range / Service / Channel filters** to `OfficerDashboardPage.tsx` and `CspReportsPage.tsx`
  - Add **Certificate Report** and **Counter Performance Report** views
  - Fix **Charter Compliance** formula to clearly display `On-Time Disposed / Total Disposed` (and separate pending overdue)
  - Replace fabricated sparkline arrays with real computed series or honest `"Demo trend"` footnote
- **e-Office Bridge Polish:**
  - Copy uploaded document metadata into linked e-Office Dak attachments
  - Display live linked Dak status inside `ApplicationViewModal`

---

## Verification Checklist (Per Phase)
1. `npm run build` (`tsc -b && vite build`) → **0 errors**
2. `npm test` (`node scripts/test-core.mjs`) → **all checks passed**
3. Zero raw `<select>` elements in `src/modules/citizen-services/` (use searchable `FormSelect`)
4. Zero `dangerouslySetInnerHTML`
5. Individual local commit(s) on `main` (never push unless requested)
