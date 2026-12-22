# Pakiza Gov360 — Integrated Government ERP (Frontend)

**Pakiza Gov360** is a modular government ERP frontend aligned with **Bangladesh Secretariat Instructions 2024**, the **RTI Act 2009**, and official e-Office / e-File operational workflows.

> [!NOTE]
> **Demo / Prototype Notice:** This repository is a **frontend-only prototype** backed by browser `localStorage` mock persistence (`pakiza_gov360_eoffice_v5`). There is no live backend database, API authentication, email/SMS gateway, or CA-issued digital signature integration yet.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React `19.3.1` + TypeScript `5.8.3` |
| Build Tool | Vite `7.1.0` |
| Styling | Tailwind CSS `4.2.1` + `tw-animate-css` |
| UI Primitives | Radix UI (`dialog`, `dropdown-menu`, `popover`, `scroll-area`, `separator`, `slot`, `tooltip`) |
| State & Data | Zustand `5.0.8` + TanStack Query `5.83.0` |
| Charts | Recharts `3.11.3` |
| Icons & Toasts | `lucide-react` `0.575.0` + `sonner` `2.0.7` |

---

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check only
npm run typecheck

# Production build (tsc -b && vite build)
npm run build

# Preview production build
npm run preview

# Run core automated checks
npm test
```

Default login screen includes a quick **Demo Role Switcher** (default role: `SUPER_ADMIN`). Click **Back / Public Citizen Dak Track** to test citizen tracking lookup (requires both Tracking ID and registered mobile number or last 4 digits).

---

## Planned ERP Modules (10 Modules)

| # | Module Directory | Module Name | Status |
| --- | --- | --- | --- |
| 01 | `src/modules/e-office/` | **e-Office & e-File** | **Implemented (Frontend Complete)** |
| 02 | `src/modules/hrmis-payroll/` | HRMIS & Payroll | Scaffolded |
| 03 | `src/modules/budget-finance/` | Budget & Finance | Scaffolded |
| 04 | `src/modules/procurement-asset/` | Procurement & Asset Management | Scaffolded |
| 05 | `src/modules/revenue-e-payment/` | Revenue & e-Payment | Scaffolded |
| 06 | `src/modules/land-property/` | Land & Property Management | Scaffolded |
| 07 | `src/modules/licensing-permit/` | Licensing & Permit | Scaffolded |
| 08 | `src/modules/citizen-services/` | Citizen Services Portal | Scaffolded |
| 09 | `src/modules/grievance-support/` | Grievance & Support | Scaffolded |
| 10 | `src/modules/mis-analytics/` | MIS & Executive Analytics | Scaffolded |

---

## Folder Structure

```text
PakizaGov360/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── FOLDER-STRUCTURE.md
├── Master_Referance/
│   └── pakiza_gov360_e_office_frontend_master_spec.md
├── public/
│   └── images/
│       └── bangladesh-gov-logo.png
├── scripts/
│   └── test-core.mjs                  # Automated core logic & seed integrity checks
└── src/
    ├── App.tsx                        # Client-side route dispatcher & query stripping
    ├── main.tsx
    ├── app/
    │   └── providers/
    │       └── AppProviders.tsx
    ├── components/
    │   ├── auth/
    │   │   ├── LoginPage.tsx          # Role-based demo login
    │   │   └── ModuleSelectionPage.tsx
    │   ├── layout/
    │   │   ├── AppShell.tsx
    │   │   ├── sidebar/               # AppSidebar (260px), MobileSidebarDrawer, nav groups
    │   │   └── topbar/                # AppTopbar, GlobalSearchInput (⌘K), NotificationMenu, RoleSwitcher
    │   └── shared/
    │       ├── chart-card/            # AreaTrend, BarComparison, DonutBreakdown, tooltip
    │       ├── data-table/            # Sortable/paginated DataTable, toolbar, row actions, CSV export
    │       ├── feedback/              # ViewModal, ConfirmDialog, PrintMetaFooter, StatusPill, Badges, AttachmentPreviewModal
    │       ├── filter-card/           # Collapsible AdvancedFilterCard & SegmentFilter
    │       ├── form/                  # SearchableDropdown (FormSelect), FormMultiSelect, FormInput, FormDateField, FormFileUpload
    │       ├── page-header/
    │       ├── stat-card/             # KpiGrid & KpiStatCard
    │       └── timeline/              # MovementTimeline
    ├── config/
    │   └── menu/                      # Centralized menu registry & types
    ├── lib/
    │   ├── formatters/                # banglaDate.ts, banglaDigits.ts
    │   ├── permissions/               # roleMatrix.ts
    │   └── utils.ts
    ├── stores/
    │   └── useAppStore.ts             # Active role, language (en/bn), theme, demo profiles
    ├── styles/
    │   └── index.css                  # Design tokens & isolated A4 @media print rules
    └── modules/
        ├── e-office/
        │   ├── components/            # RecordViewModals (Dak/Nothi modals), DakForwardModal
        │   ├── constants/             # eOfficeConstants.ts
        │   ├── data/                  # mockOrganogram.ts, mockSeedData.ts, dashboardMock.ts
        │   ├── hooks/                 # useEOfficeDb.ts (live subscription + sidebar badges)
        │   ├── menu.ts                # e-Office navigation tree
        │   ├── pages/
        │   │   ├── DashboardPage.tsx
        │   │   ├── PublicDakTrackPage.tsx
        │   │   ├── my-desk/           # DeskQueuePage (Inbox, Awaiting, Returned, Drafts, Sent, Parked, Delegations)
        │   │   ├── dak/               # RegisterDakPage, DakListPage, DakDetailPage
        │   │   ├── nothi/             # CreateNothiPage, NothiListPage, NothiDetailPage, GuardFilePage
        │   │   ├── noting/            # NotingQueuePage, ApprovedDecisionsPage, UoNotesPage
        │   │   ├── potro/             # PotroListPage, PotroEditorPage, DispatchRegisterPage, PotroTemplatesPage
        │   │   ├── orders/            # OrdersCircularsPage
        │   │   ├── meetings/          # MeetingsListPage, ActionPointsPage
        │   │   ├── library/           # DocumentLibraryPage (5 modes)
        │   │   ├── archive/           # ArchivePage (Retention, Register, Review, Physical/Peon Book, Destruction)
        │   │   ├── reports/           # ReportAnalyticsPage (Pendency, Disposal, Dak, Movement, Potrojari, Performance)
        │   │   └── settings/          # SettingsPage (Organogram, Users/Transfer, Roles/SLA, Chains, Numbering, Letterhead, D-Nothi, Audit)
        │   ├── services/              # mockDb.ts, eOfficeService.ts
        │   ├── types/                 # eOfficeTypes.ts
        │   └── utils/                 # delegation.ts (incl. unified masking), nothiNumberGenerator.ts, slaCalculator.ts
        ├── hrmis-payroll/
        ├── budget-finance/
        ├── procurement-asset/
        ├── revenue-e-payment/
        ├── land-property/
        ├── licensing-permit/
        ├── citizen-services/
        ├── grievance-support/
        └── mis-analytics/
```

---

## Implemented e-Office Features

- **My Desk:** Unified Inbox (Dak, CC, Nothi, Delegated, UO, Action Points, Meetings), Awaiting Approval, Returned, Drafts, Sent, Parked & Follow-up, Delegations / Additional Charge (mandatory Order Ref No, overlap block scoped to source post, revoke guard).
- **Dak Management:** Full registration form with live Diary/Tracking preview, duplicate Smarok warning, NID validation, `Receipt Time (BST)`, `Addressed To`, `Received By`, `Page Count`, conditional **RTI** fields (`Officer`, `Appellate Authority`, `Fee`, `Challan/Receipt`), enclosure count mismatch & no-scan warnings, auto focus-to-error, instant printable **Acknowledgement Slip** (using persisted letterhead), bulk assign/close with close reasons, `DakForwardModal` (marking type, due date, CC), and clickable linked Nothi inside `DakViewModal`.
- **Nothi / e-File:** 22-digit dynamic numbering preview, Part & Linked files, split-view **Note Sheet + Correspondence** workspace, optional **Note Attachments**, signed immutable paragraphs, quick remarks/flags, approval chain stepper with next-step default & off-chain override audit log, self-approval blocking, min 5-char remarks on Approve / Return / Reject, past call-up date guard on Park, bulk reassign, and clickable linked Daks/Potros in `NothiViewModal`.
- **Noting & UO Notes:** Noting queue, **Approved Decisions (Appendix-30)** with standalone Decision Detail Modal, and **UO Notes** (section-filtered recipient picker, Reply Due Date, self-send block, 5-char min reply, Print button).
- **Potro & Dispatch:** Draft Editor with live A4 letterhead preview, full To/CC builder, multi-file **Enclosures**, autosave (`sessionStorage`), role-filtered Signatory/Approver, distinct **`REJECTED`** status + dynamic `Rejection Reason` label & banner + Drafts filter, optional **Approval Condition**, immutable Smarok assignment (**Jari** lock), **Follow-up Reminders** (counter increments only upon Jari), **Dispatch Register** (tracking required for physical mail, `DELIVERED` lock, proof confirmation), and **Templates / Distribution Groups** (Create/Delete custom templates, Create/Edit/Delete groups with real officer picker).
- **Orders & Circulars:** Direct **Create Draft** modal, live A4 letterhead view modal, recipient-aligned read-receipt tracker, and confidential masking.
- **Meetings & Action Points:** Schedule modal (past-date blocked, agenda required for notice, duplicate notice guard), **Attendance & Quorum** toggles, Chair-only minutes approval with timestamp, working papers upload, and action point tracking.
- **Document Library & Guard Files:** 5 filtered modes, required Issue Date & Issuing Authority, persistent **Pin / Unpin**, form reset after save, and inline `<iframe>` / `<img>` preview for newly uploaded files.
- **Records, Archive, Peon Book & Destruction:** Retention classes (`A` permanent, configurable `B/C/D`), review-date preview, **Legal Hold** flag, **Classification Basis**, **Peon Book** issue/return modals with full loan history & overdue highlight (blocks issuing destroyed/proposed files), and **Appendix-12 Destruction** with strict dual control (distinct signer accounts even for `SUPER_ADMIN`), method/witness/batch fields, unsigned print block, and actual signer attribution.
- **Global Search (`⌘K`) & Notifications:** Grouped search across Menus, Dak, Nothi, Potro, UO Notes, Meetings, and Library/Guard Files with sealed/confidential masking; **Notification bell** computed dynamically from live pending records.
- **Reports & Settings:** Pendency (Appendix-29), Disposal, Dak, Movement, Potrojari, and Performance views with CSV export and print; Settings with Officer **Add / Edit / Transfer & Handover** (`employeeId`, `grade`, `supervisorPostId`, Transfer Order No, Effective Date, same-section block), editable **Role Permission Matrix**, configurable **Priority SLA Days**, 22-digit numbering validation, approval chain builder, persisted letterhead, honest D-Nothi API scope notice (URL validated), `"Preview only"` seal/signature badges, and full Audit Log.

---

## Demo Roles

| Role Code | Title | Primary Access |
| --- | --- | --- |
| `SUPER_ADMIN` | Cabinet Super Administrator | Full visibility across menus, data & admin settings (default login role) |
| `ADMIN` | Office Administrator | User/organogram/SLA/role/letterhead/numbering configuration |
| `AUTH` | Approving Authority (Joint Secretary) | Nothi & Potro approvals, chair minutes, destruction sign-off |
| `SO` | Section Officer | Queue distribution, noting, delegation, potro review |
| `DA` | Dealing Assistant | Nothi drafting, noting, Dak processing, khoshra creation |
| `REG` | Central Registry Officer | Dak registration, diary/tracking slip, dispatch logging |
| `AUD` | Viewer / Auditor | Read-only access across registers, reports & audit logs (write actions blocked) |

---

## Security, Masking & Print Rules

- **Unified Masking (`src/modules/e-office/utils/delegation.ts`):**
  - `isDakMaskedForUser()` masks **sealed** as well as `CONFIDENTIAL`, `SECRET`, and `TOP_SECRET` Dak records for non-holders / non-admins.
  - `isNothiMaskedForUser()` masks `CONFIDENTIAL`, `SECRET`, and `TOP_SECRET` Nothis (and linked Potros/Orders/Decisions/note text/movement remarks/audit summaries).
  - Citizen NID middle digits are masked inside `DakViewModal`.
- **Isolated A4 Print (`src/styles/index.css` & `PrintMetaFooter.tsx`):**
  - `@page` configured for **A4 portrait** with bottom-right `Page X of Y`.
  - Modal chrome (overlay, header, accent strip, footer) and editor form controls (`data-print-hide`) are hidden during print.
  - `PrintMetaFooter` stamps **Printed by**, **`Asia/Dhaka` (+06:00) BST timestamp**, and **classification**.
- **UI Conventions:** English default with live Bangla (`EN / বাং`) toggle, `260px` sidebar, crisp `rounded-lg` radius, centered `ViewModal` dialogs (no right-side drawers), portal-backed searchable dropdowns, and collapsed filter cards by default.

---

## License / Internal Use

Internal project repository for **Pakiza Gov360 ERP**. Do not commit production credentials, citizen PII, or live API keys.
