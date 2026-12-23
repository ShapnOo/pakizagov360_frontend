# Pakiza Gov360 ERP — Module 09: Grievance & Citizen Support
## Frontend-Only Master Engineering Specification (Antigravity Ready)

**Product:** Pakiza Gov360 ERP (Universal Bangladesh Government Sector ERP)  
**Module:** Module 09 — Grievance & Citizen Support (`grievance-support`)  
**Scope:** Strictly **Frontend-Only** (Zero Backend, Zero Database — Stateful `localStorage` Mock Service Layer)  
**Target IDE:** Google Antigravity IDE  
**UI Design System Authority:** `ui-instruction.md` (HRIS Screenshot Final — Supersedes Draft Conflicts)  
**Architecture Authority:** `FOLDER-STRUCTURE.md` (Strict Module Isolation + `src/components/shared/`)  
**Default Language:** English (`en`) with live Bangla (`bn`) i18n toggle  

---

## 1. Document Audit & Bangladesh Government Standards Analysis

### 1.1 Audit of `09-grievance-citizen-support.md` vs. Locked Design & Architecture Standards

Your draft specification (`09-grievance-citizen-support.md`) is exceptionally comprehensive on operational workflows—covering 66 officer sidebar entries, 8 citizen portal grievance routes, 50 features, 22 forms, 10 ERP roles, and 9 reports—while strictly preserving the **Zero Citizen ERP Access** boundary. However, auditing it against `ui-instruction.md`, `FOLDER-STRUCTURE.md`, and previously finalized modules (Modules 01, 02, 04, and 05) surfaces **4 critical conflicts/duplications** that are locked and resolved below:

| Audit Area | Draft Spec (`09-grievance-citizen-support.md`) | Locked Master Standard (`ui-instruction.md` / `FOLDER-STRUCTURE.md`) | Resolution Applied |
| :--- | :--- | :--- | :--- |
| **Officer Sidebar Width** | States `Sidebar 260px` | **`w-64` (`224px` at `html { font-size: 14px }`)**, white background, right border | **`ui-instruction.md` wins.** Sidebar locked to `224px` across all 10 modules. |
| **Form & Filter Field Radius** | States `Field Radius Rounded-Lg` | Form Inputs **`h-10 rounded-xl bg-muted/20 text-xs font-bold`**; Filter Bar inputs **`h-8.5 rounded-lg`**; Advanced Filters **`h-9.5 rounded-xl`** | **`ui-instruction.md` wins.** Strict split between form inputs (`rounded-xl`) and list filters (`rounded-lg`). |
| **Duplicated Local Components** | Lists `components/shared-in-module/StatusPill`, `ApprovalChainStrip`, `SlaBadge`, `SensitivityBadge` | `StatusPill`, `ApprovalChainStrip`, and `SlaCountdownBadge` already exist in `src/components/shared/` (Modules 01, 02, 04) | **Deduplicated.** Import those 3 directly from `src/components/shared/`. Promote **`SensitivityBadge`** to `src/components/shared/feedback/SensitivityBadge.tsx` so e-Office, Land, and Grievance share one security-classification badge. |
| **SLA Clock Granularity** | Single generic SLA clock per Grievance Type | Bangladesh RTI Act 2009 mandates 5 distinct statutory clocks (20d, 30d, 24h, 10d, 15d) alongside Cabinet Division GRS timelines | **Upgraded to Multi-Clock SLA Engine** in Settings & Mock Service (configurable working-day / hour timers per track). |

---

### 1.2 Bangladesh Statutory & National Portal Compliance Gap Analysis

Cross-referencing your draft against the **Cabinet Division Grievance Redress System (GRS) Guidelines (2015, revised 2018)** ([BJPA Research](https://www.researchgate.net/publication/393501465_Bangladesh_Journal_of_Public_Administration_BJPA), [SPFMS GRM Guide](https://spfms.gov.bd/uploads/publications/3bab79c0-d20b-42bb-8c97-555553feb1c3.pdf), [DSS GRS Manual](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-dss/2024/12/3c4dab700cd64398b72407e36561e2d8.pdf)), the **Right to Information (RTI) Act, 2009 (Act No. XX of 2009)** ([BD Laws](http://bdlaws.minlaw.gov.bd/upload/act/2021-11-17-11-22-38-37.-The-Right-to-Information-Act-2009.pdf), [CHRI Summary](https://www.humanrightsinitiative.org/programs/ai/rti/international/laws_papers/bangladesh/bangladesh_rti_act_2009_summary.pdf)), and the **Public-Interest Information Disclosure (Provide Protection) Act, 2011** ([The Daily Star Legal Analysis](https://www.thedailystar.net/law-our-rights/news/the-legal-protection-whistleblowers-2098373)), **10 high-impact statutory and operational capabilities** were missing or under-specified in the draft and are now engineered into this Master Spec:

1. **Whistleblower Identity Protection Shield (Public-Interest Information Disclosure Act, 2011):**
   - Statutory protection for citizens or government employees disclosing corruption, abuse of power, or public-interest misconduct.
   - **Frontend Implementation:** Dedicated `isWhistleblowerProtected: boolean` flag. When enabled, complainant PII (name, NID, mobile, address, designation) is masked (`[PROTECTED — ACT 2011]`) across all tables, headers, and exports for every role except `GRO` and `LEGAL`, with every reveal action logged in the immutable Audit Trail.
2. **RTI Act 2009 Multi-Clock Statutory Engine & Note-Sheet Exclusion:**
   - Exact statutory deadlines under Sections 9, 24, and 27:
     - **Standard RTI Request:** `20 working days`
     - **Multi-Unit / Multiple Authority Request:** `30 working days`
     - **Life or Liberty Emergency:** `24 hours` (preliminary response)
     - **Notice of Refusal:** within `10 working days` with statutory exemption reason
     - **Appeal to Appellate Authority:** filed within `30 days`, decided within `15 days` (Sec 24(3))
     - **Information Commission Complaint:** filed within `30 days`, disposal `45–75 days` (Sec 27 penalty indicator: BDT 50/day up to BDT 5,000 for willful delay)
   - **Note-Sheet Exclusion Guard:** Under Section 2 of the RTI Act 2009, internal *note-sheets* are excluded from disclosable information. When attaching e-Office documents to an RTI reply, the UI explicitly flags and blocks internal Note-Sheets from citizen disclosure.
3. **SEA/SH Confidential Fast-Track (Gender-Based / Sexual Exploitation, Abuse & Harassment):**
   - Required by modern Bangladesh Ministry & donor-funded GRM frameworks (World Bank / Cabinet Division).
   - **Frontend Implementation:** Dedicated `SEA_SH_CONFIDENTIAL` sensitivity tier that routes directly to a designated Female/Senior Focal Point, bypasses general intake queues, hides the case from `DESK` and `FIELD` roles, and enforces survivor-centric consent flags before any referral.
4. **Conflict-of-Interest (COI) Hard Guard:**
   - Prevents an accused officer, their direct subordinate, or their immediate unit from triaging, investigating, hearing, or approving a complaint filed against them.
   - **Frontend Implementation:** Mock service checks `complaint.accusedOfficerId` and `complaint.accusedUnitId` against the target assignee/approver; blocks assignment with an inline warning banner and suggests an alternate GRO/Investigator.
5. **Anonymous Complaint Tracking Code + 6-Digit PIN Portal Auth:**
   - Aligns with `grs.gov.bd` anonymous track where citizens submit without phone/NID.
   - **Frontend Implementation:** On submission of `/portal/grievance/anonymous`, the system generates a one-time printable receipt containing `GRS-YYYY-NNNNN` + a 6-digit `PIN` (`pinHash` stored in mock store). Citizens use `Tracking No + PIN` on `/portal/grievance/track` to check status and submit follow-up evidence without revealing identity.
6. **Non-Maintainable Statutory Grounds Checklist (GRS Reject/Close Discipline):**
   - Prevents arbitrary dismissal of citizen complaints.
   - **Frontend Implementation:** Selecting `Reject / Non-Maintainable` requires choosing a statutory ground (`Sub-judice / Court Pending`, `Outside Ministry Jurisdiction`, `Duplicate of Active Case`, `Policy Decision Outside GRS`, `Insufficient Actionable Information after Query`, `Service Matter Covered by Separate Tribunal`) plus mandatory written justification and automatic appeal-right notice to the citizen.
7. **Automatic Interim Reply Trigger on SLA Breach:**
   - Under Cabinet Division GRS practice, if a complex investigation cannot finish within the primary SLA (configurable, e.g., 30 or 45 working days), an **Interim Reply** explaining the delay and revised date must be sent to the citizen.
   - **Frontend Implementation:** When `daysRemaining <= 3` or `overdue`, the Case Officer Desk surfaces a prominent `Send Interim Reply` action pill that logs an official delay notice and extends the internal milestone without erasing the original SLA breach metric.
8. **Remedy Execution Verification Gate before Final Closure:**
   - Prevents "paper closures" where a decision is approved on file but the citizen never receives the promised service, refund, or correction.
   - **Frontend Implementation:** A complaint with `remedyRequired: true` moves to `Resolved — Remedy Pending` and cannot transition to `Closed` until `remedyVerifiedBy` + proof document/citizen confirmation is recorded.
9. **Cabinet Division GRS Monthly Progress Export Format:**
   - Standard reporting columns expected by Ministry GRS Focal Points and Cabinet Division (`Opening Balance`, `Received This Month`, `Transferred In/Out`, `Disposed Within SLA`, `Disposed Overdue`, `Non-Maintainable`, `Closing Pending`, `Disposal Rate %`, `Avg Satisfaction Score`).
10. **Cross-Module Mock Integration Bridges:**
    - **e-Office (Module 01):** One-click `Open Linked Nothi` / `Push Notice to Dak Dispatch` (`eOfficeRefNo`).
    - **Citizen Portal (Module 02):** Shared `CitizenPortalShell`, unified Citizen Tracker, and "Lodge Complaint on This Application" deep link (`/portal/grievance/lodge?refServiceId=...`).
    - **Land (Module 04) & Licensing (Module 05):** Pre-populated `Related Module Reference` picker (e.g., Land Plot ID, Mutation Case No, License No, Inspection ID) so officers immediately see which operational record triggered the grievance.
    - **National Helplines (`333` & ACC `106`):** Dedicated intake fields for 333 Call Ticket Reference and ACC 106 Referral Reference.

---

## 2. Frontend-Only Architecture & Folder Structure

Strictly adheres to `FOLDER-STRUCTURE.md`. All Module 09 code lives inside `src/modules/grievance-support/` and consumes shared UI primitives from `src/components/shared/`. Zero backend calls, zero database drivers; all CRUD, state transitions, SLA calculations, and audit logging run through `services/` backed by a Zustand `persist` store (`localStorage` key: `pakiza_gov360_grievance_v1`).

```text
src/
├── components/
│   ├── ui/                                  # shadcn/ui primitives (New York, Slate)
│   ├── layout/
│   │   ├── ErpShell.tsx                     # 224px white Sidebar + 49px Top Bar (Officers ONLY)
│   │   └── CitizenPortalShell.tsx           # Public Top-Nav Shell (Citizens ONLY — zero ERP links)
│   └── shared/                              # Global Reusable Component Library (Zero duplication)
│       ├── data-display/
│       │   ├── DataTable.tsx                # Sortable, zebra-striped, 2 icon actions + MoreVertical
│       │   ├── KpiCard.tsx                  # Stat card with trend badge & optional sparkline
│       │   ├── DetailHeader360.tsx          # Breadcrumb + ID + Status + Sensitivity + SLA + Actions
│       │   ├── EntityTimeline.tsx           # Chronological event/hearing/noting timeline
│       │   └── AuditTrailTable.tsx          # Immutable who/what/when/field-diff table
│       ├── forms/
│       │   ├── FilterBar.tsx                # h-8.5 rounded-lg inline filters + SearchInput + Reset
│       │   ├── AdvancedFilterDrawer.tsx     # h-9.5 rounded-xl collapsible/drawer multi-filters
│       │   ├── FormSectionCard.tsx          # Structured card wrapper for h-10 rounded-xl fields
│       │   ├── FileUploaderZone.tsx         # Drag-drop mock uploader (PDF/JPG/MP3/MP4 metadata)
│       │   └── MaskedPiiField.tsx           # Reveal-on-click PII field with audit callback
│       ├── feedback/
│       │   ├── StatusPill.tsx               # Reusable across all modules
│       │   ├── SlaCountdownBadge.tsx        # On-Track / Due Soon / Overdue / Paused timer pill
│       │   ├── ApprovalChainStrip.tsx       # Visual multi-step officer approval progress bar
│       │   ├── SensitivityBadge.tsx         # NEW SHARED: Normal / Sensitive / Whistleblower / SEA-SH
│       │   └── ConfirmActionModal.tsx       # Reason-required modal for Reject/Escalate/Close/Mask
│       └── charts/
│           └── GovChartCard.tsx             # Standardized Recharts wrapper (Bar, Line, Donut, Area)
│
└── modules/
    └── grievance-support/
        ├── module.config.ts                 # 13 Main Menus, 66 Officer entries, 10-Role RBAC map
        ├── routes.tsx                       # TanStack Router definitions (/grievance/* & /portal/grievance/*)
        ├── types/
        │   ├── grievance.types.ts           # Complaint, Investigation, Hearing, Resolution, Appeal
        │   ├── support.types.ts             # HelpdeskTicket, CallbackRequest, KnowledgeArticle, Feedback
        │   ├── sensitive.types.ts           # WhistleblowerRecord, RtiRequest, AccReferral, SeaShCase
        │   └── config.types.ts              # GrievanceType, SlaPolicy, FocalPoint, Template, ApprovalChain
        ├── store/
        │   ├── useGrievanceStore.ts         # Zustand persist store (pakiza_gov360_grievance_v1)
        │   └── seedData.ts                  # Rich realistic BD Govt demo data (EN + BN bilingual)
        ├── services/
        │   ├── complaintService.ts          # Intake, Triage, COI Guard, Duplicate Merge, Status FSM
        │   ├── investigationService.ts      # Site Visits, Evidence, Hearings, Investigation Reports
        │   ├── resolutionService.ts         # Approval Chain, Remedy Verification, Closure, Reopen
        │   ├── appealService.ts             # Appeals, Auto-Escalations, Interim Replies, SLA Recalc
        │   ├── supportService.ts            # Helpdesk Tickets, 333 Callbacks, FAQ/KB, CSAT Feedback
        │   ├── sensitiveService.ts          # Whistleblower Masking, RTI Multi-Clock, ACC/Legal Referrals
        │   └── reportService.ts             # GRS Monthly Export (CSV/Print), Analytics Aggregations
        ├── hooks/
        │   ├── useGrievanceRole.ts          # Active Demo Officer Role switcher (10 roles)
        │   ├── useSlaEngine.ts              # Live working-day/hour SLA & RTI clock calculator
        │   └── useGrievanceQueries.ts       # TanStack Query wrappers over mock services
        ├── components/                      # Strictly Grievance-domain widgets (composing shared/)
        │   ├── ComplaintProfileTabs.tsx     # 7-tab Complaint 360 body
        │   ├── CoiWarningBanner.tsx         # Conflict-of-Interest detection alert
        │   ├── DuplicateMergeModal.tsx      # Side-by-side duplicate comparison & link/merge
        │   ├── RtiClockBanner.tsx           # 20d / 30d / 24h / 10d statutory countdown strip
        │   └── AnonymousReceiptCard.tsx     # Printable Tracking Code + 6-digit PIN card
        └── pages/
            ├── dashboard/                   # Executive Grievance Dashboard
            ├── my-desk/                     # 5 personal workbench pages
            ├── register/                    # 6 complaint register & Profile 360 pages
            ├── intake/                      # 5 multi-channel intake pages
            ├── triage/                      # 5 triage, assignment, transfer & duplicate pages
            ├── investigation/               # 6 investigation, evidence & hearing pages
            ├── correspondence/              # 5 notices, queries & e-Office sync pages
            ├── resolution/                  # 5 draft decisions, approvals & remedy tracking pages
            ├── appeal/                      # 5 appeals, escalations & overdue watch pages
            ├── support/                     # 5 helpdesk, callbacks, KB & CSAT pages
            ├── sensitive/                   # 5 whistleblower, SEA/SH, ACC, RTI & legal pages
            ├── reports/                     # 6 statutory & analytical report pages
            ├── settings/                    # 7 configuration & master setup pages
            └── portal/                      # 8 Citizen Portal pages (/portal/grievance/*)
```

---

## 3. Global Reusable Component System & UI Contract

Every page in Module 09 MUST strictly enforce `ui-instruction.md` and reuse `src/components/shared/`. **Zero ad-hoc HTML tables, custom buttons, or inconsistent search inputs are permitted.**

### 3.1 Core Visual Tokens (Locked to `ui-instruction.md`)

- **Base Font Size:** `html { font-size: 14px; }`
- **Typography:** `Inter` (Latin) + `Hind Siliguri` / `Noto Sans Bengali` (Bangla fallback).
- **Primary Palette (OKLCH):** Primary Deep Blue `oklch(0.48 0.19 255)`, Soft Action Icon Fill `bg-blue-50 text-blue-700 hover:bg-blue-100`, Canvas Background `bg-slate-50/70`, Card Surface `bg-white border border-slate-200/80 rounded-xl shadow-xs`.
- **Navigation Rule:** Max **2-level Sidebar Sub Menus** inside `224px` white Officer Sidebar (`w-64`). **No top-level page tabs** on list pages; **Tabs are used ONLY inside opened Detail/Profile 360 views** (e.g., Complaint Profile 360).
- **List Page Anatomy (Uniform Across All 50+ List Pages):**
  1. **Outside Card:** `PageBreadcrumb` (left) + `Stat/Quick-Action Pills` + **Uppercase Solid Primary CTA Button** (right, e.g., `+ LOG COMPLAINT`).
  2. **Inside White Card:** `FilterBar` (`h-8.5 rounded-lg` inputs + `SearchInput` + `Advanced Filter` toggle + `Export CSV` / `Print`).
  3. **Table Body:** `DataTable` with sort arrows, alternating subtle zebra rows, sticky header, `StatusPill`, `SlaCountdownBadge`, `SensitivityBadge`, and **exactly 2 light-blue icon action buttons** (`Eye` View, `Pencil`/`Play` Process) + optional `MoreVertical` overflow menu for secondary actions (`Transfer`, `Escalate`, `Print Receipt`, `Link Duplicate`).
  4. **Pagination Footer:** Showing X–Y of Z records, page size selector (`10 / 25 / 50`), prev/next controls.

### 3.2 New Shared Component Promoted for All Modules: `SensitivityBadge`

Location: `src/components/shared/feedback/SensitivityBadge.tsx`

| Tier (`SensitivityLevel`) | Badge Color & Icon | Behavior / Access Rule |
| :--- | :--- | :--- |
| `NORMAL` | Slate subtle pill (`Shield`) | Visible to all authorized unit roles |
| `SENSITIVE` | Amber pill (`ShieldAlert`) | Restricted to GRO, Assigned Investigator, Legal, Approver |
| `WHISTLEBLOWER_2011` | Violet pill (`EyeOff` — "Protected Act 2011") | Auto-masks complainant PII in lists & exports; reveal triggers Audit Log |
| `SEA_SH_CONFIDENTIAL` | Rose pill (`Lock` — "Confidential SEA/SH") | Hidden from general queues (`DESK`/`FIELD`); routed exclusively to Designated Focal Point |

---

## 4. Complete Navigation Architecture & Role Visibility Matrix

### 4.1 Officer ERP Sidebar (13 Main Menus — 66 Entries)

All 10 ERP Officer Roles (`GRO`, `CO`, `INV`, `LEGAL`, `APP_AUTH`, `APPROVER`, `FIELD`, `DESK`, `ADMIN`, `AUD`) are switchable via the Top Bar **Demo Role Switcher** for prototype walkthroughs.

| # | Main Menu | Sub Menu Entry (Route `/grievance/...`) | Visible Roles |
| :-: | :--- | :--- | :--- |
| 1 | **Dashboard** | Executive Grievance Dashboard (`/grievance/dashboard`) | All 10 Roles (scoped) |
| 2 | **My Desk** | My Assigned Cases (`/grievance/my-desk/assigned`) | GRO, CO, INV, FIELD |
| 3 | | Pending My Approval (`/grievance/my-desk/approvals`) | GRO, APPROVER, APP_AUTH |
| 4 | | Overdue & Due Soon (`/grievance/my-desk/overdue`) | GRO, CO, INV, APP_AUTH, FIELD |
| 5 | | Pending Citizen Replies (`/grievance/my-desk/citizen-replies`) | GRO, CO, DESK |
| 6 | | My Action History (`/grievance/my-desk/history`) | All 10 Roles |
| 7 | **Complaint Register** | All Complaints (`/grievance/register/all`) | GRO, CO, ADMIN, AUD, LEGAL |
| 8 | | Active / In-Progress (`/grievance/register/active`) | GRO, CO, INV, FIELD, AUD |
| 9 | | Anonymous Complaints (`/grievance/register/anonymous`) | GRO, LEGAL, ADMIN, AUD |
| 10 | | Resolved & Closed (`/grievance/register/closed`) | GRO, CO, ADMIN, AUD |
| 11 | | Rejected / Non-Maintainable (`/grievance/register/rejected`) | GRO, APP_AUTH, ADMIN, AUD |
| 12 | | Reopened Cases (`/grievance/register/reopened`) | GRO, CO, APP_AUTH, AUD |
| 13 | **Intake & Channels** | New Complaint Entry (Counter/Phone/333) (`/grievance/intake/new`) | GRO, DESK, FIELD, ADMIN |
| 14 | | Portal Submissions Queue (`/grievance/intake/portal-queue`) | GRO, DESK, CO |
| 15 | | Helpline 333 / Call Centre Log (`/grievance/intake/helpline-333`) | GRO, DESK |
| 16 | | Dak / Physical Letter & e-Office Intake (`/grievance/intake/dak-intake`) | GRO, DESK, CO |
| 17 | | Draft / Incomplete Entries (`/grievance/intake/drafts`) | GRO, DESK, FIELD |
| 18 | **Assignment & Triage** | Unassigned Triage Queue (`/grievance/triage/unassigned`) | GRO, ADMIN |
| 19 | | Assign / Reassign Officer (`/grievance/triage/assign`) | GRO, ADMIN |
| 20 | | Inter-Office / Ministry Transfers (`/grievance/triage/transfers`) | GRO, CO, FIELD |
| 21 | | Opinion Requests (Other Units) (`/grievance/triage/opinions`) | GRO, CO, LEGAL, FIELD |
| 22 | | Duplicate Detection & Merge (`/grievance/triage/duplicates`) | GRO, CO |
| 23 | **Investigation & Hearing** | Investigation Queue (`/grievance/investigation/queue`) | GRO, INV, CO, FIELD |
| 24 | | Site Visits & Field Reports (`/grievance/investigation/site-visits`) | INV, FIELD, GRO |
| 25 | | Evidence & Document Vault (`/grievance/investigation/evidence`) | GRO, INV, CO, LEGAL, AUD |
| 26 | | Hearing Schedule & Calendar (`/grievance/investigation/hearings`) | GRO, INV, CO, APP_AUTH |
| 27 | | Hearing Minutes & Attendance (`/grievance/investigation/minutes`) | GRO, INV, CO, APP_AUTH |
| 28 | | Submitted Investigation Reports (`/grievance/investigation/reports`) | GRO, INV, APPROVER, AUD |
| 29 | **Correspondence & Notice** | Query to Citizen (`/grievance/correspondence/queries`) | GRO, CO, INV, DESK |
| 30 | | Formal Notices & Summons (`/grievance/correspondence/notices`) | GRO, CO, INV, LEGAL |
| 31 | | Interim Replies (SLA Delay) (`/grievance/correspondence/interim-replies`) | GRO, CO |
| 32 | | Inter-Department Letters (`/grievance/correspondence/letters`) | GRO, CO, LEGAL |
| 33 | | e-Office Dak & Nothi Sync Log (`/grievance/correspondence/eoffice-sync`) | GRO, CO, ADMIN, AUD |
| 34 | **Resolution & Approval** | Draft Resolutions (`/grievance/resolution/drafts`) | GRO, CO |
| 35 | | Approval Chain Queue (`/grievance/resolution/approvals`) | GRO, APPROVER |
| 36 | | Returned for Revision (`/grievance/resolution/returned`) | GRO, CO |
| 37 | | Remedy Execution & Verification (`/grievance/resolution/remedy`) | GRO, CO, FIELD |
| 38 | | Final Disposal & Closure Log (`/grievance/resolution/disposal-log`) | GRO, APPROVER, ADMIN, AUD |
| 39 | **Appeal & Escalation** | Appeal Intake & Queue (`/grievance/appeal/queue`) | GRO, APP_AUTH |
| 40 | | Appellate Hearings & Decisions (`/grievance/appeal/decisions`) | APP_AUTH, GRO |
| 41 | | SLA Breach Auto-Escalations (`/grievance/appeal/escalations`) | GRO, APP_AUTH, APPROVER |
| 42 | | Ministry / Cabinet Division Escalations (`/grievance/appeal/cabinet`) | GRO, APP_AUTH, ADMIN |
| 43 | | Appeal History & Outcomes (`/grievance/appeal/history`) | GRO, APP_AUTH, AUD |
| 44 | **Support & Knowledge** | Citizen Helpdesk Tickets (`/grievance/support/tickets`) | DESK, CO, GRO |
| 45 | | Callback Requests (`/grievance/support/callbacks`) | DESK, FIELD |
| 46 | | Public FAQ & Knowledge Base (`/grievance/support/knowledge-base`) | DESK, GRO, ADMIN |
| 47 | | Service Guides & Helplines (`/grievance/support/guides`) | DESK, GRO, ADMIN |
| 48 | | Satisfaction (CSAT) Feedback (`/grievance/support/feedback`) | GRO, DESK, ADMIN, AUD |
| 49 | **Sensitive & Legal** | Whistleblower Vault (Act 2011) (`/grievance/sensitive/whistleblower`) | GRO, LEGAL |
| 50 | | SEA/SH Confidential Track (`/grievance/sensitive/sea-sh`) | GRO (Designated), LEGAL |
| 51 | | RTI Act 2009 Requests (`/grievance/sensitive/rti`) | GRO (Designated RTI), LEGAL |
| 52 | | ACC (106) & Disciplinary Referrals (`/grievance/sensitive/referrals`) | GRO, LEGAL, APPROVER |
| 53 | | Legal & Court-Linked Cases (`/grievance/sensitive/legal-cases`) | LEGAL, GRO, AUD |
| 54 | **Reports** | GRS Monthly Progress (Cabinet Format) (`/grievance/reports/grs-monthly`) | GRO, ADMIN, AUD, APP_AUTH |
| 55 | | SLA Compliance & Aging Analysis (`/grievance/reports/sla-aging`) | GRO, ADMIN, AUD, APPROVER |
| 56 | | Category & Office Root-Cause Report (`/grievance/reports/root-cause`) | GRO, ADMIN, AUD |
| 57 | | Officer Workload & Performance (`/grievance/reports/workload`) | GRO, ADMIN, AUD |
| 58 | | Appeal, Reopen & CSAT Report (`/grievance/reports/appeal-csat`) | GRO, APP_AUTH, ADMIN, AUD |
| 59 | | Full Audit Trail & Access Log (`/grievance/reports/audit-trail`) | ADMIN, AUD, LEGAL |
| 60 | **Settings & Admin** | Grievance Types & Categories (`/grievance/settings/types`) | ADMIN, GRO |
| 61 | | SLA, RTI Clocks & Escalation Rules (`/grievance/settings/sla-rules`) | ADMIN, GRO |
| 62 | | Focal Points (GRO & Appellate) (`/grievance/settings/focal-points`) | ADMIN, GRO |
| 63 | | Approval Chain Configuration (`/grievance/settings/approval-chains`) | ADMIN |
| 64 | | Notice, Letter & SMS Templates (`/grievance/settings/templates`) | ADMIN, GRO |
| 65 | | Non-Maintainable Grounds & Tags (`/grievance/settings/grounds`) | ADMIN, GRO |
| 66 | | Holiday Calendar & Working Days (`/grievance/settings/holidays`) | ADMIN |

### 4.2 Citizen Portal Routes (`/portal/grievance/...` inside `CitizenPortalShell`)

Citizens **never** access `/grievance/*`. All 8 routes below render inside the public `CitizenPortalShell` (Top-Nav layout, bilingual EN/BN toggle, zero ERP menus):

| # | Portal Route | Purpose & Key Capabilities |
| :-: | :--- | :--- |
| 1 | `/portal/grievance/lodge` | Guided 4-step Complaint Submission (Category → Details & Office → Evidence Upload → Review & Receipt); supports `?refServiceId=` from Module 02 |
| 2 | `/portal/grievance/anonymous` | Zero-PII Anonymous & Whistleblower Complaint form; generates printable **Tracking Code + 6-Digit PIN** receipt |
| 3 | `/portal/grievance/track` | Public Status Tracker via `Tracking No + Mobile OTP (mock)` OR `Tracking No + 6-Digit PIN` (for anonymous cases); shows sanitized milestone timeline |
| 4 | `/portal/grievance/my-complaints` | Logged-in demo citizen's complaint list with status pills, SLA indicators, and quick action links |
| 5 | `/portal/grievance/reply/:trackingNo` | View officer queries/notices and upload requested clarification or supplementary evidence |
| 6 | `/portal/grievance/appeal/:trackingNo` | Submit formal appeal within statutory window (30 days) against a resolved or rejected complaint |
| 7 | `/portal/grievance/help` | Searchable FAQ & Knowledge Base, RTI Act 2009 guide, Helpline 333 / ACC 106 info, and Callback Request form |
| 8 | `/portal/grievance/feedback/:trackingNo` | 1–5 Star CSAT rating, remedy-received confirmation toggle, and optional comment after resolution |

---

## 5. Page-by-Page Functional & UI Specification

### 5.1 Executive Grievance Dashboard (`/grievance/dashboard`)
- **Top Action Strip:** Demo Role Badge + Date Range Filter (`This Month`, `Last Quarter`, `FY 2026–27`) + Office Scope Filter + `+ LOG COMPLAINT` primary CTA.
- **6 Standardized `KpiCard`s:**
  1. **Total Active Complaints** (with % delta vs last month)
  2. **SLA Breached / Overdue** (rose accent; click navigates to `/grievance/my-desk/overdue`)
  3. **Due Within 5 Working Days** (amber accent)
  4. **Pending My Action / Approval** (deep blue accent)
  5. **Disposal Rate (Within SLA %)** (emerald accent)
  6. **Citizen Satisfaction (CSAT Avg)** (e.g., `4.3 / 5.0` from verified feedback)
- **4 Recharts Cards (`GovChartCard`):**
  1. **Monthly Intake vs. Disposal Trend** (Dual Line/Area Chart — 12 months)
  2. **Complaints by Category & Ministry Unit** (Horizontal Stacked Bar: Active vs. Overdue)
  3. **Intake Channel Mix** (Donut Chart: Web Portal, Helpline 333, Counter, Dak/Letter, Anonymous, RTI)
  4. **SLA Aging Buckets** (Bar Chart: `0–10d`, `11–20d`, `21–30d`, `31–45d`, `45d+ Overdue`)
- **Bottom Split:** `Urgent Escalations & RTI 24h Alerts` compact table (left) + `Recent Activity & Audit Feed` (right).

### 5.2 Complaint Profile 360 (`/grievance/register/:id`)
Opened from any list row via the light-blue `Eye` icon button. Uses `DetailHeader360`:
- **Sticky Summary Header:** Tracking No (`GRS-2026-00412`), Subject, `StatusPill`, `SensitivityBadge`, `SlaCountdownBadge` (plus `RtiClockBanner` if RTI case), Linked Module Chip (`e-Office Nothi`, `Land Plot`, `License No`, or `Portal App`), and context-aware Action Buttons (`Assign`, `Send Query`, `Schedule Hearing`, `Draft Resolution`, `Send Interim Reply`, `Escalate`, `Print Dossier`).
- **7 Internal Tabs (Allowed per `ui-instruction.md` inside Detail 360):**
  1. **Overview:** Complainant card (with `MaskedPiiField` if Whistleblower/Anonymous), Incident details, Accused Office/Officer (triggers `CoiWarningBanner` if conflict exists), Linked Duplicate Cases, and `ApprovalChainStrip`.
  2. **Timeline:** Full `EntityTimeline` showing intake, triage, transfers, citizen queries, interim replies, hearings, approvals, and closure.
  3. **Investigation:** Assigned Investigator, Site Visit logs, Inspection Checklist, Witness Statements, Hearing Schedule & Minutes, and Submitted Investigation Report.
  4. **Correspondence:** Two-way Citizen Queries & Replies, Formal Notices/Summons, Inter-Department Letters, and e-Office Dak/Nothi sync references.
  5. **Documents:** Categorized `Evidence & Document Vault` (Citizen Uploads, Investigation Proofs, Hearing Minutes, Official Orders) with **RTI Note-Sheet Exclusion tag** (`Disclosable` vs `Internal Only — Excluded under RTI Sec 2`).
  6. **Resolution & Appeal:** Draft/Approved Decision, Remedy Checklist & Verification Proof, Citizen Satisfaction Feedback, and any Linked Appeal record with Appellate Decision.
  7. **History:** Immutable `AuditTrailTable` recording every status change, reassignment, PII unmask event, and document upload.

### 5.3 Triage, Duplicate Detection & COI Guard (`/grievance/triage/*`)
- **Unassigned Triage Queue:** Shows intake channel, urgency score, auto-suggested Grievance Type, and SLA deadline. Clicking `Process` opens the Triage Drawer (`Form 7`) with real-time **COI Guard** checking the selected Case Officer/Investigator against `accusedOfficerId` and `accusedUnitId`.
- **Duplicate Detection & Merge (`/grievance/triage/duplicates`):** Auto-flags candidate duplicates matching same phone/NID + category + office within 30 days. Opens `DuplicateMergeModal` allowing side-by-side comparison to either `Link as Master–Child` (auto-notifies child complainant when master resolves) or `Dismiss Match`.

### 5.4 Investigation, Hearings & Evidence (`/grievance/investigation/*`)
- **Hearing Calendar & Minutes:** List + calendar strip of scheduled hearings with notice status (`Notice Sent`, `Citizen Confirmed`, `Adjourned`, `Completed`). Clicking `Record Minutes` opens `Form 11` to log attendees, statements, next date, or close hearing.
- **Investigation Report Submission:** Structured findings (`Substantiated`, `Partially Substantiated`, `Unsubstantiated`, `Outside Jurisdiction`), root cause tag, recommended remedy, and optional disciplinary/ACC referral trigger.

### 5.5 Resolution, Approval Chain & Remedy Verification (`/grievance/resolution/*`)
- **Multi-Step Approval Queue:** Displays `ApprovalChainStrip` (`Case Officer → GRO → Deputy Secretary → Joint Secretary / Secretary`). Approvers can `Approve`, `Return for Revision` (mandatory comment), or `Escalate`.
- **Remedy Verification Gate (`/grievance/resolution/remedy`):** Lists all approved cases with `remedyRequired: true` (e.g., refund issued, mutation corrected, certificate re-issued, officer cautioned). Case cannot transition to `Closed` until verification proof and date are logged.

### 5.6 Sensitive Vault, Whistleblower (Act 2011), SEA/SH & RTI (`/grievance/sensitive/*`)
- **Whistleblower Vault & SEA/SH Track:** Strictly gated by role (`GRO`, `LEGAL`). Default state masks all complainant identifiers; clicking `Reveal Identity` opens `ConfirmActionModal` requiring a justification reason and writes a high-priority audit entry.
- **RTI Act 2009 Tracker (`/grievance/sensitive/rti`):** Displays exact statutory countdown (`20 Working Days`, `30 Working Days Multi-Unit`, `24 Hours Life/Liberty`, `10 Working Days Refusal Notice`), Section 27 penalty exposure warning if overdue, and mandatory **Note-Sheet Exclusion Check** before dispatching reply.

### 5.7 Support, Helpdesk, Callbacks & Knowledge Base (`/grievance/support/*`)
- **Helpdesk Tickets & 333 Callbacks:** Fast triage for non-complaint citizen inquiries (`How to apply`, `Status inquiry`, `Document requirement`). One-click **`Convert to Formal Grievance`** button preserves all caller notes and attachments into `Form 5`.
- **Public FAQ & Knowledge Base:** Bilingual (`EN`/`BN`) CRUD editor; published articles immediately appear on `/portal/grievance/help`.

---

## 6. Complete Form & Field Specification (All 22 Forms)

All forms use **React Hook Form + Zod**, wrapped in `FormSectionCard`, with standardized **`h-10 rounded-xl bg-muted/20 text-xs font-bold`** inputs, inline validation messages, and Sonner toast feedback.

| # | Form Name & Route / Modal | Exact Fields, Types & Zod Validation Rules |
| :-: | :--- | :--- |
| **1** | **Grievance Type Setup** (`/grievance/settings/types`) | `code` (string, unique, uppercase), `nameEn` (req), `nameBn` (req), `parentCategory` (select: Service Delay / Misconduct / Corruption / Billing / Land / Licensing / RTI / SEA-SH), `defaultSlaDays` (number, 1–90), `defaultSensitivity` (enum), `requiresInvestigation` (boolean), `linkedModule` (enum: None/eOffice/CitizenPortal/Land/Licensing), `isActive` (boolean). |
| **2** | **Complaint Submission (Portal)** (`/portal/grievance/lodge`) | `categoryId` (req select), `targetOfficeId` (req select), `relatedModuleRef` (optional string, e.g., App/Plot/License No), `subject` (req, 10–160 chars), `description` (req textarea, 30–3000 chars), `incidentDate` (date, `<= today`), `accusedOfficerName` (optional), `accusedDesignation` (optional), `desiredRemedy` (req textarea), `urgencyLevel` (enum: Normal/Urgent/Life-Liberty), `attachments` (max 5 files, PDF/JPG/PNG/MP3, 10MB mock limit), `declarationChecked` (must be `true`). |
| **3** | **Complainant Info (Embedded in Form 2 / 5)** | `fullName` (req, min 2), `mobile` (req BD regex `/^01[3-9]\d{8}$/`), `email` (optional email), `nidOrBirthReg` (optional, 10/13/17 digits), `gender` (select), `division` / `district` / `upazila` (cascading selects), `address` (req), `preferredChannel` (enum: SMS / Email / Portal / Phone), `requestWhistleblowerProtection` (boolean — Act 2011). |
| **4** | **Anonymous Complaint (Portal)** (`/portal/grievance/anonymous`) | `categoryId` (req), `targetOfficeId` (req), `subject` (req), `description` (req, min 30 chars), `incidentDate` (optional date), `accusedOfficerName` (optional), `isSeaShConfidential` (boolean), `attachments` (optional, EXIF-strip notice shown), `acknowledgePinNotice` (must be `true` — triggers auto-generated Tracking No + 6-digit PIN). |
| **5** | **Counter / Phone / 333 / Dak Intake** (`/grievance/intake/new`) | `intakeChannel` (req enum: Counter / Phone / Helpline 333 / Dak Letter / Email / Media / Own Motion), `externalRefNo` (optional, e.g., 333 Ticket ID or Dak Diary No), `receivedDate` (req date), `isAnonymous` (boolean — toggles Form 3 fields), `complainantInfo` (Form 3 if not anonymous), `complaintDetails` (Form 2 fields), `intakeOfficerRemarks` (optional). |
| **6** | **Document / Evidence Upload** (Modal on Profile 360) | `documentTitle` (req), `documentType` (enum: Citizen Evidence / Site Photo / Audio-Video / Official Order / Hearing Minutes / Internal Note-Sheet / Remedy Proof), `file` (req mock file), `isDisclosableUnderRti` (boolean — auto-false & locked if `Internal Note-Sheet`), `confidentiality` (enum), `remarks` (optional). |
| **7** | **Triage & Assignment** (Drawer on Triage Queue) | `verifiedCategoryId` (req), `sensitivityLevel` (req enum), `slaPolicyId` (req, auto-filled from category), `assignedOfficerId` (req — **COI Guard validated**), `assignedInvestigatorId` (optional — **COI Guard validated**), `triageDecision` (enum: Accept & Assign / Request Citizen Clarification / Transfer Out / Mark Non-Maintainable), `nonMaintainableGround` (req if Rejected), `triageNote` (req, min 15 chars). |
| **8** | **Transfer / Opinion Request** (Modal) | `actionType` (enum: Full Transfer / Seek Opinion Only), `targetOfficeId` (req), `targetFocalPointId` (req), `reason` (req, min 20 chars), `responseDeadline` (req date, `> today`), `pausePrimarySla` (boolean), `syncToEOfficeDak` (boolean). |
| **9** | **Query to Citizen** (`/grievance/correspondence/queries`) | `complaintId` (req), `queryTemplateId` (optional), `subject` (req), `messageBody` (req, min 20 chars), `requestedDocuments` (tag list), `citizenReplyDeadline` (req date, default +7 working days), `pauseSlaUntilReply` (boolean), `deliveryChannels` (multi-select: Portal, SMS, Email). |
| **10** | **Investigation Report** (`/grievance/investigation/reports`) | `complaintId` (req), `investigationPeriod` (start/end date), `siteVisitConducted` (boolean), `siteVisitDate` (req if visited), `partiesInterviewed` (dynamic array: name, role, summary), `evidenceReviewed` (multi-select from vault), `findingVerdict` (req enum: Substantiated / Partially Substantiated / Unsubstantiated / Inconclusive), `rootCauseTag` (req select), `detailedFindings` (req, min 50 chars), `recommendedRemedy` (req), `recommendReferral` (enum: None / Disciplinary / ACC 106 / Legal). |
| **11** | **Hearing Schedule & Minutes** (`/grievance/investigation/hearings`) | `complaintId` (req), `hearingDate` (req), `hearingTime` (req), `mode` (enum: In-Person / Video Call / Hybrid), `venueOrLink` (req), `presidingOfficerId` (req), `summonedParties` (multi-select/array), `attendanceStatus` (on completion), `minutesSummary` (req on completion, min 30 chars), `hearingOutcome` (enum: Concluded / Adjourned / Ex-Parte), `nextHearingDate` (req if Adjourned). |
| **12** | **Approval / Return Action** (Drawer on Approval Queue) | `complaintId` (req), `stepOrder` (readonly), `decision` (req enum: Approve & Forward / Final Approve / Return for Revision / Escalate), `remarks` (req, min 10 chars), `digitalSignPin` (optional 4-digit mock PIN for final sign-off), `notifyCitizenImmediately` (boolean). |
| **13** | **Resolution & Remedy** (`/grievance/resolution/drafts`) | `complaintId` (req), `disposalType` (req enum: Resolved with Remedy / Resolved with Explanation / Partially Resolved / Non-Maintainable), `decisionSummaryEn` (req), `decisionSummaryBn` (optional), `remedyRequired` (boolean), `remedyActionItems` (array of tasks with responsible officer & due date), `remedyVerificationProof` (file ref, req before `Closed`), `citizenNotifiedAt` (auto timestamp). |
| **14** | **Appeal Submission** (`/portal/grievance/appeal/:trackingNo` & Officer Entry) | `parentComplaintId` (req), `appealGround` (req enum: Dissatisfied with Decision / Remedy Not Implemented / Unfair Rejection / Procedural Lapse / RTI Refusal Appeal), `appealStatement` (req, min 30 chars), `supportingEvidence` (optional files), `filedWithinWindow` (auto-calculated: `<= 30 days` from disposal; if late, `condonationReason` required). |
| **15** | **Notice / Interim Reply Issue** (`/grievance/correspondence/notices`) | `complaintId` (req), `noticeType` (enum: Hearing Summons / Show-Cause / Interim Delay Reply / Refusal Notice RTI / Final Disposal Order), `recipientType` (enum: Citizen / Accused Officer / Sub-Office), `templateId` (optional), `memoNo` (auto-generated e.g. `MEMO-GRS-2026-XXX`), `body` (req), `revisedTargetDate` (req if Interim Reply), `pushToEOfficeDispatch` (boolean). |
| **16** | **External Referral (ACC / Disciplinary / RTI / Court)** (`/grievance/sensitive/referrals`) | `complaintId` (req), `referralTarget` (req enum: ACC Hotline 106 / Departmental Disciplinary Proceeding / Information Commission / Court-Legal Wing / Police-Law Enforcement), `referenceNo` (optional), `justification` (req, min 30 chars), `maskComplainantIdentity` (boolean — forced `true` if Whistleblower Act 2011), `attachedDossierIds` (multi-select), `referralDate` (req). |
| **17** | **Helpdesk Ticket & Callback** (`/grievance/support/tickets`) | `callerName` (req), `callerMobile` (req BD regex), `channel` (enum: Phone / 333 / Counter / Portal), `topic` (select), `inquirySummary` (req), `resolutionAnswer` (optional), `callbackRequested` (boolean), `preferredCallbackSlot` (req if callback), `status` (enum: Open / Resolved / Converted to Complaint). |
| **18** | **Satisfaction Feedback (CSAT)** (`/portal/grievance/feedback/:trackingNo`) | `complaintId` (req), `overallRating` (req 1–5 stars), `timelinessRating` (1–5), `officerCourtesyRating` (1–5), `remedyActuallyReceived` (req enum: Yes Fully / Partially / Not Yet), `comments` (optional textarea, max 500 chars). |
| **19** | **SLA & Escalation Setup** (`/grievance/settings/sla-rules`) | `policyName` (req), `trackType` (enum: Standard GRS / RTI 20d / RTI 30d Multi-Unit / RTI 24h Life-Liberty / RTI 10d Refusal / Appeal 15d-20d / SEA-SH Fast-Track), `durationValue` (req number), `durationUnit` (enum: Working Days / Calendar Days / Hours), `warningThresholdPct` (default 75%), `autoEscalateToRole` (select), `autoTriggerInterimReply` (boolean). |
| **20** | **Focal Point Setup (GRO / Appellate / RTI)** (`/grievance/settings/focal-points`) | `officeUnitId` (req), `roleType` (enum: GRO / Appellate Authority / Designated RTI Officer / SEA-SH Focal Point), `officerName` (req), `designation` (req), `officialEmail` (req email), `officialPhone` (req), `effectiveFrom` (req date), `backupOfficerName` (optional), `isActive` (boolean). |
| **21** | **Template Setup (Notice / Letter / SMS)** (`/grievance/settings/templates`) | `templateCode` (req), `title` (req), `channel` (enum: Formal Notice / Email / SMS / Portal Notification), `language` (enum: English / Bangla / Bilingual), `subjectLine` (req for Notice/Email), `bodyWithTokens` (req — supports `{{trackingNo}}`, `{{citizenName}}`, `{{slaDate}}`, `{{officeName}}`), `isActive` (boolean). |
| **22** | **Approval Chain Setup** (`/grievance/settings/approval-chains`) | `chainName` (req), `appliesToCategories` (multi-select), `appliesToSensitivity` (multi-select), `steps` (ordered array: `stepOrder`, `roleCode`, `designationLabel`, `slaDays`, `canFinalApprove`, `canReturn`), `isActive` (boolean). |

---

## 7. Core TypeScript Domain Models & Stateful Mock Service Invariants

### 7.1 Primary TypeScript Interfaces (`src/modules/grievance-support/types/grievance.types.ts`)

```typescript
export type GrievanceStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'TRIAGED'
  | 'ASSIGNED'
  | 'UNDER_INVESTIGATION'
  | 'HEARING_SCHEDULED'
  | 'QUERY_PENDING_CITIZEN'
  | 'PENDING_APPROVAL'
  | 'RETURNED_FOR_REVISION'
  | 'RESOLVED_REMEDY_PENDING'
  | 'CLOSED'
  | 'REJECTED_NON_MAINTAINABLE'
  | 'APPEALED'
  | 'REOPENED';

export type SensitivityLevel =
  | 'NORMAL'
  | 'SENSITIVE'
  | 'WHISTLEBLOWER_2011'
  | 'SEA_SH_CONFIDENTIAL';

export type IntakeChannel =
  | 'PORTAL'
  | 'PORTAL_ANONYMOUS'
  | 'COUNTER'
  | 'PHONE'
  | 'HELPLINE_333'
  | 'DAK_LETTER'
  | 'RTI_PORTAL'
  | 'OWN_MOTION';

export interface Complaint {
  id: string;
  trackingNo: string;                 // e.g. GRS-2026-00412 or RTI-2026-00088
  anonymousPin?: string;              // 6-digit PIN for anonymous portal tracking
  isAnonymous: boolean;
  isWhistleblowerProtected: boolean;  // Act 2011 PII masking
  sensitivity: SensitivityLevel;
  status: GrievanceStatus;
  channel: IntakeChannel;
  categoryId: string;
  targetOfficeId: string;
  subject: string;
  description: string;
  incidentDate?: string;
  accusedOfficerId?: string;
  accusedOfficerName?: string;
  accusedUnitId?: string;
  linkedModule?: 'EOFFICE' | 'CITIZEN_PORTAL' | 'LAND' | 'LICENSING';
  linkedModuleRefNo?: string;         // e.g. NOTHI-2026-112 / PLOT-DHK-042 / LIC-2026-991
  complainant?: {
    fullName: string;
    mobile: string;
    email?: string;
    nidOrBirthReg?: string;
    district: string;
    address: string;
  };
  assignedGroId?: string;
  assignedOfficerId?: string;
  assignedInvestigatorId?: string;
  slaPolicyId: string;
  slaDueDate: string;
  slaPaused: boolean;
  interimReplySent: boolean;
  remedyRequired: boolean;
  remedyVerified: boolean;
  masterComplaintId?: string;         // Set if merged as duplicate child
  createdAt: string;
  updatedAt: string;
}
```

### 7.2 Mandatory Mock Service Invariants (Enforced Client-Side)

1. **Zero-PII Leak on Whistleblower / Anonymous:** `complaintService.getList(role)` and `reportService.exportCsv(role)` automatically replace complainant fields with `[PROTECTED — ACT 2011]` or `[ANONYMOUS]` when `role` is not `GRO` or `LEGAL`.
2. **Conflict-of-Interest (COI) Block:** `complaintService.assignOfficer()` throws a typed `CoiViolationError` if `officerId === complaint.accusedOfficerId` or `officer.unitId === complaint.accusedUnitId` unless overridden with a `GRO` written exception logged to Audit Trail.
3. **Remedy Verification Closure Gate:** `resolutionService.closeComplaint()` rejects transition to `CLOSED` if `complaint.remedyRequired && !complaint.remedyVerified`.
4. **RTI Note-Sheet Exclusion:** `sensitiveService.attachToRtiReply()` rejects any vault document where `documentType === 'INTERNAL_NOTE_SHEET'`.
5. **Immutable Audit Trail:** Every mutation across all 7 service files appends an `AuditEntry` (`actorRole`, `actorName`, `action`, `fieldDiff`, `timestamp`) to `useGrievanceStore`.
6. **Bilingual Seed Data (`seedData.ts`):** Pre-seed **18 realistic Bangladesh Government complaints** spanning Normal Service Delay, Land Mutation Grievance (`LAND`), License Renewal Delay (`LICENSING`), Anonymous Whistleblower Corruption Case (`WHISTLEBLOWER_2011`), SEA/SH Confidential Case, 2 RTI Act 2009 cases (1 Standard 20-day + 1 Emergency 24-hour Life/Liberty), 2 Overdue Escalations, 2 Appeals, 1 Duplicate Pair, plus 8 Helpdesk/333 Tickets and 10 Bilingual FAQ articles.

---

## 8. Google Antigravity IDE Execution Plan (6 Phases)

Feed this Master Spec into Google Antigravity IDE in 6 sequential phases. Do not proceed to the next phase until the phase verification gate passes with `tsc --noEmit` (zero errors).

| Phase | Build Scope | Verification Gate |
| :-: | :--- | :--- |
| **Phase 1: Foundation & Shared Component** | Add `SensitivityBadge.tsx` & `MaskedPiiField.tsx` to `src/components/shared/`. Create `src/modules/grievance-support/types/*`, `module.config.ts` (66 entries + 10-role RBAC), `useGrievanceStore.ts`, and bilingual `seedData.ts`. | `tsc --noEmit` passes; Sidebar renders all 13 groups with exact `224px` width; Role Switcher dynamically filters menus. |
| **Phase 2: Services, SLA & Statutory Guards** | Implement all 7 mock services (`complaintService`, `investigationService`, `resolutionService`, `appealService`, `supportService`, `sensitiveService`, `reportService`) + `useSlaEngine.ts` (working days, holiday exclusion, RTI multi-clock, COI Guard, Whistleblower mask). | Unit/smoke test in browser console confirms COI block, Remedy closure gate, RTI Note-Sheet exclusion, and `localStorage` persistence across reload. |
| **Phase 3: Dashboard, My Desk, Register & Profile 360** | Build Executive Dashboard (6 KPIs + 4 Recharts), 5 My Desk pages, 6 Register list pages (strict `FilterBar` + `DataTable` + 2 icon buttons), and `ComplaintProfile360` with all 7 internal tabs. | All list pages share identical layout; Profile 360 loads all 7 tabs cleanly; Whistleblower PII masks/reveals with Audit Log entry. |
| **Phase 4: Intake, Triage, Investigation & Correspondence** | Build 5 Intake pages (Forms 5, 6), 5 Triage pages (Form 7, Form 8, `DuplicateMergeModal`), 6 Investigation/Hearing pages (Forms 10, 11), and 5 Correspondence/Notice pages (Forms 9, 15, e-Office sync log). | End-to-end officer flow works: Counter/333 Intake → Triage → Investigation → Hearing Minutes → Query/Interim Reply. |
| **Phase 5: Resolution, Appeal, Support & Sensitive Vault** | Build 5 Resolution/Approval pages (Forms 12, 13 + Remedy Gate), 5 Appeal/Escalation pages (Form 14), 5 Support/KB/CSAT pages (Forms 17, 18), and 5 Sensitive/Whistleblower/SEA-SH/RTI/ACC pages (Form 16). | End-to-end approval chain + Remedy Verification + Appeal decision + Helpdesk-to-Complaint conversion + RTI 24h/20d clock verified. |
| **Phase 6: Reports, Settings & Citizen Portal** | Build 6 Report pages (including Cabinet Division GRS Monthly CSV/Print export), 7 Settings pages (Forms 1, 19, 20, 21, 22), and all 8 `/portal/grievance/*` pages inside `CitizenPortalShell` (Forms 2, 3, 4, 14, 18 + Anonymous PIN Receipt). | Full bilingual (`EN`/`BN`) toggle check; Citizen Portal has zero ERP navigation leaks; Anonymous Tracking Code + PIN flow verified end-to-end. |
