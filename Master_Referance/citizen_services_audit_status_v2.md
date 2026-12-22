# Citizen Services Portal — Panel Audit Status & Remaining Fix Plan (v2)

- **Date:** 22 December 2026
- **Baseline:** Panel Audit (Tahmid Afsar Shapno) vs. current `main` (`b43b554`)
- **Purpose:** Separate what is **already fixed & committed** from the **remaining micro-gaps**, organized into 4 fast, surgical phases.

---

## Already Fixed & Committed (Previous 12 Phases)

- **Citizen Payments & Demand Notes:** `/portal/payments`, Pay Fee Now inside Ack Slip, Pay Demand Note on `/portal/my-applications`, payment method selector, printable Receipt with **Amount in Words**.
- **Query Reply / Feedback / Appeal / Withdraw:** Full modals & service handlers in `cspService.ts` + `PublicCitizenPortal.tsx` (no dead-end statuses).
- **Real Scannable QR Codes:** `qrcode` library encoding `${origin}/portal/verify?cert=...` and `${origin}/portal/track?trk=...`, auto-lookup via URL query params.
- **Real File Upload + Vault Reuse:** `FileUploadPicker.tsx` with MIME/size checks, inline PDF/image preview, Replace/Remove, Pick from Document Vault, and explicit Demo Sample option.
- **Service Detail + 7-Col Charter & Bangla-First Portal:** `/portal/*` defaults to Bangla (`bn`), Service Detail & Charter modal on every service card, localized status labels via `CSP_STATUS_META`, `/portal/help` FAQ page.
- **Tracking Privacy (Mobile 2FA) & Header Cleanup:** `/portal/track` requires Tracking No + Mobile (last 4 / full 11), Officer Desk button removed from public header, Demo Citizen Switcher uses masked phones behind collapsed `"Demo Controls"`.
- **Verification & Inspection Forms:** Per-document `PENDING` / `VERIFIED` / `DEFICIENT` / `WRONG` + mandatory remark + Missing Mandatory Docs alert + inline preview; Assign Inspector form + Inspection Report form.
- **Rich View Modals + Fixed Height:** `ApplicationViewModal` (human-readable field labels, email/address, assigned officer/inspector, previous apps, `fixedHeight` no tab jump); Citizen Detail modal (status banner, 4-step bar, queries, docs, payments, certificate shortcut, 333 helpline).
- **My Desk Scoping & Actions:** `Filter My Desk / Show Full Office` toggle, `Claim Next Unassigned`, Assign/Reassign Officer, Park/Unpark, Close/Archive.
- **Service Setup CRUD:** Create Service, Add Category, Add Checklist Item, Form Builder `select` field type with options + Move Up/Down reorder.
- **Approval Guards & Certificate Reissue:** `ADMIN` blocked from final approval, self-approval blocked, calendar-month expiry calculation, `Correct & Reissue` workflow, mandatory verify checkbox.
- **Declaration, Profile Edit & Representative Mode:** Typed signature & declaration on `/portal/apply`, Profile Edit modal on `/portal/profile`, Representative/UDC mode & Operator Declaration on `AssistedCounterPage`.
- **Responsive Nav, Audited PII Reveal & Rich Seed Data:** Tablet `md:flex` scrollable nav, automatic `PII_REVEALED` audit log on unmask, **20–25 realistic BD demo records** (`pakiza_gov360_citizen_v2`).

---

## Remaining Micro-Gaps (4 Surgical Phases)

### Phase 1 — Enriched Seeded Service Fields & Inline Validation
**Targets:** `mockCspSeedData.ts`, `PublicCitizenPortal.tsx`
- Enrich custom fields for the 4 flagship services:
  - **Trade Licence (12 fields):** Business Type, Business Address, BIN/TIN, Previous Licence No, Capital/Investment, Signboard sq ft.
  - **Water Connection (11 fields):** New/Transfer, Owner Name, Sewerage option, Pipe Size, Holding No, Floor Count.
  - **Certificate (8 fields):** Subject Name, DOB, Father/Mother Name, Permanent Address, Family Member List.
  - **NOC (6 fields):** Exact Location, Detailed Description, Area/Size, Adjacent Landmark.
- Add inline field errors (not toast-only) on `/portal/apply` required custom fields.

### Phase 2 — Certificate View Polish & Clickable Linked e-Office Dak
**Targets:** `CertificatesPage.tsx`, `PublicCitizenPortal.tsx`, `ApplicationViewModal.tsx`
- Show **organization logo**, **validity expiry date**, **approval conditions**, and **service-specific fields** inside both Officer & Citizen A4 Certificate views.
- Dynamically show **`EXPIRED`** badge on `/portal/verify` when `expiryDateIso < today`.
- Make the **linked e-Office Dak No** inside `ApplicationViewModal` a clickable button that navigates into `e-Office` Dak list.

### Phase 3 — CSV Export PII Masking & Auto Comm Logs
**Targets:** `ApplicationsListPage.tsx`, `AssistedCounterPage.tsx`, `cspService.ts`
- Ensure CSV exports mask NID & Mobile numbers (no raw PII leaked in downloaded CSV).
- Automatically append `db.commLogs` entries on **Demand Note Issued**, **Approved**, **Rejected**, and **Certificate Issued**.

### Phase 4 — Dashboard/Report Filters & Template Editor
**Targets:** `OfficerDashboardPage.tsx`, `CspReportsPage.tsx`, `CspSettingsPage.tsx`
- Add **Service / Channel / Date Range** filters on `OfficerDashboardPage` & `CspReportsPage`.
- Add **Certificate Report** and **Counter Performance Report** views.
- Add **Edit Notification Template** modal inside `CspSettingsPage` (`NOTIFICATION_TEMPLATES` mode).
- Verify `npm run build && npm test` + individual local commits.
