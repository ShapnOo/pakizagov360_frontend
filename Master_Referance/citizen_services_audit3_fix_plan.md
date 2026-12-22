# Citizen Services Portal — Panel Audit #3 Fix Plan (Form Fields & View Modals Focus)

- **Source:** Citizen Services Portal — Panel Audit 3 (Tahmid Afsar Shapno, 22 Dec 2026)
- **Product:** Pakiza Gov360 ERP — Module 02 (`src/modules/citizen-services/`)
- **Current Baseline Score:** User Friendliness `7.8` • Feature `8.0` • Form Fields `7.3` • View Modals `7.6` • Govt Standards `7.1`
- **Target:** Close every Form Field gap, View Modal gap, State-Transition Guard gap, and Portal Security/UX gap so **wrong paths are blocked by the system itself** and every form & view modal is approval-grade.
- **Execution Rule:** Every phase is verified with `npm run build && npm test` and committed individually on `main` (local only).

> **Standing Decisions Preserved:**
> - Officer Back-Office keeps `SUPER_ADMIN` default, `260px` sidebar, `rounded-lg` fields, and topbar `⌘K` (no duplicate sidebar Global Search).
> - Public Citizen Portal (`/portal/*`) defaults to Bangla (`bn`) with `EN / বাং` toggle.

---

## Phase Map (10 Phases — Extra Focus on Forms & View Modals)

| Phase | Title | Primary Focus | Priority |
| --- | --- | --- | --- |
| **Phase 1** | Central State-Transition Guard & Officer Desk Gate | Logic Guards + Security | 🔴 P0 |
| **Phase 2** | **Form Upgrade A:** Approval, Certificate Issue & Reissue Forms | Form Fields + Preview | 🔴 P0 |
| **Phase 3** | **Form Upgrade B:** Verification, Inspection, Assign & Park Forms | Form Fields + Inline Errors | 🔴 P0 |
| **Phase 4** | **Form Upgrade C:** Payment, Demand Note & Query Composer Forms | Form Fields + Duplicate Guards | 🔴 P0 |
| **Phase 5** | **Form Upgrade D:** Apply Wizard, Query Reply, Appeal & Representative Forms | Citizen Forms + Real Upload | 🔴 P0 |
| **Phase 6** | **View Modal Upgrade A:** Citizen Certificate Preview & `/portal/verify` | View Modals + Expiry | 🟠 P1 |
| **Phase 7** | **View Modal Upgrade B:** Citizen Application Detail, Track & Conditions | View Modals + Dead-End Fix | 🟠 P1 |
| **Phase 8** | **Form Upgrade E:** Service Setup, Category, Checklist, Charter & Form Builder CRUD | Admin Forms + Validation | 🟠 P1 |
| **Phase 9** | SLA Clock Accuracy (Dhaka TZ + Pause Extension), My Desk & Bulk Actions | Workflow & Queue Logic | 🟠 P1 |
| **Phase 10** | Mobile Drawer Nav, 404 Page, Dashboard/Report Filters, Profile/Vault & Global Search | Views, Nav & Final Polish | 🟡 P2 |

---

## Phase 1 — Central State-Transition Guard & Officer Desk Gate
**Files:** `src/modules/citizen-services/utils/transitionGuard.ts` (new), `cspService.ts`, `PublicCitizenPortal.tsx`, `src/App.tsx`

- **Close Officer Desk Backdoor:**
  - Remove direct unauthenticated jump from `/portal` Demo Controls straight into `/citizen-services/dashboard` as `SUPER_ADMIN`.
  - Clicking **Officer Desk** from Demo Controls navigates to `/login` (or requires authenticated workspace session), never bypassing auth.
- **Single Source of Truth Transition Table (`ALLOWED_TRANSITIONS`):**
  - Reject invalid jumps everywhere (both UI buttons **and** inside `cspService.ts`):
    - `REJECTED`, `CLOSED`, `WITHDRAWN`, `CERTIFICATE_ISSUED` are **terminal** — block Assign, Park, Close, Inspection, Document Verification, or re-opening via stale modals.
    - Block `APPROVED` when mandatory documents are unverified (`PENDING`/`DEFICIENT`/`WRONG`) or upfront `APPLICATION_FEE` is unpaid.
    - Block `AWAITING_APPROVAL` when `service.inspectionRequired && !application.inspectionReport`.
    - Block **override** of `NOT_RECOMMENDED` inspection report without mandatory override justification (min 10 chars).
- **Tighten Self-Approval & Rejection Authority:**
  - Record `verifiedByPostId` when an officer verifies documents so the verifier **cannot** self-approve even if unassigned.
  - Allow `AUTH` / `SUPER_ADMIN` to reject at `AWAITING_APPROVAL` even when assigned to them.
  - Prevent `ADMIN` from approving or rejecting substantive applications.
- **Duplicate Guards:**
  - Block issuing duplicate `VALID` certificates for the same `applicationId`.
  - Block `Certificate Issued` directly from any status other than `APPROVED`.
  - Block paying an already-`PAID` record and block duplicate `transactionRef` / `challanNo`.
  - Block issuing a `Demand Note` on terminal statuses.

---

## Phase 2 — Form Upgrade A: Approval, Certificate Issue & Reissue Forms
**Files:** `ApplicationViewModal.tsx`, `CertificatesPage.tsx`, `cspTypes.ts`, `cspService.ts`

### 2.1 Approval Form Fields (`ApplicationViewModal.tsx`)
- [ ] **Decision Type** selector: `Standard Approval` vs `Conditional Approval` (searchable `FormSelect`).
- [ ] **Validity From** (`date`, defaults to today) & **Validity To** (`date`, auto-calculated from `service.validityMonths` in calendar months, editable).
- [ ] **Approval Conditions** (`textarea`, **required** when Conditional Approval is selected, min 10 chars).
- [ ] **Approval Note / Order Ref** (`input`, optional official reference number).
- [ ] **Inline field errors** (not toast-only) below each invalid field.

### 2.2 Certificate Issue Form & Live Pre-Issue Preview (`CertificatesPage.tsx`)
- [ ] Replace bare confirmation modal with a **2-column Issue Form + Live A4 Certificate Preview** (showing holder name, masked NID, service-specific fields, dual date, expiry, conditions, QR preview **before** clicking confirm!).
- [ ] **Signatory Picker** (searchable `FormSelect` of authorized `AUTH`/`SUPER_ADMIN` posts — no hardcoded post ID).
- [ ] **Issue Date** (`date`, defaults to today, validates not in the future).
- [ ] **Delivery Method** (`ONLINE` / `COUNTER` / `POST`); when `POST` is selected, require & show **Verified Mailing Address** input.
- [ ] **"I have verified holder name, NID, service data, validity & conditions"** mandatory checkbox (enabled after previewing).
- [ ] **Add Delivery Stage Fields** (`READY` → `DISPATCHED` → `HANDED_OVER` / `DELIVERED`, receiver name/phone, postal tracking no) so Feedback is requested after delivery.

### 2.3 Reissue / Correction Form (`CertificatesPage.tsx`)
- [ ] Block reissuing `REVOKED` or `SUPERSEDED` certificates directly without an approved correction request (or clearly restrict to `VALID` / `EXPIRED` with fresh validity dates).
- [ ] Editable fields: **Corrected Holder Name**, **New Validity From / To** (never silently copy an already-expired date!), **Correction Reason** (min 10 chars).
- [ ] On **Revoke Certificate**, also update the linked application status/history and log a citizen SMS/Portal notification so the citizen sees revocation immediately.

---

## Phase 3 — Form Upgrade B: Verification, Inspection, Assign & Park Forms
**Files:** `ApplicationViewModal.tsx`, `cspService.ts`, `cspTypes.ts`

### 3.1 Document Verification Form
- [ ] Separate **Save Remark & Status** button per document (so typing a remark before/after changing status never loses text and saving a remark alone works!).
- [ ] Add **Verification Metadata** fields: `Verified By`, `Verified At`, and **Original Copy / Registry Cross-Check** checkbox (`originalChecked`).
- [ ] Allow **inline preview** for Seed/Vault docs (render clean structured preview card for `#demo-sample` entries instead of dead button, real `<img>`/`<iframe>` for uploaded Data URLs).
- [ ] Inline error when selecting `DEFICIENT` or `WRONG` without a 5+ char remark.

### 3.2 Field Inspection Assignment & Report Form
- [ ] **Remove** the footer shortcut buttons (`Complete Inspection` / `Assign Inspection`) that bypass the real forms — scroll/switch directly to the `QUERY_INSP` tab forms instead!
- [ ] **Assign Inspector Form Fields:**
  - Inspector (searchable `FormSelect`, filtered to field/SO posts)
  - Scheduled Visit Date & Time (reject past dates!)
  - Visit Address & **"Documents citizen must keep ready"** note
  - *"Notify citizen via SMS"* checkbox (persists scheduled date, location & note on `application.inspectionSchedule` so the citizen sees it!)
- [ ] **Inspection Report Form Fields:**
  - Visit Date & Time
  - Visited Address (required)
  - Findings & Observations (required, min 10 chars)
  - Measurements / Technical Readings (optional)
  - **Site Photos** (real image upload via `FileUploadPicker`, optional multiple)
  - **GPS / Coordinates** (optional text input, e.g. `23.7465, 90.3760`)
  - **Inspector Signature** (typed name confirmation) & **Citizen Present** (`name` / toggle)
  - **Recommendation** (`RECOMMENDED` / `CONDITIONAL` / `NOT_RECOMMENDED`) + **Conditional Requirements** field when `CONDITIONAL`

### 3.3 Assign / Reassign Form
- [ ] Populate officer dropdown dynamically from a clean shared **Officer Roster** (not 3 hardcoded IDs; exclude `AUD` and separate Approver pool from Dealing/SO pool).
- [ ] Add fields: **Assignment Reason**, **Due Date**, **Priority** (`ORDINARY` / `URGENT` / `TOP_PRIORITY`), and show each officer's live **Active Workload count**.
- [ ] Add **Bulk Assign**, **Bulk Forward**, and **Bulk Close** with `ConfirmDialog` on `ApplicationsListPage.tsx`.

### 3.4 Park & Follow-Up Form
- [ ] Add mandatory **Follow-Up / Call-Up Date** (`date`, must be today or future).
- [ ] Mandatory **Park Reason** (min 5 chars) + inline error.
- [ ] Show `Park Reason` & `Follow-Up Date` badge clearly inside the `Parked & Follow-Up` queue table.

---

## Phase 4 — Form Upgrade C: Payment, Demand Note & Query Composer Forms
**Files:** `ApplicationViewModal.tsx`, `PaymentsPage.tsx`, `AssistedCounterPage.tsx`, `PublicCitizenPortal.tsx`, `cspService.ts`

### 4.1 Demand Note Form (`ApplicationViewModal.tsx`)
- [ ] Remove hardcoded `"2500"` default — start empty!
- [ ] Fields: **Fee Head / Particulars** (required), **Base Amount (BDT)** (required, > 0), **Live VAT % Breakdown Preview**, **Other Tax / Signboard Fee**, **Payment Due Date** (required, future date), **Reason / Note**.
- [ ] Block issuing a duplicate pending Demand Note for the same stage.

### 4.2 Counter & Online Payment Form
- [ ] **Officer Collect Payment Modal** (`AssistedCounterPage` / `PaymentsPage`): show editable/verified **Amount**, **Challan No** (required for `A_CHALLAN`), **Payer Name**, **Payer Mobile** (11-digit BD validation), **Payment Date**, **Transaction Reference** (required for `EKPAY`/`MFS`/`CARD`/`BANK` — stop silently inventing fake refs when blank!).
- [ ] **Citizen Pay Modal** (`PublicCitizenPortal`): validate 11-digit BD mobile, add **Payer Name**, clear *"Simulated Demo Payment"* label, and **Retry Payment** button for `FAILED` records.
- [ ] **Citizen Refund Request** form on `/portal/payments` (`PAID` receipts) with mandatory reason; link refund completion check against certificate validity.

### 4.3 Query Composer Form (`ApplicationViewModal.tsx`)
- [ ] Add **Reply Deadline** (`date`, defaults to +5 working days, editable, cannot be past).
- [ ] Add **Requested Documents Multi-Select** (pick which checklist items are missing/deficient).
- [ ] Query text (required, min 10 chars) with inline error.

---

## Phase 5 — Form Upgrade D: Apply Wizard, Query Reply, Appeal & Representative Forms
**Files:** `PublicCitizenPortal.tsx`, `AssistedCounterPage.tsx`, `cspService.ts`

### 5.1 Online Apply Wizard (`/portal/apply`)
- [ ] Step 0 validation: enforce **Service**, **Purpose** (min 5 chars), **Delivery Method** with inline errors (never let user advance blank).
- [ ] Step 1 validation: enforce all required dynamic fields + min/max/pattern checks inline.
- [ ] Step 2 validation: block **Next** if any **required checklist document** is not uploaded (with clear inline red list of missing docs).
- [ ] Step 3 Review: display **complete Applicant Profile (masked NID/Mobile)**, **every Form Field answer with EN/BN label**, **all Uploaded Document filenames**, **full Fee & VAT breakdown**, **Declaration checkbox**, and **Typed Digital Signature**.
- [ ] **Persist `declarationAccepted`, `signatureName`, `declaredAt`** on `ServiceApplication` so officers can verify it inside `ApplicationViewModal`!
- [ ] Add **Save Draft & Resume** button for citizens on `/portal/apply`.

### 5.2 Citizen Query Reply Form
- [ ] Replace fake *"Attach Sample"* button with real **`FileUploadPicker`** (with Vault reuse + real inline preview!).
- [ ] When multiple queries are `OPEN`, let the citizen **select and reply to each specific query** independently (never overwrite all open queries at once!).
- [ ] Restore application to its **previous working stage** (`previousStatus` before `QUERY_SENT`) instead of blindly resetting to `UNDER_VERIFICATION`.

### 5.3 Appeal & Feedback Forms
- [ ] **Appeal Form:** Add **Supporting Document upload** (`FileUploadPicker`), **Appeal Deadline check**, and store appeals in a dedicated `appeals[]` array on the application (only allowed from `REJECTED`, never from `CERTIFICATE_ISSUED`).
- [ ] **Feedback Form:** Allow citizens to submit **service feedback / grievance** on delayed, rejected, or delivered applications (not blocked until `CERTIFICATE_ISSUED`, and blocked on `REVOKED` certificates).

### 5.4 Representative / UDC Counter Form (`AssistedCounterPage.tsx`)
- [ ] Persist **Representative Name, NID, Mobile, Relationship, Authorization Letter upload (`FileUploadPicker`), and Operator Declaration** directly on `ServiceApplication` (`representative?: {...}`) — not concatenated into `purpose`!
- [ ] Validate **Counter Drafts** before promotion/submission (never bypass Representative or Declaration checks).
- [ ] Keep `trackingNo` as `"DRAFT-..."` (not fake `TRK-...`) and SLA unset until actual submission.

---

## Phase 6 — View Modal Upgrade A: Citizen Certificate Preview & `/portal/verify`
**Files:** `PublicCitizenPortal.tsx`, `CertificatesPage.tsx`, `QrCodeDisplay.tsx`

- [ ] **Citizen A4 Certificate Preview Modal** parity with Officer A4 view:
  - Government of Bangladesh logo & org name
  - Dual issue date (Gregorian + Bangla) & **Valid Until** expiry date
  - Dynamic status badge (`VALID` / **`EXPIRED`** / **`REVOKED`** / `SUPERSEDED`)
  - Masked holder NID, Delivery Method, **Approval Conditions**, **Service-specific fields** (e.g. Business Name/Address), Signatory name & designation
  - **Disable / watermark Print** when certificate is `REVOKED`, `EXPIRED`, or `SUPERSEDED`
- [ ] **`/portal/verify` & Officer Verify Screen:**
  - Use unified `effectiveCertStatus(cert)` helper everywhere so **expired certificates always show `EXPIRED`**, never `VALID`!
  - Always display **Expiry Date** and **Verification Timestamp** + **Scannable QR linking to `/portal/verify?cert=...`**.

---

## Phase 7 — View Modal Upgrade B: Citizen Application Detail, Track & Conditions
**Files:** `PublicCitizenPortal.tsx`, `ApplicationViewModal.tsx`

- [ ] **Citizen Application Detail Modal:**
  - Add **Purpose**, **human-readable Form Field answers**, **Delivery Method**, **Linked e-Office Dak No**, **Inspection Schedule & Status** (date, address, docs to keep ready), **Approval Conditions** banner, and **Full Progress Timeline**.
  - Dynamic **Stage Stepper** reflecting `PAYMENT_PENDING`, `QUERY_SENT`, `INSPECTION_PENDING`, `DEMAND_NOTE_ISSUED`, `REJECTED`, and `WITHDRAWN` accurately (never show misleading happy-path bar on rejected/withdrawn cases!).
  - Add **Withdraw**, **Appeal/Reapply**, and **Rate / Feedback** buttons right inside the Detail Modal footer.
  - Zero raw status/action codes anywhere in Bangla or English mode.
- [ ] **`/portal/track` Result Card:**
  - Render **live record** (not stale snapshot) by storing `trackedAppId` instead of copying `ServiceApplication`!
  - Add action shortcuts (**Pay Fee**, **Reply Query**, **View Certificate**, **Details**) when matched.
  - Validate strict **Tracking Prefix format** + full/4-digit mobile match.
- [ ] **Officer `ApplicationViewModal.tsx`:**
  - Display **Approval Conditions**, **Declaration & Signature proof**, **Representative details** (if `REPRESENTATIVE` channel), and **Inspection Schedule**.
  - Make **Linked Dak No** a real clickable button navigating to the Dak detail view in `e-Office`.

---

## Phase 8 — Form Upgrade E: Service Setup, Category, Checklist, Charter & Form Builder CRUD
**Files:** `ServiceCataloguePage.tsx`, `CspSettingsPage.tsx`

- [ ] **Edit & Toggle Active/Inactive** for existing Services, Categories, Checklist items, and Fee Schedules (not Create-only!).
- [ ] **New Service Validation:** block duplicate Service Code, negative Base Fee, VAT `< 0` or `> 100`, SLA `< 1`; start new services as `DRAFT` until configured.
- [ ] **Full Service Setup Fields:** Eligibility EN/BN, Recipient Types (`G2C`/`G2B`/`G2G`), Validity Months, Effective From Date, Inspection Required toggle, Pause SLA on Query toggle.
- [ ] **Checklist Item Fields:** Allowed File Types (`PDF/JPG/PNG`), Max Size (MB), **Where to Get** (EN/BN).
- [ ] **Form Builder Upgrades:** **Edit existing field**, `Placeholder / Help text`, `Default Value`, `Min / Max`, `File Upload` field type, duplicate key check, block saving `select` without options!
- [ ] **Editable 7-Column Citizen Charter Modal** per service (no hardcoded placeholder officer/phone).
- [ ] **Wire Notification Templates** so `cspService.ts` renders the saved template body (replacing `{{tracking_no}}` and `{{service_name}}`) whenever logging `commLogs`!
- [ ] Append **Audit Log** entries on every Catalogue create/edit/toggle.

---

## Phase 9 — SLA Clock Accuracy (Dhaka TZ + Pause Extension), My Desk & Bulk Actions
**Files:** `slaWorkingDays.ts`, `useCspDb.ts`, `ApplicationsListPage.tsx`, `cspService.ts`

- [ ] Fix **Asia/Dhaka (`UTC+6`) date helper** so ISO dates never drift 1 day behind UTC.
- [ ] **Extend `slaDueDate`** when resuming from `QUERY_SENT` (adding paused working days!) and pause SLA during `PAYMENT_PENDING` / `DEMAND_NOTE_ISSUED` / `isParked`.
- [ ] **True My Desk Scoping:**
  - Default `MY_DESK` scope on `DESK_*` queues (`DESK_INBOX`, `DESK_ACTION`, `DESK_INSPECTIONS` filtered by `inspectorPostId`, `DESK_COMPLETED` filtered by actor).
  - Match **sidebar `badgeCounts`** 1:1 with the scoped queue counts.
  - Fix **`Claim Next Unassigned`** to pick the **oldest / earliest SLA due date** application (not `rows[0]`).

---

## Phase 10 — Mobile Drawer Nav, 404 Page, Dashboard/Report Filters, Profile/Vault & Global Search
**Files:** `CitizenPortalShell.tsx`, `PublicCitizenPortal.tsx`, `OfficerDashboardPage.tsx`, `CspReportsPage.tsx`, `CommunicationPage.tsx`, `MaskedValue.tsx`

- [ ] **Mobile Navigation:** Add a **More Menu drawer** on the mobile bottom bar giving access to **Payments**, **Certificates**, **Help/FAQ**, and **Profile/Vault**.
- [ ] **404 / Not Found Page:** Clean friendly fallback inside `CitizenPortalShell` for unknown `/portal/*` URLs.
- [ ] **Profile & Document Vault:** Display **Email**, toggle **Re-mask** properly, mask **DOB / Address**, allow **Add / Preview / Download / Delete** documents in Vault.
- [ ] **Dashboard & Reports:**
  - Add **Date Range / Service / Channel** filters to `OfficerDashboardPage` & `CspReportsPage`.
  - Clickable urgent queue rows opening `ApplicationViewModal` directly.
  - Fix **Charter Compliance** formula: `On-Time Disposed / Total Disposed`.
  - Add **Certificate Report** & **Counter Performance Report** views; display real officer names (not post codes) in `Officer Performance`.
  - Exclude `REVOKED` certificates from *"Issued Certificates"* KPI count.
- [ ] **Citizen Portal Search/Filter:** Add search + status filter on `/portal/my-applications`, `/portal/payments`, `/portal/my-certificates`, `/portal/help`, and category/fee filter on `/portal/services`.
- [ ] **Masking in Comm Logs & CSV:** Mask mobile/email inside `CommunicationPage` table & CSV exports.
- [ ] **Global Search (`⌘K`)**: Include Citizen Applications, Certificates, Payments, and Citizen records alongside `e-Office` results.
- [ ] **Citizen Notification Inbox:** Add `/portal/notifications` view showing `commLogs` matching the active citizen's tracking numbers/mobile.

---

## Final Verification Criteria (After Every Phase)
1. `npm run build` (`tsc -b && vite build`) → **0 errors**
2. `npm test` (`node scripts/test-core.mjs`) → **11/11 checks passed**
3. Zero raw `<select>` elements in `src/modules/citizen-services/` (use searchable `FormSelect`)
4. Zero `dangerouslySetInnerHTML`
5. Individual local commits on `main` (never push unless explicitly requested)
