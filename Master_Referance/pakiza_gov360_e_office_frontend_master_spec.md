# Pakiza Gov360 ERP — Module 01: e-Office & e-File (Frontend Master Specification)

**Product:** Pakiza Gov360 ERP (Universal Bangladesh Government Sector ERP)  
**Module:** `01 — e-Office & e-File` (`src/modules/e-office/`)  
**Prepared for:** Tahmid Afsar Shapno (Google Antigravity IDE Execution Blueprint)  
**Date:** 22 December 2026  
**Scope:** **Frontend Only** — No Backend, No Database, No Live Server API. All data runs through a clean `services/` layer backed by a `localStorage`-persisted stateful Mock Store so every workflow (Dak → Nothi → Note → Approval → Potrojari → Dispatch → Archive) works end-to-end in the browser and swaps cleanly to real APIs later.  
**UI Authority:** `ui-instruction.md` (HRIS `criptonhris` Standard — **Screenshot Final**).  
**Regulatory Standard:** Bangladesh Secretariat Instructions, 2024 (*সচিবালয় নির্দেশমালা, ২০২৪*), D-Nothi / e-Nothi Operational Model, Rules of Business 1996, and Government Email Policy 2019.

---

## 1. Executive Audit & Bangladesh Government Compliance Analysis

### 1.1 Audit of Existing Documents (`01-e-office-e-file.md`, `ui-instruction.md`, `FOLDER-STRUCTURE.md`)

All three source documents are well-structured and architecturally sound. The table below summarizes what is verified and locked, what conflicts were resolved, and what Bangladesh Government standards were added before coding begins.

| Area | Current Status in Uploaded Docs | Audit Finding & Resolution for Master Spec |
| :--- | :--- | :--- |
| **Domain Architecture** | `01-e-office-e-file.md` adopts the D-Nothi / India eOffice 3-pillar core (Dak, Nothi, Potro/Dispatch) + 2-level Sidebar Sub Menu + Role-bound-to-Post. | **Approved & Retained.** Strong alignment with real Bangladesh government workflows. |
| **Secretariat Instructions Version** | Referenced general govt practices and D-Nothi without citing the 2024 revision. | **Upgraded to *সচিবালয় নির্দেশমালা, ২০২৪* (Secretariat Instructions, 2024).** Added 22-digit Digital Nothi Numbering, 4-tier Retention (ক/খ/গ/ঘ with exact years), 6-tier Security Classification, 5-tier Priority/SLA, and standard statutory registers (ক্রোড়পত্র ১, ৩, ৭, ১২, ২৯, ৩০). |
| **Folder-to-Menu Alignment** | `FOLDER-STRUCTURE.md` listed 18 sample pages; `01-e-office-e-file.md` defined 11 menu groups (~48 sub-menus). | **Aligned 100%.** Every single Sidebar Sub Menu is mapped to an exact route and reusable page/view component so there are zero dead links and zero duplicated list pages. |
| **UI Conflicts (`ui-instruction.md` Sec 17)** | 20 codebase discrepancies listed (Button radius `!important`, Violet/Rose hard-coded KPI colors, Active Parent icon color, Bangla font fallback, Mobile drawer). | **All 20 Resolved & Locked** in Section 3 below so Antigravity generates 100% consistent UI across all pages. |
| **Frontend-Only Demo State** | Mentioned Mock Data, no persistence or role switching defined. | **Added Stateful Mock Store (`localStorage`) + Live Role/Designation Switcher** in Top Bar so all 6 roles can be tested interactively without a backend. |

### 1.2 Missing Bangladesh Government Features Identified & Added

The following 10 high-impact government e-Office features were missing or underspecified in the draft plan and are now integrated into this Master Specification:

1. **22-Digit Digital Nothi Number Builder (*সচিবালয় নির্দেশমালা, ২০২৪*):** Auto-formats the official 8-segment dot-separated Digital Nothi Number (`Ministry.Dept.GEO.SubOffice.Section.Subject.Serial.Year`, e.g., `05.00.0000.130.08.0042.26`) and extends it to Smarok Numbers (`...26.104`) on Potrojari.
2. **Dual Calendar Date Engine (বঙ্গাব্দ + খ্রিস্টাব্দ):** Official Bangladesh government letters (Potro) require both the Bengali Calendar date (e.g., `৭ পৌষ ১৪৩৩`) and Gregorian date (e.g., `২২ ডিসেম্বর ২০২৬`) in the top-right letterhead. Built as a pure frontend formatter in `src/lib/formatters/banglaDate.ts`.
3. **Nothi Split-View Workspace (নোটাংশ ও পত্রাংশ) with Flagging (`পতাকা`):** Left pane = immutable numbered Note Paragraphs (`অনুচ্ছেদ ১, ২, ৩...`); Right pane = tabbed Correspondence/Potro/Attachments/Movement. Officers can attach letter flags (`পতাকা-ক`, `পতাকা-খ`, `পতাকা-গ`) to any Dak/Attachment/Guard File and insert clickable flag chips inside Note text.
4. **Canned Remarks / Decision Snippets (*সিদ্ধান্তের সংক্ষিপ্ত বাক্য*):** One-click official Bangla/English remarks inside the Note composer (e.g., *"অনুমোদিত"*, *"নথিজাত করা হলো"*, *"মতামতের জন্য প্রেরণ করা হলো"*, *"খসড়া পত্র উপস্থাপন করুন"*, *"আলোচনা করুন"*).
5. **Potrojari Distribution Groups (*প্রাপক ও অনুলিপি গ্রুপ*):** Reusable recipient lists (e.g., *"সকল শাখা প্রধান"*, *"সকল জেলা প্রশাসক"*) for bulk To/CC (`প্রাপক / অনুলিপি`) insertion during Draft Potro and Potrojari.
6. **Additional Official Potro Types (*ক্রোড়পত্র ১৬–২২*):** Added **Summary / সারসংক্ষেপ** (for Minister/Secretary/Head of Office), **Public Notice / বিজ্ঞপ্তি**, and **Reminder / তাগিদপত্র** alongside Official Letter, Office Memo, Office Order, Circular, Notification/Gazette, DO Letter, and UO Note.
7. **Confidential / Sealed Dak Routing (*বন্ধ খাম / গোপনীয় ডাক*):** When Registry registers a Sealed/Personal-Name Dak (`গোপনীয় / অতি গোপনীয়`), attachment preview is masked for Registry and unlocked only for the designated recipient officer.
8. **Statutory >30 Days Pending Report (*ক্রোড়পত্র-২৯*):** Dedicated filter & export preset for *"এক মাসেরও অধিককালের অনিষ্পন্ন বিষয়াদির বিবরণী"* required by Secretariat Instructions.
9. **Print-Ready Official A4 Preview:** Clean printable A4 view for both Note Sheets and Issued Potro (Government Crest placeholder, Ministry/Office letterhead, Dual Date, Smarok No, QR verification placeholder, Signatory Seal/Signature block, Distribution list).
10. **Frontend Role & Post Switcher:** Instant switcher in Top Bar allowing testing as *Office Admin*, *Dak Receipt/Registry*, *Dealing Assistant*, *Section Officer*, *Approving Authority*, or *Viewer/Auditor* — dynamically updating Sidebar visibility, Dashboard KPIs, and available workflow actions.

### 1.3 Bangladesh Government Reference Standards (Locked Enums)

| Standard | Values (Bangla / English) | Operational Rule |
| :--- | :--- | :--- |
| **Priority (*অগ্রাধিকার*)** | `TOP_PRIORITY` (সর্বোচ্চ অগ্রাধিকার — 1 day), `IMMEDIATE` (অবিলম্বে — 2 days), `URGENT` (জরুরি — 3 days), `REMINDER` (তাগিদপত্র — flagged), `ORDINARY` (সাধারণ — 7 days) | Urgent/Immediate/Top Priority Dak must be dispatched within 2 hours of receipt; SLA breach turns row badge red (`destructive`). |
| **Security (*গোপনীয়তা*)** | `ORDINARY` (সাধারণ), `RESTRICTED` (সীমিত), `CONFIDENTIAL` (একান্ত গোপনীয়), `SECRET` (গোপনীয়), `TOP_SECRET` (অতি গোপনীয়), `SPECIAL_SECRET` (বিশেষ গোপনীয়) | `CONFIDENTIAL` and above restrict viewing to explicit chain participants and mask content from general search/auditors without clearance. |
| **Retention Class (*শ্রেণিবিন্যাস*)** | `CLASS_A` (ক শ্রেণি — Permanent / চিরস্থায়ী), `CLASS_B` (খ শ্রেণি — 12 Years), `CLASS_C` (গ শ্রেণি — 5 Years), `CLASS_D` (ঘ শ্রেণি — 3 Years) | Assigned upon Nothi closure; calculates `disposalReviewDate` automatically. Destruction requires 2-officer approval + Certificate. |
| **Potro Types (*পত্রের ধরন*)** | `OFFICIAL_LETTER` (সরকারি পত্র), `OFFICE_MEMO` (অফিস স্মারক), `OFFICE_ORDER` (অফিস আদেশ), `CIRCULAR` (পরিপত্র), `NOTIFICATION` (প্রজ্ঞাপন), `DO_LETTER` (আধা-সরকারি পত্র), `UO_NOTE` (ইউ.ও. নোট), `PUBLIC_NOTICE` (বিজ্ঞপ্তি), `SUMMARY` (সারসংক্ষেপ), `REMINDER` (তাগিদপত্র) | Selecting a Potro Type auto-loads its Secretariat Instructions letterhead layout, salutation, and recipient placement. |

---

## 2. Frontend-Only Architecture, Tech Stack & Folder Structure

### 2.1 Locked Technology Stack

| Layer | Technology | Rules |
| :--- | :--- | :--- |
| **Core** | React 19 + TypeScript (`strict: true`, zero `any`) + Vite 7 | Path alias `@/` → `src/`. |
| **Routing** | TanStack Router (file-based thin routes in `src/routes/`) | Code-split per module; routes never hold business logic. |
| **Styling** | Tailwind CSS 4.2 (`@tailwindcss/vite`, `@theme` in `src/styles/index.css`) | Zero `tailwind.config.js`; OKLCH tokens only. |
| **UI Primitives** | shadcn/ui (New York, Slate, CSS Variables) + Radix UI | Installed in `src/components/ui/`; never modified for module logic. |
| **Icons & Charts** | `lucide-react` (Icons) + `recharts` 2.15+ (Charts) | No second icon or chart library permitted. |
| **Forms & Validation** | React Hook Form + Zod (`@hookform/resolvers/zod`) | All schemas live in `modules/<mod>/schemas/`. |
| **State & Mock Layer** | Zustand (Global UI/Auth/Role/Language/Mock Store with `persist` to `localStorage`) + TanStack Query (wraps async mock services for future API parity) | **NO Backend / NO Database.** `services/` simulate 150ms latency and read/write from persisted mock store. |
| **i18n** | Lightweight `i18next` / `react-i18next` (or typed `useTranslation` hook) | `src/locales/bn/` and `src/locales/en/`. Toggleable live in Top Bar. |
| **Toast** | Sonner (`src/components/ui/sonner.tsx`) | Used for all CRUD, forward, approve, and validation feedback. |

### 2.2 Complete Frontend Folder Structure (Aligned with `FOLDER-STRUCTURE.md`)

```text
frontend/
├── public/
│   └── images/                          # Gov360 logo, BD govt crest placeholder, default avatar
├── src/
│   ├── app/
│   │   ├── providers/                   # AppProviders.tsx (Theme, Query, i18n, Toaster, Tooltip)
│   │   └── router/                      # router.tsx
│   ├── routes/                          # Thin route wrappers ONLY
│   │   ├── __root.tsx
│   │   ├── _public/
│   │   │   ├── login.tsx                # Demo role-select login screen
│   │   │   └── dak-track.tsx            # Public Citizen Dak Tracking lookup page
│   │   └── _authenticated/
│   │       ├── route.tsx                # AppShell (AppSidebar + AppTopbar + <Outlet />)
│   │       ├── index.tsx                # Redirects to /e-office/dashboard
│   │       └── e-office/                # All e-Office routes (1-to-1 with Sidebar)
│   │           ├── dashboard.tsx
│   │           ├── search.tsx
│   │           ├── my-desk/             # inbox, awaiting-approval, returned, drafts, sent, parked, delegated
│   │           ├── dak/                 # register, unassigned, citizen, official, register-list, closed, $dakId
│   │           ├── nothi/               # create, running, linked, guard-files, closed, $nothiId
│   │           ├── noting/              # awaiting-decision, returned, decisions, uo-notes
│   │           ├── potro/               # drafts, awaiting-approval, awaiting-jari, issued, dispatch, follow-up, templates, $potroId
│   │           ├── orders/              # office-orders, circulars, office-memos, notifications, do-letters
│   │           ├── meetings/            # upcoming, notices, draft-minutes, approved-minutes, action-points, $meetingId
│   │           ├── library/             # acts-rules, circulars, forms, shared, my-documents
│   │           ├── archive/             # retention, review-disposal, register, destruction, physical
│   │           ├── reports/             # pendency, disposal, dak, movement, potrojari, performance
│   │           └── settings/            # organogram, users, roles, workflow, numbering, letterhead, d-nothi, audit-log
│   │
│   ├── components/
│   │   ├── ui/                          # Pure shadcn/ui primitives
│   │   ├── layout/                      # ONE shared shell for all 10 ERP modules
│   │   │   ├── AppShell.tsx
│   │   │   ├── sidebar/                 # AppSidebar.tsx, SidebarNavGroup.tsx, SidebarFooter.tsx, MobileSidebarDrawer.tsx
│   │   │   └── topbar/                  # AppTopbar.tsx, GlobalSearchInput.tsx, ModuleLauncher.tsx, RoleSwitcher.tsx, NotificationMenu.tsx, UserProfileMenu.tsx
│   │   └── shared/                      # ★ Reusable across ALL 10 ERP Modules
│   │       ├── page-header/             # PageHeader.tsx (Breadcrumb + Stat/Action Pills + Solid Add CTA)
│   │       ├── filter-card/             # AdvancedFilterCard.tsx, FilterField.tsx, SegmentFilter.tsx
│   │       ├── data-table/              # DataTable.tsx, DataTableToolbar.tsx, DataTablePagination.tsx, DataTableRowActions.tsx, exportUtils.ts
│   │       ├── form/                    # FormSectionCard.tsx, FormFieldWrapper.tsx, FormInput.tsx, FormTextarea.tsx, FormSelect.tsx, FormSearchableSelect.tsx, FormMultiSelect.tsx, FormDateField.tsx, FormRadioGroup.tsx, FormFileUpload.tsx, FormActionBar.tsx
│   │       ├── chart-card/              # ChartCard.tsx, CustomChartTooltip.tsx, AreaTrendChart.tsx, DonutBreakdownChart.tsx, BarComparisonChart.tsx, RadialProgressChart.tsx
│   │       ├── stat-card/               # KpiStatCard.tsx, KpiGrid.tsx
│   │       ├── feedback/                # StatusPill.tsx, PriorityBadge.tsx, SecurityBadge.tsx, EmptyState.tsx, TableSkeleton.tsx, ConfirmDialog.tsx, DetailSheet.tsx
│   │       ├── timeline/                # MovementTimeline.tsx, AuditTimeline.tsx
│   │       └── print/                   # PrintPreviewModal.tsx, GovtLetterhead.tsx
│   │
│   ├── modules/
│   │   └── e-office/                    # ★ Module 01: Self-contained
│   │       ├── menu.ts                  # Complete 2-level Sidebar Menu config + badge keys + role filters
│   │       ├── index.ts                 # Public exports only
│   │       ├── constants/               # eOfficeConstants.ts (Priorities, Security, Retention, PotroTypes, CannedRemarks, SubjectCodes)
│   │       ├── types/                   # dak.types.ts, nothi.types.ts, potro.types.ts, meeting.types.ts, archive.types.ts, admin.types.ts
│   │       ├── schemas/                 # dak.schema.ts, nothi.schema.ts, note.schema.ts, potro.schema.ts, meeting.schema.ts, archive.schema.ts, settings.schema.ts
│   │       ├── data/                    # Realistic BD govt mock datasets (bangla + english): mockOrganogram.ts, mockDaks.ts, mockNothis.ts, mockPotros.ts, mockMeetings.ts, mockArchive.ts, mockAuditLogs.ts
│   │       ├── services/                # Mock async services backed by localStorage store (dakService.ts, nothiService.ts, potroService.ts, meetingService.ts, libraryService.ts, archiveService.ts, reportService.ts, adminService.ts, mockDb.ts)
│   │       ├── hooks/                   # useDakQueries.ts, useNothiQueries.ts, usePotroQueries.ts, useDeskCounts.ts, useEOfficePermissions.ts
│   │       ├── utils/                   # nothiNumberGenerator.ts, slaCalculator.ts
│   │       ├── components/              # Module-specific components ONLY
│   │       │   ├── dak/                 # DakForwardModal.tsx, PutInNothiModal.tsx, DakAckSlipModal.tsx
│   │       │   ├── nothi/               # NothiSplitWorkspace.tsx, NoteSheetPane.tsx, NoteComposer.tsx, PotrangshoPane.tsx, FlagManagerModal.tsx, NothiActionModal.tsx, NothiNumberPreview.tsx
│   │       │   ├── potro/               # PotroEditorWorkspace.tsx, PotroJariModal.tsx, RecipientGroupPicker.tsx, DispatchModal.tsx
│   │       │   └── reports/             # ReportExportBar.tsx
│   │       └── pages/                   # Organized 1-to-1 by Sidebar Group
│   │           ├── DashboardPage.tsx
│   │           ├── GlobalSearchPage.tsx
│   │           ├── my-desk/             # DeskQueuePage.tsx (reusable for all 7 My Desk queues!)
│   │           ├── dak/                 # RegisterDakPage.tsx, DakListPage.tsx (reusable for Unassigned/Citizen/Official/Register/Closed), DakDetailPage.tsx
│   │           ├── nothi/               # CreateNothiPage.tsx, NothiListPage.tsx (reusable for Running/Linked/Closed), GuardFilePage.tsx, NothiDetailPage.tsx
│   │           ├── noting/              # NotingQueuePage.tsx, ApprovedDecisionsPage.tsx, UoNotesPage.tsx
│   │           ├── potro/               # PotroListPage.tsx (reusable for Draft/AwaitingApproval/AwaitingJari/Issued/FollowUp), PotroEditorPage.tsx, DispatchRegisterPage.tsx, PotroTemplatesPage.tsx
│   │           ├── orders/              # OrdersCircularsPage.tsx (reusable for all 5 Order/Circular types)
│   │           ├── meetings/            # MeetingsListPage.tsx, MeetingDetailPage.tsx, ActionPointsPage.tsx
│   │           ├── library/             # DocumentLibraryPage.tsx (reusable for all 5 library sections)
│   │           ├── archive/             # RetentionQueuePage.tsx, ReviewDisposalPage.tsx, ArchiveRegisterPage.tsx, DestructionPage.tsx, PhysicalRecordsPage.tsx
│   │           ├── reports/             # ReportAnalyticsPage.tsx (reusable report engine for all 6 reports + Appendix-29)
│   │           └── settings/            # OrganogramPage.tsx, UsersDesignationsPage.tsx, RolesPermissionsPage.tsx, WorkflowSetupPage.tsx, NumberingSetupPage.tsx, LetterheadSealPage.tsx, DNothiIntegrationPage.tsx, AuditLogPage.tsx
│   │
│   ├── config/menu/                     # menuRegistry.ts (combines all module menus)
│   ├── lib/
│   │   ├── formatters/                  # banglaDate.ts, banglaDigits.ts, dateUtils.ts
│   │   ├── permissions/                 # roleMatrix.ts, canPerform.ts
│   │   └── i18n/                        # i18n.ts
│   ├── locales/                         # bn/eOffice.json, en/eOffice.json, bn/common.json, en/common.json
│   ├── stores/                          # useAppStore.ts (activeRole, activeUser, language, theme, sidebarState)
│   └── styles/                          # index.css (Locked OKLCH tokens + Tailwind 4 @theme)
```

> **Smart Reuse Architecture:** Notice how 48 Sidebar Sub Menus map to **~24 actual page files** by parameterizing reusable queue/list views (`DeskQueuePage`, `DakListPage`, `NothiListPage`, `PotroListPage`, `OrdersCircularsPage`, `DocumentLibraryPage`, `ReportAnalyticsPage`) with route-driven `viewMode` props. Every Sub Menu still gets its own dedicated URL, Breadcrumb, Badge count, and Role permission — with zero duplicated code!

---

## 3. Locked UI Design System & Resolved Decisions (`ui-instruction.md` Final)

Every visual rule in `ui-instruction.md` is **non-negotiable**. Antigravity must copy the exact CSS token block below into `src/styles/index.css`.

### 3.1 Resolved Open Decisions (From `ui-instruction.md` Section 17)

| # | Decision Item | Locked Resolution for Gov360 Frontend |
| :--- | :--- | :--- |
| 1 | **Active Sub Menu Style** | Light blue pill (`bg-primary/10 text-primary font-bold`) with blue icon — **Screenshot Final**. |
| 2 | **Active Parent Icon Color** | `text-primary` (Deep Blue). Keep `--success` strictly for Approved/Completed status. |
| 3 | **Sidebar Footer** | Full vertical footer (Settings, Help & Support, Log Out at `12px`) + User Profile Card at bottom. |
| 4 | **Bangla + English Typography** | Keep `"Inter"` primary for all Latin/UI text; add `"Hind Siliguri", "Noto Sans Bengali"` as immediate fallback in `--font-sans` so Bangla renders cleanly without breaking Inter metrics. |
| 5 | **Root Font Size** | **Strictly `html { font-size: 14px; }`** (`w-64` = 224px, `h-14` = 49px, `text-sm` = 12.25px, `text-xs` = 10.5px). Never use `font-black`; use `font-extrabold` (800). |
| 6 | **KPI Violet & Rose Tokens** | Added `--violet` (`oklch(0.6 0.19 300)`) and `--rose` (`oklch(0.6 0.19 15)`) as official CSS tokens in `:root` and `.dark` — zero hard-coded OKLCH/Hex in components. |
| 7 | **Button Radius** | Drop the legacy `!important` global override; use consistent `rounded-lg` (10.5px) for standard/toolbar buttons and `rounded-xl` (14.5px) for Form Submit/Reset buttons. |
| 8 | **List Page Header & Table** | **Screenshot Final:** Breadcrumb sits *outside* the card with Stat/Action Pills + Uppercase Solid Primary Add Button on the right. Table has Sort arrows, light alternating row tint (`even:bg-muted/25`), Avatar+Bold Name, and **2 light-blue icon buttons** (`View`, `Edit/Action`) plus an optional `MoreVertical` dropdown only if a queue needs >2 actions. |
| 9 | **Mobile Navigation (`< 1024px`)** | Sidebar hides on `< lg` (`hidden lg:flex`); Top Bar shows a Hamburger icon button on `< lg` that opens `MobileSidebarDrawer` (using `Sheet` from left, `w-64`). |
| 10 | **Top Bar Demo Controls** | Replace legacy HRIS "Reset" button with a subtle **Role Switcher** + **EN / বাং Language Toggle** + **Reset Demo Data** inside Profile Dropdown. |

### 3.2 Copy-Ready CSS Tokens (`src/styles/index.css`)

```css
@import "tailwindcss";

:root {
  --radius: 0.75rem;
  --background: oklch(0.965 0.01 250);
  --foreground: oklch(0.18 0.03 250);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.18 0.03 250);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.18 0.03 250);
  --primary: oklch(0.48 0.19 255);
  --primary-foreground: oklch(0.985 0.005 250);
  --primary-glow: oklch(0.62 0.17 250);
  --secondary: oklch(0.955 0.008 250);
  --secondary-foreground: oklch(0.25 0.03 250);
  --muted: oklch(0.965 0.005 250);
  --muted-foreground: oklch(0.48 0.02 250);
  --accent: oklch(0.94 0.03 250);
  --accent-foreground: oklch(0.22 0.1 250);
  --destructive: oklch(0.58 0.21 25);
  --destructive-foreground: oklch(0.985 0.005 250);
  --success: oklch(0.62 0.16 155);
  --success-foreground: oklch(0.985 0.005 250);
  --warning: oklch(0.75 0.16 75);
  --warning-foreground: oklch(0.2 0.04 60);
  --info: oklch(0.58 0.16 250);
  --info-foreground: oklch(0.985 0.005 250);
  --violet: oklch(0.6 0.19 300);
  --rose: oklch(0.6 0.19 15);
  --border: oklch(0.92 0.008 250);
  --input: oklch(0.92 0.008 250);
  --ring: oklch(0.48 0.19 255);
  --sidebar: oklch(1 0 0);
  --sidebar-foreground: oklch(0.2 0.03 250);
  --sidebar-primary: oklch(0.48 0.19 255);
  --sidebar-primary-foreground: oklch(0.985 0.005 250);
  --sidebar-accent: oklch(0.965 0.005 250);
  --sidebar-accent-foreground: oklch(0.15 0.03 250);
  --sidebar-border: oklch(0.935 0.005 250);
  --sidebar-ring: oklch(0.48 0.19 255);
  --chart-1: oklch(0.48 0.19 255);
  --chart-2: oklch(0.62 0.16 155);
  --chart-3: oklch(0.75 0.16 75);
  --chart-4: oklch(0.58 0.16 250);
  --chart-5: oklch(0.62 0.21 15);
  --gradient-primary: linear-gradient(135deg, oklch(0.48 0.19 255), oklch(0.62 0.17 250));
  --shadow-soft: 0 2px 12px -2px oklch(0.18 0.03 250 / 0.08);
  --shadow-elegant: 0 10px 40px -10px oklch(0.48 0.19 255 / 0.18);
}

.dark {
  --background: oklch(0.11 0.02 255);
  --foreground: oklch(0.96 0.008 250);
  --card: oklch(0.18 0.025 255);
  --card-foreground: oklch(0.96 0.008 250);
  --popover: oklch(0.18 0.025 255);
  --popover-foreground: oklch(0.96 0.008 250);
  --primary: oklch(0.65 0.17 250);
  --primary-foreground: oklch(0.11 0.02 255);
  --primary-glow: oklch(0.72 0.16 250);
  --secondary: oklch(0.22 0.025 255);
  --secondary-foreground: oklch(0.92 0.008 250);
  --muted: oklch(0.22 0.02 255);
  --muted-foreground: oklch(0.68 0.02 250);
  --accent: oklch(0.25 0.04 255);
  --accent-foreground: oklch(0.96 0.008 250);
  --border: oklch(0.26 0.025 255);
  --input: oklch(0.26 0.025 255);
  --ring: oklch(0.65 0.17 250);
  --sidebar: oklch(0.14 0.02 255);
  --sidebar-foreground: oklch(0.92 0.01 250);
  --sidebar-primary: oklch(0.65 0.17 250);
  --sidebar-accent: oklch(0.22 0.025 255);
  --sidebar-accent-foreground: oklch(0.96 0.008 250);
  --sidebar-border: oklch(0.24 0.02 255);
  --violet: oklch(0.68 0.18 300);
  --rose: oklch(0.68 0.18 15);
}

html { font-size: 14px; }
body {
  font-family: "Inter", "Hind Siliguri", "Noto Sans Bengali", ui-sans-serif, system-ui, sans-serif;
  background-color: var(--background);
  color: var(--foreground);
  -webkit-font-smoothing: antialiased;
  font-feature-settings: "cv02", "cv03", "cv04", "cv11";
}
```

---

## 4. Global Reusable Component Library (`src/components/shared/`)

**Golden Rule:** No page in `src/modules/e-office/pages/` may write custom raw `<table>`, custom search inputs, custom filter boxes, custom status badges, or custom form inputs. Every page composes exclusively from the reusable components below.

| Component | File Path | Locked Visual Spec (`ui-instruction.md`) | Key Props Contract |
| :--- | :--- | :--- | :--- |
| **`AppShell`** | `layout/AppShell.tsx` | Flex container: `AppSidebar` (`w-64`, `224px`, sticky) + `flex-1 min-w-0` (`AppTopbar` `h-14` `49px` + `<main>`). | `children`, `activeModule` |
| **`AppSidebar`** | `layout/sidebar/AppSidebar.tsx` | White `bg-sidebar`, right border, Logo (`size-8.5 rounded-xl` gradient), Section Labels (`9px` extrabold uppercase 45% opacity), Main Menu (`12px` semibold, icon `size-3.5`), Sub Menu (`11px` medium, active `bg-primary/10 text-primary font-bold`), max 2 levels, amber count badges (`9px`), persisted open state in `sessionStorage`. | `moduleTitle`, `moduleSubtitle`, `menuGroups: SidebarGroup[]`, `badgeCounts: Record<string, number>`, `userRole` |
| **`AppTopbar`** | `layout/topbar/AppTopbar.tsx` | `h-14 px-5 bg-card/90 backdrop-blur-md border-b sticky top-0 z-20`. Left: Greeting/Module Title (`text-sm font-bold`) + Subtitle (`11px`). Right: `GlobalSearchInput` (`rounded-full h-9.5 w-76 focus:w-88`, `⌘K`), `LanguageToggle` (`EN/বাং`), `RoleSwitcher`, `ModuleLauncher` (320px 3-col popover), `ThemeToggle`, `NotificationMenu` (bell + badge), `UserProfileMenu`. | `title`, `subtitle`, `onGlobalSearch` |
| **`PageHeader`** | `shared/page-header/PageHeader.tsx` | **Screenshot Final:** Sits *outside* card. Left: Breadcrumb (`Home > Module > Page`, `text-sm`, last item `text-foreground font-semibold`). Right: Optional Secondary Pill Button (white bg, green text/icon), Stat Count Pills (`bg-card` / `bg-success/15 text-success`), and Primary Add CTA (`bg-primary text-primary-foreground text-xs font-bold uppercase h-9 px-4 rounded-lg`). | `breadcrumbs: Crumb[]`, `statPills?: StatPill[]`, `secondaryAction?: ActionConfig`, `primaryAction?: ActionConfig` |
| **`AdvancedFilterCard`** | `shared/filter-card/AdvancedFilterCard.tsx` | `bg-card rounded-lg border border-border/80 shadow-xs` with `3px` top gradient strip. Collapsible header (`px-5 py-3`, filter icon box `size-7 rounded-lg bg-primary/10`, title `text-xs font-semibold`, active count badge, chevron). Body (`p-5`, `grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4.5`). Field height `h-9.5 rounded-xl bg-muted border-border/30 text-xs`, label `10px` extrabold uppercase. | `fields: FilterFieldConfig[]`, `values`, `onChange`, `onReset`, `onApply`, `defaultOpen?: boolean` |
| **`DataTable`** | `shared/data-table/DataTable.tsx` | `bg-card rounded-lg border border-border/80 shadow-xs`. **Toolbar (`p-5 border-b`):** Left = Excel (green icon), Print (primary icon), PDF (destructive icon) `h-8.5` outline buttons + optional bulk actions when rows selected; Right = `DataTableSearch` (`h-8.5 md:w-64 lg:w-72 bg-muted`) + `Columns` visibility toggle. **Table:** `text-xs whitespace-nowrap`, Header `10px uppercase font-bold bg-muted/40` with sort arrows, Sticky left columns (Checkbox, Action, ID), light alternating row tint (`even:bg-muted/25 hover:bg-muted/50`), ID in `text-primary font-medium`, Avatar (`size-6.5 rounded-lg`) + bold name, **2 light-blue icon action buttons** (`size-6 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground`, icon `size-3`) + optional `MoreVertical` menu. Includes `DataTablePagination`, `TableSkeleton`, `EmptyState`. | `columns: ColumnDef<T>[]`, `data: T[]`, `isLoading`, `selectable`, `onRowClick`, `rowActions`, `bulkActions`, `exportFilename`, `emptyState` |
| **`FormSectionCard`** | `shared/form/FormSectionCard.tsx` | `bg-card border border-border/85 rounded-2xl p-6 shadow-xs` with `2px` top gradient line. Header: numbered badge `size-7 rounded-lg bg-primary/10 border-primary/20 text-xs font-bold text-primary` + `text-xs font-extrabold uppercase tracking-wider` + bottom border `pb-3.5`. Body: `grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4` (or `md:grid-cols-4`). | `stepNumber: number`, `title: string`, `description?: string`, `columns?: 2 \| 3 \| 4`, `children` |
| **`FormField` Suite** | `shared/form/FormInput.tsx` (and Select, SearchableSelect, MultiSelect, Textarea, DateField, RadioGroup, FileUpload) | **Locked Form Style (Sec 8.2):** Label `text-[10px] font-bold uppercase tracking-wide text-muted-foreground` + `*` when required (`space-y-1.5`). Input/Select/Date: `h-10 px-3 rounded-xl bg-muted/20 border-border/80 text-xs font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-card`. Textarea: `min-h-24 p-3.5 rounded-xl`. Error text: `text-[11px] font-medium text-destructive`. `FormDateField` optionally displays calculated Bangla Date (`বঙ্গাব্দ`) as helper text. | Standard React Hook Form `control`, `name`, `label`, `required`, `placeholder`, `helperText`, `icon`, `options`, `colSpan` |
| **`FormActionBar`** | `shared/form/FormActionBar.tsx` | Sticky/bottom card `p-5 bg-card border rounded-2xl flex justify-end gap-3`. Reset/Cancel: `h-11 px-5 rounded-xl border text-xs font-extrabold uppercase`. Submit: `h-11 px-8 rounded-xl bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-extrabold uppercase active:scale-[0.98]`. | `onReset`, `onCancel`, `submitLabel`, `secondarySubmitLabel`, `isSubmitting` |
| **`KpiStatCard`** | `shared/stat-card/KpiStatCard.tsx` | `rounded-lg border p-3.5 ring-1 hover:-translate-y-0.5 hover:shadow-md transition`. Label `9px` bold uppercase, Value `text-xl font-extrabold`, Delta Pill (`8.5px` bold rounded-full), Colored Icon Box (`size-7 rounded-lg` with `primary/success/warning/info/violet/rose`), bottom Recharts Sparkline (`h-9`, no axes/tooltip). | `label`, `value`, `subtitle`, `delta`, `trend: 'up' \| 'down'`, `colorToken`, `icon`, `sparklineData`, `onClick` |
| **`ChartCard`** | `shared/chart-card/ChartCard.tsx` | `rounded-lg bg-card border border-border/70 p-4 shadow-xs hover:shadow-md` with hover top gradient bar. Title `13px` bold, Subtitle `10.5px` muted, optional small filter tabs (`10px`). Wraps Recharts `AreaTrendChart`, `DonutBreakdownChart`, `BarComparisonChart`, `RadialProgressChart` using `--chart-1..5` and `CustomChartTooltip` (`rounded-xl bg-card/90 backdrop-blur-md`). | `title`, `subtitle`, `tabs`, `height`, `children` |
| **`StatusPill`** / **`PriorityBadge`** / **`SecurityBadge`** | `shared/feedback/StatusPill.tsx` | Rounded-full pill (`px-2 py-1 text-[10px] font-medium inline-flex items-center gap-1`, icon `size-2.5`). Semantic soft fills: `bg-success/15 text-success`, `bg-warning/15 text-warning`, `bg-destructive/15 text-destructive`, `bg-info/15 text-info`, `bg-muted text-muted-foreground`. | `status` / `priority` / `securityLevel` |
| **`ConfirmDialog`** & **`DetailSheet`** | `shared/feedback/ConfirmDialog.tsx`, `DetailSheet.tsx` | Dialog: `max-w-lg` (448px), `p-6`, `bg-black/80` overlay, `rounded-lg`. Sheet: slides from right, `sm:max-w-sm` (336px) or `sm:max-w-lg` for rich preview, `p-6`. | `open`, `onOpenChange`, `title`, `description`, `onConfirm`, `variant` |
| **`MovementTimeline`** | `shared/timeline/MovementTimeline.tsx` | Vertical chronological stepper showing From Post → To Post, Timestamp, Stay Duration (days/hours), Action Badge (Forwarded / Returned / Approved / Pulled Back), and Remark. | `entries: MovementLog[]`, `compact?: boolean` |

---

## 5. Complete Sidebar Menu, Route Map & Role Visibility Matrix

**Navigation Rules:**
- **Maximum 2 levels:** Main Menu → Sub Menu (zero 3rd-level menus).
- **Tabs ONLY inside opened Detail Pages:** `DakDetailPage` (3 tabs), `NothiDetailPage` (Right pane 4 tabs), `MeetingDetailPage` (4 tabs). Never use tabs to split list queues.

**Role Codes:** `ADMIN` = Office Admin | `REG` = Dak Receipt/Registry | `DA` = Dealing Assistant | `SO` = Section Officer | `AUTH` = Approving Authority / Office Head | `AUD` = Viewer/Auditor

| Section | # | Main Menu / Sub Menu (EN / বাংলা) | Route Path (`/e-office/...`) | Badge Key | Roles Visible |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TOP** | — | **Dashboard** (*ড্যাশবোর্ড*) | `/e-office/dashboard` | — | All |
| **TOP** | — | **Global Search** (*অনুসন্ধান*) | `/e-office/search` | — | All |
| **MY WORK** | **1** | **My Desk** (*আমার ডেস্ক*) | | | All except `AUD` |
| | 1.1 | Inbox (*ইনবক্স*) | `/e-office/my-desk/inbox` | `deskInbox` | `REG, DA, SO, AUTH` |
| | 1.2 | Awaiting My Approval (*অনুমোদনের অপেক্ষায়*) | `/e-office/my-desk/awaiting-approval` | `deskApproval` | `SO, AUTH` |
| | 1.3 | Returned to Me (*ফেরত আসা*) | `/e-office/my-desk/returned` | `deskReturned` | `DA, SO` |
| | 1.4 | My Drafts (*আমার খসড়া*) | `/e-office/my-desk/drafts` | `deskDrafts` | `DA, SO, AUTH` |
| | 1.5 | Sent by Me (*প্রেরিত*) | `/e-office/my-desk/sent` | — | `REG, DA, SO, AUTH` |
| | 1.6 | Parked & Follow-up (*স্থগিত ও ফলো-আপ*) | `/e-office/my-desk/parked` | `deskParked` | `DA, SO, AUTH` |
| | 1.7 | Delegated / Acting (*দায়িত্ব হস্তান্তর / অতিরিক্ত দায়িত্ব*) | `/e-office/my-desk/delegated` | `deskDelegated` | `SO, AUTH, ADMIN` |
| **INCOMING & FILES** | **2** | **Dak Management** (*ডাক ব্যবস্থাপনা*) | | | All |
| | 2.1 | Register Dak (*ডাক নিবন্ধন*) | `/e-office/dak/register` | — | `REG, DA, ADMIN` |
| | 2.2 | Unassigned Dak (*অবন্টিত ডাক*) | `/e-office/dak/unassigned` | `dakUnassigned` | `REG, SO, ADMIN` |
| | 2.3 | Citizen Dak (*নাগরিক ডাক*) | `/e-office/dak/citizen` | `dakCitizen` | All |
| | 2.4 | Official Dak (*দাপ্তরিক ডাক*) | `/e-office/dak/official` | — | All |
| | 2.5 | Dak Register (*ডাক নিবন্ধনবহি*) | `/e-office/dak/register-list` | — | All |
| | 2.6 | Closed / No-Action Dak (*নিষ্পত্তিকৃত ডাক*) | `/e-office/dak/closed` | — | All |
| | **3** | **Nothi / File** (*নথি*) | | | All |
| | 3.1 | Create Nothi (*নতুন নথি তৈরি*) | `/e-office/nothi/create` | — | `DA, SO, ADMIN` |
| | 3.2 | Running Nothi (*চলমান নথি*) | `/e-office/nothi/running` | `nothiRunning` | All |
| | 3.3 | Part & Linked Files (*পার্ট ও সংযুক্ত নথি*) | `/e-office/nothi/linked` | — | All |
| | 3.4 | Guard File (*গার্ড ফাইল*) | `/e-office/nothi/guard-files` | — | All |
| | 3.5 | Closed Nothi (*বন্ধ নথি*) | `/e-office/nothi/closed` | — | All |
| | **4** | **Noting & Approval** (*নোট ও অনুমোদন*) | | | `DA, SO, AUTH, AUD` |
| | 4.1 | Notes Awaiting Decision (*সিদ্ধান্তের অপেক্ষায় নোট*) | `/e-office/noting/awaiting-decision` | `notesPending` | `SO, AUTH` |
| | 4.2 | Returned Notes (*ফেরত নোট*) | `/e-office/noting/returned` | `notesReturned` | `DA, SO` |
| | 4.3 | Approved Decisions (*অনুমোদিত সিদ্ধান্তবহি*) | `/e-office/noting/decisions` | — | All |
| | 4.4 | UO Notes (*ইউ.ও. নোট*) | `/e-office/noting/uo-notes` | `uoPending` | `DA, SO, AUTH` |
| **OUTGOING** | **5** | **Potro & Dispatch** (*পত্র ও জারি*) | | | All |
| | 5.1 | Draft Potro (*খসড়া পত্র*) | `/e-office/potro/drafts` | `potroDrafts` | `DA, SO, AUTH` |
| | 5.2 | Awaiting Approval (*অনুমোদনের অপেক্ষায়*) | `/e-office/potro/awaiting-approval` | `potroApproval` | `SO, AUTH` |
| | 5.3 | Approved — Awaiting Jari (*জারির অপেক্ষায়*) | `/e-office/potro/awaiting-jari` | `potroJari` | `DA, SO, REG` |
| | 5.4 | Issued Potro (*পত্রজারি রেজিস্টার*) | `/e-office/potro/issued` | — | All |
| | 5.5 | Dispatch Register (*প্রেরণ রেজিস্টার*) | `/e-office/potro/dispatch` | — | `REG, DA, SO, AUD` |
| | 5.6 | Follow-up / Reminders (*তাগিদ ও ফলো-আপ*) | `/e-office/potro/follow-up` | `potroFollowup` | `DA, SO, AUTH` |
| | 5.7 | Templates & Groups (*টেমপ্লেট ও প্রাপক গ্রুপ*) | `/e-office/potro/templates` | — | `DA, SO, ADMIN` |
| | **6** | **Orders & Circulars** (*আদেশ ও পরিপত্র*) | | | All |
| | 6.1 | Office Orders (*অফিস আদেশ*) | `/e-office/orders/office-orders` | — | All |
| | 6.2 | Circulars (*পরিপত্র*) | `/e-office/orders/circulars` | — | All |
| | 6.3 | Office Memorandum (*অফিস স্মারক*) | `/e-office/orders/office-memos` | — | All |
| | 6.4 | Notifications / Gazette (*প্রজ্ঞাপন*) | `/e-office/orders/notifications` | — | All |
| | 6.5 | DO Letters (*আধা-সরকারি পত্র*) | `/e-office/orders/do-letters` | — | `SO, AUTH, AUD` |
| | **7** | **Meetings** (*সভা*) | | | All |
| | 7.1 | Upcoming Meetings (*আসন্ন সভা*) | `/e-office/meetings/upcoming` | `meetingsUp` | All |
| | 7.2 | Meeting Notice & Agenda (*নোটিশ ও আলোচ্যসূচি*) | `/e-office/meetings/notices` | — | All |
| | 7.3 | Draft Minutes (*খসড়া কার্যবিবরণী*) | `/e-office/meetings/draft-minutes` | — | `DA, SO, AUTH` |
| | 7.4 | Approved Minutes (*অনুমোদিত কার্যবিবরণী*) | `/e-office/meetings/approved-minutes` | — | All |
| | 7.5 | Action Points (*সিদ্ধান্ত বাস্তবায়ন*) | `/e-office/meetings/action-points` | `actionPoints` | All |
| **KNOWLEDGE & RECORDS** | **8** | **Document Library** (*ডকুমেন্ট লাইব্রেরি*) | | | All |
| | 8.1 | Acts, Rules & Policies (*আইন, বিধি ও নীতিমালা*) | `/e-office/library/acts-rules` | — | All |
| | 8.2 | Circulars & Guidelines (*পরিপত্র ও নির্দেশিকা*) | `/e-office/library/circulars` | — | All |
| | 8.3 | Forms & Formats (*ফরম ও নমুনা*) | `/e-office/library/forms` | — | All |
| | 8.4 | Shared Folders (*শাখা শেয়ার্ড ফোল্ডার*) | `/e-office/library/shared` | — | All |
| | 8.5 | My Documents (*আমার ডকুমেন্ট*) | `/e-office/library/my-documents` | — | All |
| | **9** | **Records & Archive** (*রেকর্ড ও আর্কাইভ*) | | | `DA, SO, AUTH, ADMIN, AUD` |
| | 9.1 | Retention Categories (*ক/খ/গ/ঘ শ্রেণিবিন্যাস*) | `/e-office/archive/retention` | `archiveQueue` | `DA, SO, ADMIN` |
| | 9.2 | Due for Review / Disposal (*মেয়াদোত্তীর্ণ পর্যালোচনা*) | `/e-office/archive/review-disposal` | `archiveDue` | `SO, AUTH, ADMIN` |
| | 9.3 | Archive Register (*আর্কাইভ রেজিস্টার*) | `/e-office/archive/register` | — | All |
| | 9.4 | Destruction / Weeding (*বিনষ্টকরণ*) | `/e-office/archive/destruction` | — | `SO, AUTH, ADMIN, AUD` |
| | 9.5 | Physical Records (*ভৌত নথি ও পিয়ন বুক*) | `/e-office/archive/physical` | — | `REG, DA, SO, ADMIN` |
| **OVERSIGHT** | **10** | **Reports & Monitoring** (*প্রতিবেদন ও মনিটরিং*) | | | `SO, AUTH, ADMIN, AUD` |
| | 10.1 | Pendency Report (*অনিষ্পন্ন প্রতিবেদন ও ক্রোড়পত্র-২৯*) | `/e-office/reports/pendency` | — | `SO, AUTH, ADMIN, AUD` |
| | 10.2 | Disposal Report (*নিষ্পত্তি প্রতিবেদন*) | `/e-office/reports/disposal` | — | `SO, AUTH, ADMIN, AUD` |
| | 10.3 | Dak Report (*ডাক প্রতিবেদন*) | `/e-office/reports/dak` | — | `REG, SO, AUTH, ADMIN, AUD` |
| | 10.4 | Nothi Movement Report (*নথি গতিবিধি*) | `/e-office/reports/movement` | — | `SO, AUTH, ADMIN, AUD` |
| | 10.5 | Potrojari Report (*পত্রজারি প্রতিবেদন*) | `/e-office/reports/potrojari` | — | `SO, AUTH, ADMIN, AUD` |
| | 10.6 | Officer & Section Performance (*কর্মকর্তা ও শাখা কর্মদক্ষতা*) | `/e-office/reports/performance` | — | `AUTH, ADMIN, AUD` |
| **ADMINISTRATION** | **11** | **Settings & Admin** (*সেটিংস*) | | | `ADMIN` (Audit Log: `ADMIN, AUTH, AUD`) |
| | 11.1 | Office & Organogram (*অফিস ও অর্গানোগ্রাম*) | `/e-office/settings/organogram` | — | `ADMIN` |
| | 11.2 | Users & Designations (*ব্যবহারকারী ও পদবি*) | `/e-office/settings/users` | — | `ADMIN` |
| | 11.3 | Roles & Permissions (*রোল ও অনুমতি*) | `/e-office/settings/roles` | — | `ADMIN` |
| | 11.4 | Workflow & Remarks Setup (*ওয়ার্কফ্লো ও সিদ্ধান্তবাক্য*) | `/e-office/settings/workflow` | — | `ADMIN` |
| | 11.5 | Numbering Setup (*২২-ডিজিট নথি ও স্মারক নম্বর*) | `/e-office/settings/numbering` | — | `ADMIN` |
| | 11.6 | Letterhead, Seal & Signature (*প্যাড, সিল ও স্বাক্ষর*) | `/e-office/settings/letterhead` | — | `ADMIN` |
| | 11.7 | D-Nothi Integration (*ডি-নথি ইন্টিগ্রেশন*) | `/e-office/settings/d-nothi` | — | `ADMIN` |
| | 11.8 | Audit Log (*অডিট লগ*) | `/e-office/settings/audit-log` | — | `ADMIN, AUTH, AUD` |

---

## 6. Page-by-Page Screen Specification

### 6.1 Dashboard (`/e-office/dashboard`)
- **Layout:** Dashboard padding (`p-3.5 md:p-4.5 lg:p-5`), `space-y-4 lg:space-y-5`. Top `FilterBar` card (`rounded-2xl p-3 px-4`) with: Date Range, Wing/Section (for `AUTH/ADMIN`), Priority, and Scope Toggle (`My Desk` / `My Section` / `Full Office`).
- **Row 1 — 6 KPI Stat Cards (`KpiGrid` `grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5`):**
  1. Pending on Desk (`primary`) + sparkline + delta vs last week
  2. Urgent / Top Priority (`rose`) + sparkline
  3. SLA Overdue / >30 Days (`destructive`) + sparkline
  4. Awaiting Approval (`warning`) + sparkline
  5. Disposed This Month (`success`) + sparkline
  6. Avg. Disposal Time (`info` — e.g., `3.4 Days`) + sparkline
- **Row 2 — Charts (`grid-cols-1 xl:grid-cols-3 gap-4`):**
  - Left (2 cols): **Dak & Nothi Inflow vs. Disposal Trend** (`AreaTrendChart`, height `230px`, 30d/90d/1y tabs, `--chart-1` Inflow, `--chart-2` Disposed).
  - Right (1 col): **Pendency Aging Breakdown** (`DonutBreakdownChart`, height `160px`, center total, buckets: `0–3d`, `4–7d`, `8–15d`, `16–30d`, `>30d`).
- **Row 3 — Bottleneck & Action Panels (`grid-cols-1 xl:grid-cols-3 gap-4`):**
  - Left (1 col): **Section-wise Pending Files** (`BarComparisonChart`, height `240px`, top 6 sections).
  - Right (2 cols): **Oldest Stuck Files & Urgent Queue** (Compact Dashboard Table: Nothi/Dak No in primary blue, Subject, Current Holder Avatar+Designation, Days Stuck badge, Priority Pill, quick `Open` button).

### 6.2 Global Search (`/e-office/search`)
- **Layout:** List Page pattern. Search Hero Card with instant keyword input + Type Filter Pills (`All`, `Dak`, `Nothi`, `Potro`, `Guard File`, `Decision`, `Meeting`) + `AdvancedFilterCard` (Date range, Section, Subject Code, Security Level, Officer/Post, Status).
- **Results:** Unified `DataTable` with Entity Type Badge (`Dak` / `Nothi` / `Potro` / `Guard File`), Reference/22-Digit Number (primary link), Subject, Section/Holder, Date, Status Pill, and `Open` action.

### 6.3 My Desk — 7 Sub-Pages (`DeskQueuePage.tsx`)
All 7 sub-pages share `PageHeader` + `AdvancedFilterCard` (Item Type, Priority, Security, From Office/Officer, Date Range, SLA Status) + `DataTable`.
- **Columns:** Checkbox | Action (`View`, `Quick Forward/Open`) | Ref No (`DAK-...` / `22-digit Nothi`) | Type Pill (`Dak`/`Nothi`/`Potro`/`UO`) | Subject & Sender | From Officer (Avatar + Post) | Received Date & Aging (e.g., `4d` amber / `12d` red) | Priority Pill | Status Pill.
- **Sub-Page Specifics:**
  - **Inbox:** Primary CTA `Register Dak` (if permitted). Row actions: `Open`, `Forward` (modal), overflow `Put in Nothi` / `Park`.
  - **Awaiting My Approval:** Shows Note/Khoshra awaiting signature. Row actions: `Open Workspace`, `Quick Approve/Return` modal.
  - **Returned to Me:** Highlights Return Reason in a subtle inline subtitle under Subject.
  - **My Drafts:** Unsent Note paragraphs and Draft Potros. Row actions: `Resume Editing`, `Delete Draft` (with `ConfirmDialog`).
  - **Sent by Me:** Shows `Current Holder` and `Seen/Unseen` status. Includes **`Pull Back`** action (only enabled if recipient has not acted yet, per D-Nothi rules).
  - **Parked & Follow-up:** Displays `Call-up Date` column; highlights items due today or overdue; action `Unpark to Inbox`.
  - **Delegated / Acting:** Segment filter (`Acting For Others` | `Delegated by Me`) + Primary CTA `Setup Delegation` (opens Delegation Modal).

### 6.4 Dak Management (6 List/Form Pages + `DakDetailPage`)
- **Register Dak (`/e-office/dak/register`):** Full Form Page (`p-4 md:p-6 lg:p-8`) with 2-col main form (`FormSectionCard` steps 1–3) + 1-col Right Summary/Live Diary Preview Card (shows generated Diary No, SLA Deadline, and Acknowledgement Slip preview). Submit options: `Save to Unassigned` or `Save & Forward Immediately`.
- **List Pages (`Unassigned`, `Citizen`, `Official`, `Dak Register`, `Closed`):** Shared `DakListPage` with `PageHeader` (Stat Pills: Total, Urgent, Unassigned; Primary CTA: `+ REGISTER DAK`), `AdvancedFilterCard` (Dak Category, Receipt Medium, Priority, Security, Section, Date Range, Status), and `DataTable`.
  - **Columns:** Checkbox | Action (`View`, `Forward/Assign`) | Diary No (primary link) | Category (`Citizen`/`Official`) | Subject & Sender | Receipt Mode (`Portal`/`Post`/`Email`/`Hand`) | Assigned To (Avatar + Post) | Receipt Date & Aging | Priority | Status.
  - *Citizen Dak* additionally shows Citizen Tracking ID (`TRK-2026-...`) and Portal Feedback status.
- **Dak Detail Page (`/e-office/dak/$dakId`):**
  - Top Action Bar: Back, Diary No, Priority/Security Pills, Primary Actions: `Put in Nothi` (existing or new), `Forward / Mark`, `Mark No-Action / Close`, `Print Ack Slip`.
  - **3 Internal Tabs (Allowed per Rule):**
    1. **Document:** Metadata summary card + Inline PDF/Image Document Viewer (masked with lock banner if `Sealed/Confidential` and user is Registry).
    2. **Linked Nothi:** Shows linked Nothi card (or empty state with `Attach to Existing Nothi` / `Create New Nothi` buttons).
    3. **Movement:** Full `MovementTimeline` from receipt to current desk.

### 6.5 Nothi / File (4 List/Form Pages + `NothiDetailPage` Split-View Workspace)
- **Create Nothi (`/e-office/nothi/create`):** Form Page with live **22-Digit Digital Nothi Number Preview** (`05.00.0000.130.08.0042.26`) updating as Section, Subject Code, and Year are chosen.
- **List Pages (`Running`, `Part & Linked`, `Closed`):** `PageHeader` + `AdvancedFilterCard` (Section, Subject Code, Priority, Security, Aging Bucket, Retention Class) + `DataTable` (Nothi No, Subject, Section, Current Desk Avatar+Post, Total Notes, Aging Days, Priority, Status).
- **Guard File (`/e-office/nothi/guard-files`):** `PageHeader` (Primary CTA `+ UPLOAD GUARD FILE`) + Filter by Category (Act, Rule, Circular, Standing Order) + `DataTable` with Preview Sheet and `Copy Reference` button.
- **★ Nothi Detail Page — Split-View Workspace (`/e-office/nothi/$nothiId`):**
  - **Compact Header Strip:** Back, 22-Digit Nothi No (copyable), Subject, Priority & Security Pills, Current Holder, SLA Countdown, and Action Buttons: `Forward / Send Up`, `Approve / Decide`, `Return`, `Create Draft Potro`, `Park / Call-up`, `Close Nothi`, `Print Note Sheet`.
  - **50/50 Resizable Split-Screen (`grid-cols-1 lg:grid-cols-12 gap-4`):**
    - **Left Pane (6 cols) — Note Sheet (*নোটাংশ*):**
      - Chronological list of **Immutable Numbered Note Paragraphs (`অনুচ্ছেদ ১, ২, ৩...`)**. Each paragraph displays: Paragraph No, Rich Text with clickable `[পতাকা-ক]` Flag chips (clicking opens that exact document in the Right Pane!), Author Name, Designation, Digital/Soft Signature stamp, and Timestamp.
      - Bottom **`NoteComposer`** (visible only if Nothi is on current user's desk): Canned Remarks quick-insert bar (*অনুমোদিত / নথিজাত / মতামত দিন / খসড়া পেশ করুন*), Rich Text editor, `Insert Flag Reference` button, `Save Draft Note`, and `Sign & Forward` button.
    - **Right Pane (6 cols) — Correspondence (*পত্রাংশ*) with 4 Internal Tabs:**
      1. **Correspondence / Potro:** List of linked Daks, Draft Potros, and Issued Potros with assigned Flag labels (`পতাকা-ক`, `পতাকা-খ`) + inline Document Previewer.
      2. **Attachments & Guard Files:** Supporting PDFs/images and pinned Guard Files with `Assign Flag` button.
      3. **Part & Linked Files:** Precedent/reference Nothis linked to this file + `Link Precedent File` modal.
      4. **Movement & Audit:** Full `MovementTimeline` showing exact stay duration at every desk.

### 6.6 Noting & Approval (4 Sub-Pages)
- **Notes Awaiting Decision (`/e-office/noting/awaiting-decision`):** Filtered queue of Nothis requiring a decision at the current officer's step. Clicking opens `NothiDetailPage` focused on the latest Note paragraph.
- **Returned Notes (`/e-office/noting/returned`):** Queue of notes sent back for clarification/revision with return remark column.
- **Approved Decisions (`/e-office/noting/decisions`):** Statutory Decision Register (*ক্রোড়পত্র-৩০*) — searchable `DataTable` of all final decisions (Decision Date, Nothi No, Subject, Decision Summary, Approving Authority, Implementation Status).
- **UO Notes (`/e-office/noting/uo-notes`):** Inter-section Unofficial Notes queue (`Sent` / `Received` segment filter) + Primary CTA `+ NEW UO NOTE`.

### 6.7 Potro & Dispatch (6 List Pages + `PotroEditorPage`)
- **Queue List Pages (`Drafts`, `Awaiting Approval`, `Approved — Awaiting Jari`, `Issued Potro`, `Follow-up / Reminders`):** Shared `PotroListPage` with `PageHeader` (Primary CTA `+ NEW DRAFT POTRO`), `AdvancedFilterCard` (Potro Type, Linked Nothi, Signatory, Date Range, Status), and `DataTable`.
  - *Approved — Awaiting Jari* has prominent **`Issue Potro (পত্রজারি)`** action that opens `PotroJariModal` (generates Smarok No + Dual Date + locks PDF).
  - *Follow-up / Reminders* shows `Expected Reply Date`, `Reminders Sent (Count)`, and `Send Reminder (তাগিদপত্র)` quick action.
- **Potro Editor Workspace (`/e-office/potro/$potroId` or `/e-office/potro/new`):**
  - Left (7 cols): Form fields (Potro Type, Linked Nothi, Subject, Signatory, Recipients To/CC + `RecipientGroupPicker`, Body Rich Editor, Enclosures) + Version History drawer (`v1, v2, v3` diff viewer).
  - Right (5 cols): **Live Official A4 Government Letterhead Preview** showing Bangladesh Govt header, Ministry/Office name, auto-generated Smarok No placeholder, Dual Date (`বঙ্গাব্দ` + `খ্রিস্টাব্দ`), formatted body, Signatory block, and Onulipi (`অনুলিপি`) list.
- **Dispatch Register (`/e-office/potro/dispatch`):** Tracks physical/digital delivery of Issued Potros (Smarok No, Recipient, Channel: `Post` / `Courier` / `Peon Book` / `Email` / `D-Nothi`, Dispatch Date, Tracking/Receipt No, Delivery Status).
- **Templates & Distribution Groups (`/e-office/potro/templates`):** Segment toggle (`Letter Templates` | `Distribution Groups`) with Create/Edit modals.

### 6.8 Orders & Circulars (5 Sub-Pages — `OrdersCircularsPage.tsx`)
- Renders issued Potros filtered by type: **Office Orders**, **Circulars**, **Office Memorandum**, **Notifications / Gazette**, **DO Letters**.
- Includes **Read-Receipt Tracker** column (e.g., `18 / 24 Officers Read`) with a `DetailSheet` showing who has read/acknowledged the order and a `Mark as Read` button for recipients.

### 6.9 Meetings (4 Sub-Pages + `MeetingDetailPage` + `ActionPointsPage`)
- **Upcoming / Notices / Draft Minutes / Approved Minutes:** `PageHeader` (Primary CTA `+ SCHEDULE MEETING`), `DataTable` (Meeting Title, Date & Time, Chair, Venue/Link, Linked Nothi, Notice Smarok No, Status).
- **Meeting Detail Page (`/e-office/meetings/$meetingId`) — 4 Internal Tabs:**
  1. **Agenda:** Ordered agenda items linked to Nothis.
  2. **Papers:** Working papers & presentations attached.
  3. **Minutes:** Attendance checklist + Minutes editor (`Issue Minutes via Potrojari` button).
  4. **Action Points:** Decisions assigned to officers with deadlines and status updates.
- **Action Points Tracker (`/e-office/meetings/action-points`):** Cross-meeting `DataTable` of all assigned decisions (Meeting, Decision, Responsible Officer, Deadline, Status, Remarks).

### 6.10 Document Library (5 Sub-Pages — `DocumentLibraryPage.tsx`)
- Covers **Acts, Rules & Policies**, **Circulars & Guidelines**, **Forms & Formats**, **Shared Folders**, **My Documents**.
- `PageHeader` (Primary CTA `+ UPLOAD DOCUMENT`), `AdvancedFilterCard` (Category, Year, Tags, Section), `DataTable` with inline Preview `DetailSheet` and `Pin to Guard File` action.

### 6.11 Records & Archive (5 Sub-Pages)
- **Retention Categories (`/e-office/archive/retention`):** Closed Nothis awaiting ক/খ/গ/ঘ classification; inline `Classify & Archive` modal.
- **Due for Review / Disposal (`/e-office/archive/review-disposal`):** Archived Nothis whose retention period has expired; actions: `Extend Retention` or `Propose Destruction`.
- **Archive Register (`/e-office/archive/register`):** Searchable register of all archived files with Record Room Location (`Room > Almirah > Shelf > Bundle`).
- **Destruction / Weeding (`/e-office/archive/destruction`):** Statutory *ক্রোড়পত্র-১২* register showing 2-stage approval status (`Approver 1` + `Approver 2`) and printable **Destruction Certificate**.
- **Physical Records (`/e-office/archive/physical`):** Tracks hardcopy file locations and **Peon Book** handoff logs.

### 6.12 Reports & Monitoring (6 Sub-Pages — `ReportAnalyticsPage.tsx`)
Each report page features: `PageHeader` (Export Excel / Print / PDF buttons), `AdvancedFilterCard` (Date Range, Wing/Section, Officer, Priority, Category), 4 summary `KpiStatCard`s, 1–2 `ChartCard`s, and a detailed `DataTable`.
1. **Pendency Report:** Includes one-click **`>30 Days Overdue (ক্রোড়পত্র-২৯)`** preset toggle, aging buckets chart, section/officer breakdown.
2. **Disposal Report:** Disposed count, disposal rate %, average & median disposal days by section.
3. **Dak Report:** Received vs. Assigned vs. Closed, Citizen vs. Official Dak ratio, medium breakdown.
4. **Nothi Movement Report:** Average stay duration per desk/designation, bottleneck stage chart.
5. **Potrojari Report:** Issued Potros by type, section, and signatory; reply compliance rate.
6. **Officer & Section Performance:** Leaderboard/scorecard table (Disposed, Pending, Avg Days, Urgent/VIP Pending).

### 6.13 Settings & Admin (8 Sub-Pages)
1. **Office & Organogram:** Interactive Tree/Table of Ministry → Directorate → Wing → Section with 22-digit code segment inputs.
2. **Users & Designations:** Employee-to-Post mapping table + **Transfer / Additional Charge** modal (transfers pending queue to the Post, not the person).
3. **Roles & Permissions:** Interactive Checkbox Matrix (6 Roles × 12 Feature Permissions).
4. **Workflow & Remarks Setup:** Configure Channel of Submission templates, SLA days per Priority, and Canned Remarks list.
5. **Numbering Setup:** Configure 8-segment 22-Digit Nothi Number format and Smarok Number prefix/counter with live preview.
6. **Letterhead, Seal & Signature:** Upload Office Crest, configure Bangla/English letterhead headers, manage Officer Seal & Soft Signature images.
7. **D-Nothi Integration (Mock Console):** Toggle Integration Mode (`Integrate-and-Extend` vs. `Standalone`), Mock API Endpoint/Client Key config, Test Connection button, and Sync Activity Log (Dak Push / Status Pull / Feedback).
8. **Audit Log:** Immutable `DataTable` of every action in the system (Timestamp, User & Post, Action Type, Entity Ref, IP/Session, Old → New Summary) — read-only, exportable.

---

## 7. Complete Form & Field Specification (Every Form in e-Office)

All forms strictly use `FormSectionCard`, `FormField` (`h-10 rounded-xl bg-muted/20 text-xs font-bold`), Zod validation, and `FormActionBar`.

### Form 1: Register Dak (`/e-office/dak/register`)
- **Section 1 — Dak Source & Metadata (2-col)**
  | Field Label (EN / বাংলা) | Key | Component | Required | Validation / Options |
  | :--- | :--- | :--- | :--- | :--- |
  | Dak Category (*ডাকের ধরন*) | `category` | `FormRadioGroup` | Yes | `OFFICIAL` (দাপ্তরিক) / `CITIZEN` (নাগরিক) |
  | Receipt Medium (*প্রাপ্তির মাধ্যম*) | `receiptMode` | `FormSelect` | Yes | `HAND` (হাতে), `POST` (ডাক), `COURIER` (কুরিয়ার), `EMAIL` (ই-মেইল), `PORTAL` (নাগরিক পোর্টাল), `D_NOTHI` (ডি-নথি) |
  | Receipt Date (*প্রাপ্তির তারিখ*) | `receivedDate` | `FormDateField` | Yes | Default: Today; shows Bangla date preview |
  | Sender Name (*প্রেরকের নাম*) | `senderName` | `FormInput` | Yes | Min 2 chars |
  | Sender Organization / Address (*প্রেরক অফিস/ঠিকানা*) | `senderOrg` | `FormInput` | Yes | Text |
  | Sender Mobile / Email (*মোবাইল / ই-মেইল*) | `senderContact` | `FormInput` | Conditional | Required if `category === 'CITIZEN'` (for tracking SMS/Email) |
  | Original Letter Ref No (*মূল পত্রের স্মারক নং*) | `originalRefNo` | `FormInput` | No | Optional for Citizen applications |
  | Original Letter Date (*মূল পত্রের তারিখ*) | `originalDate` | `FormDateField` | No | Must be `<= receivedDate` |
- **Section 2 — Subject, Classification & Routing (2-col)**
  | Field Label (EN / বাংলা) | Key | Component | Required | Validation / Options |
  | :--- | :--- | :--- | :--- | :--- |
  | Subject (*বিষয়*) | `subject` | `FormTextarea` | Yes | Full width (`colSpan={2}`), min 5 chars |
  | Priority (*অগ্রাধিকার*) | `priority` | `FormSelect` | Yes | `ORDINARY`, `URGENT`, `IMMEDIATE`, `TOP_PRIORITY`, `REMINDER` |
  | Security Level (*গোপনীয়তা*) | `securityLevel` | `FormSelect` | Yes | `ORDINARY`, `RESTRICTED`, `CONFIDENTIAL`, `SECRET`, `TOP_SECRET`, `SPECIAL_SECRET` |
  | Sealed / By-Name Envelope (*বন্ধ খাম*) | `isSealed` | `Switch` | No | Masks attachment for Registry when `true` |
  | Target Section (*সংশ্লিষ্ট শাখা*) | `targetSectionId` | `FormSearchableSelect` | No | Optional if leaving in Unassigned Queue |
  | Assign To Officer / Post (*প্রাপক কর্মকর্তা*) | `assignedPostId` | `FormSearchableSelect` | No | Filtered by `targetSectionId` |
  | Copy To (CC) (*অনুলিপি*) | `ccPostIds` | `FormMultiSelect` | No | Multiple posts |
  | Due / SLA Date (*নিষ্পত্তির শেষ তারিখ*) | `dueDate` | `FormDateField` | Yes | Auto-calculated from `priority`, editable |
- **Section 3 — Scanned Document & Attachments**
  | Field Label | Key | Component | Required | Validation / Options |
  | :--- | :--- | :--- | :--- | :--- |
  | Primary Scanned Copy (*মূল পত্রের স্ক্যান কপি*) | `primaryFile` | `FormFileUpload` | Yes | PDF/JPG/PNG, max 10MB (mock preview) |
  | Supporting Enclosures (*সংযুক্তি*) | `enclosures` | `FormFileUpload` | No | Multiple files |
  | Registry Remarks (*মন্তব্য*) | `remarks` | `FormTextarea` | No | Short note for receiving desk |

### Form 2: Dak Forward / Assign Modal (`DakForwardModal.tsx`)
| Field Label | Key | Component | Required | Options / Rules |
| :--- | :--- | :--- | :--- | :--- |
| Forward To (Officer / Post) | `toPostId` | `FormSearchableSelect` | Yes | Active posts from Organogram |
| Copy To (CC) | `ccPostIds` | `FormMultiSelect` | No | Optional multiple posts |
| Priority Override | `priority` | `FormSelect` | Yes | Pre-filled from Dak |
| Action Instruction (*নির্দেশনা*) | `instruction` | `FormTextarea` | Yes | Quick-pick chips: *"বিধি মোতাবেক ব্যবস্থা নিন"*, *"নথিতে উপস্থাপন করুন"*, *"মতামত দিন"* |

### Form 3: Create Nothi (`/e-office/nothi/create`)
| Field Label (EN / বাংলা) | Key | Component | Required | Options / Rules |
| :--- | :--- | :--- | :--- | :--- |
| Nothi Type (*নথির ধরন*) | `nothiType` | `FormRadioGroup` | Yes | `MAIN` (মূল নথি) / `PART` (পার্ট ফাইল) |
| Parent Nothi (if Part File) | `parentNothiId` | `FormSearchableSelect` | Conditional | Required if `nothiType === 'PART'` |
| Section (*শাখা*) | `sectionId` | `FormSearchableSelect` | Yes | Populates 3-digit Section Code in 22-digit No |
| Subject Classification (*বিষয়ভিত্তিক কোড*) | `subjectCode` | `FormSearchableSelect` | Yes | Secretariat Instructions 2-digit codes (e.g., `04` Litigation, `07` Procurement, `08` Leave, `13` Pension, `20` Budget) |
| Nothi Subject (*নথির বিষয়*) | `subject` | `FormInput` | Yes | Full width, min 5 chars |
| Priority (*অগ্রাধিকার*) | `priority` | `FormSelect` | Yes | 5-tier priority |
| Security Level (*গোপনীয়তা*) | `securityLevel` | `FormSelect` | Yes | 6-tier security |
| Approval Chain Template (*অনুমোদন ধাপ*) | `workflowTemplateId` | `FormSelect` | No | Pre-loads standard Channel of Submission |
| Link Initial Dak (*সংশ্লিষ্ট ডাক*) | `linkedDakIds` | `FormMultiSelect` | No | Optional — supports self-initiated Nothi without Dak |
| Link Precedent / Guard Files | `guardFileIds` | `FormMultiSelect` | No | Optional |

### Form 4: Note Composer & Decision Modal (`NoteComposer.tsx` & `NothiActionModal.tsx`)
| Field Label | Key | Component | Required | Options / Rules |
| :--- | :--- | :--- | :--- | :--- |
| Canned Remark Quick-Insert | — | Chip Buttons | No | Inserts standard Bangla/English official remark |
| Note Content (*অনুচ্ছেদের বিবরণ*) | `content` | Rich Text Editor | Yes | Min 5 chars; supports `[পতাকা-ক]` flag chip insertion |
| Referenced Flags (*সংযুক্ত পতাকা*) | `flagRefs` | Multi-tag picker | No | Links to right-pane Correspondence/Guard File |
| Action Type | `action` | `FormRadioGroup` | Yes | `FORWARD` (প্রেরণ), `APPROVE` (অনুমোদন), `REJECT` (নামঞ্জুর), `RETURN` (ফেরত) |
| Next Officer / Post | `toPostId` | `FormSearchableSelect` | Conditional | Required for `FORWARD` / `RETURN` |
| Decision Reason (*সিদ্ধান্তের কারণ*) | `decisionReason` | `FormTextarea` | Conditional | **Mandatory** for `APPROVE`, `REJECT`, `RETURN` |

### Form 5: Draft Potro Editor (`/e-office/potro/new` & `$potroId`)
| Field Label | Key | Component | Required | Options / Rules |
| :--- | :--- | :--- | :--- | :--- |
| Linked Nothi (*সংশ্লিষ্ট নথি*) | `nothiId` | `FormSearchableSelect` | Yes | Inherits base 22-digit Nothi No |
| Potro Type (*পত্রের ধরন*) | `potroType` | `FormSelect` | Yes | All 10 Secretariat Instructions types |
| Template (*টেমপ্লেট*) | `templateId` | `FormSelect` | No | Pre-fills body & letterhead layout |
| Language (*ভাষা*) | `language` | `FormRadioGroup` | Yes | `bn` (বাংলা) / `en` (English) |
| Subject (*বিষয়*) | `subject` | `FormInput` | Yes | Full width |
| Reference (*সূত্র*) | `referenceText` | `FormInput` | No | Optional prior memo reference |
| Primary Recipients — To (*প্রাপক*) | `recipientsTo` | Tag/Group Picker | Yes | Individual + reusable Distribution Groups |
| Copy Recipients — CC (*অনুলিপি*) | `recipientsCc` | Tag/Group Picker | No | Individual + Distribution Groups |
| Letter Body (*পত্রের মূল অংশ*) | `bodyHtml` | Rich Text Editor | Yes | Syncs live to Right A4 Preview |
| Signatory (*স্বাক্ষরকারী কর্মকর্তা*) | `signatoryPostId` | `FormSearchableSelect` | Yes | Displays name, post, seal & signature in preview |
| Enclosures (*সংযুক্তি*) | `attachmentIds` | `FormMultiSelect` | No | Pick from Nothi attachments or upload new |
| Expected Reply Date (*জবাবের শেষ তারিখ*) | `expectedReplyDate` | `FormDateField` | No | Automatically queues in Follow-up / Reminders |

### Form 6: Potro Jari (Issue) & Dispatch Modals
- **Potro Jari Modal:** Displays auto-generated **Smarok Number** (editable only by authorized role), **Issue Date (Gregorian + Bangla Date)**, **Apply Soft Signature & Office Seal** toggle, and **Auto-Create Dispatch Entries** checkbox.
- **Dispatch Modal:** Fields: `dispatchChannel` (`POST`, `COURIER`, `PEON_BOOK`, `EMAIL`, `D_NOTHI`), `dispatchDate`, `trackingOrPeonNo`, `recipientConfirmed` (checkbox), `remarks`.

### Form 7: Guard File, UO Note, Meeting, Archive, Delegation & Settings Forms
| Form | Exact Fields (Required marked with `*`) |
| :--- | :--- |
| **Upload Guard File** | `title*`, `category*` (`ACT`, `RULE`, `POLICY`, `CIRCULAR`, `STANDING_ORDER`), `referenceNo*`, `issueDate*`, `issuingAuthority*`, `sectionId`, `tags`, `file*` (PDF). |
| **Create UO Note** | `subject*`, `fromSectionId*` (auto), `toSectionId*`, `toPostId*`, `linkedNothiId`, `priority*`, `queryText*`, `attachments`. |
| **Schedule Meeting** | `title*`, `meetingDate*`, `startTime*`, `endTime*`, `venueOrLink*`, `chairPostId*`, `linkedNothiId`, `attendeePostIds*` (MultiSelect), `agendaItems*` (dynamic list). |
| **Add Action Point** | `meetingId*`, `decisionText*`, `responsiblePostId*`, `deadline*`, `priority*`, `status*` (`PENDING`, `IN_PROGRESS`, `COMPLETED`, `OVERDUE`). |
| **Classify & Archive Nothi** | `nothiId*`, `retentionClass*` (`CLASS_A` Permanent / `CLASS_B` 12y / `CLASS_C` 5y / `CLASS_D` 3y), `disposalReviewDate` (auto-calculated), `recordRoom*`, `almirahNo*`, `shelfNo*`, `bundleNo*`, `closingRemarks*`. |
| **Destruction Proposal** | `archivedNothiIds*`, `proposalReason*`, `committeeApprover1PostId*`, `committeeApprover2PostId*` (must differ from Approver 1), `proposedDate*`. |
| **Delegation / Additional Charge** | `type*` (`DELEGATION` / `ADDITIONAL_CHARGE`), `fromPostId*`, `toUserId*`, `startDate*`, `endDate*`, `scope*` (`FULL` / `VIEW_AND_NOTE` / `APPROVAL_EXCLUDED`), `orderRefNo`, `reason*`. |
| **Settings — 22-Digit Numbering** | `ministryCode*` (2d), `directorateCode*` (2d), `geoCode*` (4d), `subOfficeCode*` (3d), `defaultFiscalOrCalendarYear*` (2d), `serialPadding*` (4d), `livePreview` (read-only). |

---

## 8. Core TypeScript Interfaces & Stateful Mock Service Contract

Antigravity must place these interfaces in `src/modules/e-office/types/` and drive all mock data and UI components strictly through them.

```typescript
export type EOfficeRole =
  | 'ADMIN'
  | 'REG'
  | 'DA'
  | 'SO'
  | 'AUTH'
  | 'AUD';

export type PriorityLevel = 'TOP_PRIORITY' | 'IMMEDIATE' | 'URGENT' | 'REMINDER' | 'ORDINARY';
export type SecurityLevel = 'ORDINARY' | 'RESTRICTED' | 'CONFIDENTIAL' | 'SECRET' | 'TOP_SECRET' | 'SPECIAL_SECRET';
export type RetentionClass = 'CLASS_A' | 'CLASS_B' | 'CLASS_C' | 'CLASS_D';
export type PotroType =
  | 'OFFICIAL_LETTER' | 'OFFICE_MEMO' | 'OFFICE_ORDER' | 'CIRCULAR'
  | 'NOTIFICATION' | 'DO_LETTER' | 'UO_NOTE' | 'PUBLIC_NOTICE' | 'SUMMARY' | 'REMINDER';

export interface PostHolder {
  userId: string;
  postId: string;
  nameBn: string;
  nameEn: string;
  designationBn: string;
  designationEn: string;
  sectionId: string;
  sectionName: string;
  avatarUrl?: string;
  role: EOfficeRole;
}

export interface DakItem {
  id: string;
  diaryNo: string;                 // e.g. "DAK-2026-00142"
  trackingNo?: string;             // For Citizen Dak: "TRK-2026-88421"
  category: 'OFFICIAL' | 'CITIZEN';
  receiptMode: 'HAND' | 'POST' | 'COURIER' | 'EMAIL' | 'PORTAL' | 'D_NOTHI';
  receivedDate: string;            // ISO string
  senderName: string;
  senderOrg: string;
  senderContact?: string;
  originalRefNo?: string;
  subject: string;
  priority: PriorityLevel;
  securityLevel: SecurityLevel;
  isSealed: boolean;
  status: 'UNASSIGNED' | 'IN_PROGRESS' | 'IN_NOTHI' | 'CLOSED' | 'NO_ACTION';
  assignedPostId?: string;
  ccPostIds: string[];
  linkedNothiId?: string;
  dueDate: string;
  attachments: AttachmentFile[];
  movements: MovementLog[];
}

export interface NoteParagraph {
  id: string;
  paragraphNo: number;             // Auto-incremented: 1, 2, 3...
  contentHtml: string;
  flagRefs: string[];              // e.g. ["পতাকা-ক"]
  authorPostId: string;
  authorName: string;
  authorDesignation: string;
  createdAt: string;
  status: 'DRAFT' | 'SIGNED';      // SIGNED paragraphs are strictly immutable
  decision?: 'APPROVED' | 'REJECTED' | 'RETURNED' | 'FORWARDED';
  decisionReason?: string;
}

export interface NothiItem {
  id: string;
  nothiNo: string;                 // 22-digit: "05.00.0000.130.08.0042.26"
  nothiType: 'MAIN' | 'PART';
  parentNothiId?: string;
  linkedNothiIds: string[];
  subject: string;
  sectionId: string;
  subjectCode: string;
  priority: PriorityLevel;
  securityLevel: SecurityLevel;
  status: 'RUNNING' | 'AWAITING_APPROVAL' | 'RETURNED' | 'PARKED' | 'CLOSED' | 'ARCHIVED';
  currentHolderPostId: string;
  createdByPostId: string;
  createdAt: string;
  lastMovedAt: string;
  callUpDate?: string;
  retentionClass?: RetentionClass;
  notes: NoteParagraph[];
  linkedDakIds: string[];
  potroIds: string[];
  guardFileIds: string[];
  flags: { label: string; targetType: 'DAK' | 'POTRO' | 'ATTACHMENT' | 'GUARD'; targetId: string }[];
  movements: MovementLog[];
}
```

### Mock Service Layer Contract (`src/modules/e-office/services/`)
- `mockDb.ts` initializes realistic Bangladesh government seed data (e.g., *জনপ্রশাসন মন্ত্রণালয় / Ministry of Public Administration* sample organogram, 15 Daks, 12 Nothis with multi-step Bangla & English Note paragraphs, 10 Potros across all stages, 5 Guard Files, 4 Meetings, 6 Archived Files, 30 Audit Logs) into `localStorage` under key `pakiza_gov360_eoffice_v1`.
- Every service (`dakService`, `nothiService`, `potroService`, etc.) returns `Promise<T>` with a `120ms` simulated delay, automatically appends immutable `MovementLog` and `AuditLog` entries on every state change, and triggers TanStack Query invalidation so **Sidebar count badges update instantaneously**.
- Includes `resetMockDb()` accessible from User Profile Menu so Tahmid can reset demo data anytime during client presentations.

---

## 9. Updated Phased Execution Plan (20 Focused Phases — Build-Tracked)

> **Locked Project Facts:**
> - **React:** `19.3.1` (`react`, `react-dom`) with `@types/react` `19.3.4`, `@types/react-dom` `19.3.0`.
> - **Folder Standard:** v2 Feature/Module-Based Architecture with **all 10 ERP modules** scaffolded in `src/modules/`.
> - **Official Emblem Asset:** `/images/bangladesh-gov-logo.png` (copied from `Master_Referance/Bangladesh_gov_logo.png`) — used in Login, Sidebar Header, Favicon, A4 Potro Letterheads, Ack Slips, and Certificates.
> - **Navigation Rule:** **NO `Global Search` item in Sidebar** (search lives in Topbar `⌘K`). Sidebar width is `w-[260px]` at `14px` root.
> - **View UX Rule:** **All view/preview actions across registers, lists, queues, and dashboard tables open in a centered `ViewModal` first** (never abruptly navigate away). Full workspace navigation lives as a clear secondary action button inside the modal.

| Phase | Status | Exact Scope (Small, Safe & Focused) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **Phase 0: Foundation & Structure** | **DONE** | Vite 7 + React `19.3.1` + TS strict + Tailwind 4 + OKLCH tokens (`--violet`, `--rose`, `14px` root, Inter + Hind Siliguri). Full v2 folder structure for all 10 modules + `FOLDER-STRUCTURE.md`. | `npm run build` green, `0` vulnerabilities. |
| **Phase 1: Auth, Module Portal & App Shell** | **DONE** | Animated Bangladesh-Gov **LoginPage** (`#006A4E` bottle green + crimson accents + solid white Sign In button + 60fps liquid wave + BD Gov logo), fresh minimal **ModuleSelectionPage** (standard readable sizes), `AppSidebar` (`w-[260px]`, 2-level, light-blue active pill, amber badges, no Global Search menu), `MobileSidebarDrawer`, and `AppTopbar` (`⌘K` search, `EN/বাং`, `RoleSwitcher`, `ModuleLauncher`, Dark Mode, Notifications, Profile with Reset Demo Data). | Full `Login → Module Portal → e-Office Shell → Logout` flow verified. |
| **Phase 2: Dashboard & Chart Primitives** | **DONE** | `recharts`, `KpiGrid`, `KpiStatCard` (6 sparkline KPIs), `ChartCard`, `AreaTrendChart` (`30d/90d/1y`), `DonutBreakdownChart`, `BarComparisonChart`, `PriorityBadge`, role-aware `dashboardMock.ts`, and complete `DashboardPage`. | All 6 KPI cards, 3 charts, filters, scope toggle, and Stuck Files table working in EN/বাং & Dark Mode. |
| **Phase 3: Shared Display & Feedback UI** | **DONE** | `PageHeader` (Breadcrumb + Stat Pills + Solid Primary CTA), `StatusPill`, `SecurityBadge`, `EmptyState`, `TableSkeleton`, `ConfirmDialog`, `DetailSheet`, `MovementTimeline`. | Screenshot-Final check on spacing, colors, light/dark mode. |
| **Phase 4: Shared `DataTable` & `AdvancedFilterCard`** | **DONE** | Collapsible `AdvancedFilterCard` (3px top gradient, 4-col grid) + full `DataTable` (sort arrows, search, column visibility, CSV/Excel/Print toolbar, sticky columns, `even:bg-muted/25`, 2 light-blue row action buttons + overflow menu, pagination). | Test sort, filter, search, hide columns, select rows, export. |
| **Phase 5: Shared Form Suite** | **DONE** | `FormSectionCard` (numbered header + 2px gradient strip), `FormInput`, `FormTextarea`, `FormSelect`, `FormSearchableSelect`, `FormMultiSelect`, `FormDateField` (w/ Bangla date helper), `FormRadioGroup`, `FormFileUpload`, `FormActionBar`. | Visual & validation check (focus rings, error text, rounded-xl). |
| **Phase 6: Types, Constants, Utils & Permissions** | **DONE** | `banglaDate.ts`, `banglaDigits.ts`, `nothiNumberGenerator.ts` (22-digit + Part File + Smarok), `slaCalculator.ts`, `eOfficeConstants.ts`, ALL TS interfaces (Sec. 8 + 12), and `roleMatrix.ts` (6×12 matrix from Sec. 11). | Zero TS errors + unit sanity check on 22-digit & Bangla date output. |
| **Phase 7: Stateful Mock DB & Services** | **DONE** | Realistic BD govt seed data (`mockOrganogram`, `mockDaks`, `mockNothis`, `mockPotros`, `mockMeetings`, `mockArchive`, `mockAuditLogs`), `localStorage` `mockDb.ts` (w/ reset), and async `services/` (`120ms` delay + auto `MovementLog` & `AuditLog` + live sidebar badge counts). | Reload persistence + Reset Demo Data + live badge updates verified. |
| **Phase 8: My Desk (7 Queues)** | **DONE** | `DeskQueuePage` covering all 7 routes (`Inbox`, `Awaiting Approval`, `Returned`, `Drafts`, `Sent` w/ Pull Back guardrail, `Parked` w/ Call-up & Unpark, `Delegated / Acting` + Setup Delegation modal). | Switch all 6 roles and verify queue filtering & Pull Back guard. |
| **Phase 9: Dak Registration & List Queues** | **DONE** | `RegisterDakPage` (3-step `FormSectionCard` + right live Diary No / SLA / Ack Slip preview) + `DakListPage` (5 routes: `Unassigned`, `Citizen`, `Official`, `Dak Register`, `Closed`). | Register Dak → appears in Unassigned → filter & search works. |
| **Phase 10: Dak Detail & Public `/dak-track`** | **DONE** | `DakDetailPage` (3 tabs: Document w/ Sealed Dak mask, Linked Nothi, Movement Timeline), `DakForwardModal`, `PutInNothiModal`, `DakAckSlipModal` (w/ BD Gov logo), and public `/dak-track` lookup page. | Full flow: Register → Forward → Mask check as `REG` → Track publicly. |
| **Phase 11: Nothi Creation, Lists & Guard Files** | **DONE** | `CreateNothiPage` (live 22-digit preview + Part File support), `NothiListPage` (`Running`, `Part & Linked`, `Closed`), and `GuardFilePage` (upload modal + preview sheet + copy reference). | Create Main + Part File and verify numbering & list filters. |
| **Phase 12: Nothi Split-View Workspace** | **DONE** | **`NothiDetailPage`** (50/50 split-view: Left `নোটাংশ` immutable numbered paragraphs + Canned Remarks + Flag chips + `NoteComposer`; Right `পত্রাংশ` 4 tabs: Correspondence, Attachments/Guard Files, Linked Files, Movement Timeline) + `FlagManagerModal` + `NothiActionModal` (Forward/Approve/Reject/Return/Park/Close w/ self-approval & Close guardrails). | Write Note #1 w/ `[পতাকা-ক]` → Forward to SO → Switch to SO → Approve & Sign Note #2. |
| **Phase 13: Noting & Approval Queues** | **DONE** | All 4 Noting routes: `Notes Awaiting Decision`, `Returned Notes`, `Approved Decisions` (*ক্রোড়পত্র-৩০*), and `UO Notes` (Sent/Received + Create UO Note modal). | Verify self-approval block & Decision Register entry after approval. |
| **Phase 14: Potro Queues & Live A4 Editor** | **DONE** | `PotroListPage` (5 queues: `Drafts`, `Awaiting Approval`, `Awaiting Jari`, `Issued`, `Follow-up/Reminders`) + **`PotroEditorPage`** (left rich form + right live A4 BD Govt Letterhead w/ BD Gov Logo + Dual Date + Smarok preview + Version History) + `RecipientGroupPicker`. | Draft Potro from Nothi → live A4 preview updates instantly. |
| **Phase 15: Potro Jari, Dispatch & Orders** | **DONE** | `PotroJariModal` (Smarok No + Dual Date + auto-dispatch), `DispatchRegisterPage`, `PotroTemplatesPage`, and `OrdersCircularsPage` (5 types + Read-Receipt tracker & `Mark as Read`). | Issue Potro → Print A4 → Log Dispatch → Acknowledge Order receipt. |
| **Phase 16: Meetings & Document Library** | **DONE** | `MeetingsListPage` (4 routes), `MeetingDetailPage` (4 tabs: Agenda, Papers, Minutes w/ Issue via Potrojari, Action Points), `ActionPointsPage`, and `DocumentLibraryPage` (5 sections + Pin to Guard File). | Schedule meeting → Draft & issue minutes → Complete action point. |
| **Phase 17: Records & Archive (5 Routes)** | **DONE** | `RetentionQueuePage` (ক/খ/গ/ঘ classification), `ReviewDisposalPage`, `ArchiveRegisterPage` (Room/Almirah/Shelf/Bundle), `DestructionPage` (*ক্রোড়পত্র-১২* w/ 2-person approval & printable Certificate), and `PhysicalRecordsPage` (Peon Book log). | Close Nothi → Classify → Propose & Dual-Approve Destruction Certificate. |
| **Phase 18: Reports & Monitoring (6 Routes)** | **DONE** | Reusable `ReportAnalyticsPage` (4 KPIs + Charts + Exportable DataTable) for all 6 reports (`Pendency` w/ *ক্রোড়পত্র-২৯* `>30d` preset, `Disposal`, `Dak`, `Movement`, `Potrojari`, `Performance`). | Every report renders, filters, and exports CSV/Print cleanly. |
| **Phase 19: Settings & Admin (8 Routes)** | **DONE** | `OrganogramPage`, `UsersDesignationsPage` (Transfer/Additional Charge modal), `RolesPermissionsPage` (6×12 matrix), `WorkflowSetupPage` (SLA + Canned Remarks), `NumberingSetupPage` (live 22-digit preview), `LetterheadSealPage`, `DNothiIntegrationPage` (mock sync console), and read-only `AuditLogPage`. | Edit numbering/remarks & verify Audit Log records every change. |
| **Phase 20: Final QA, A11y & Polish** | **DONE** | Full Dark Mode sweep, EN/বাং completeness check, `< 1024px` mobile drawer test, keyboard focus/ARIA labels, empty/error states, `manualChunks` code splitting, and clean `npm run build`. | 64/64 sidebar routes verified — 0 missing, 0 TS/build errors. |

---

## 10. End-to-End State Machine & Status Transition Matrix

All state transitions execute strictly inside `src/modules/e-office/services/` and **must** append an immutable `MovementLog` + `AuditLog` entry atomically.

### 10.1 Dak Lifecycle (`DakItem.status`)

| From Status | Action | To Status | Allowed Roles | Guard Rule |
| :--- | :--- | :--- | :--- | :--- |
| *(new)* | `REGISTER` | `UNASSIGNED` | `REG, DA, ADMIN` | Valid Zod schema + primary scan attached |
| *(new)* | `REGISTER_AND_FORWARD` | `IN_PROGRESS` | `REG, DA, ADMIN` | `assignedPostId` required |
| `UNASSIGNED` | `ASSIGN_FORWARD` | `IN_PROGRESS` | `REG, SO, ADMIN` | `toPostId` required |
| `IN_PROGRESS` | `FORWARD` | `IN_PROGRESS` | Current holder (`REG, DA, SO, AUTH`) | `toPostId !== currentHolderPostId` |
| `IN_PROGRESS` | `PUT_IN_NOTHI` | `IN_NOTHI` | `DA, SO, AUTH` | Linked to existing or newly created Nothi |
| `IN_PROGRESS` | `MARK_NO_ACTION` | `NO_ACTION` | `SO, AUTH, ADMIN` | Remark mandatory |
| `IN_PROGRESS` / `IN_NOTHI` | `CLOSE` | `CLOSED` | `SO, AUTH` | Only after reply Potro issued or No-Action reason given |
| `CLOSED` / `NO_ACTION` | `REOPEN` | `IN_PROGRESS` | `AUTH, ADMIN` | Reopen justification mandatory |

### 10.2 Nothi Lifecycle (`NothiItem.status`)

| From Status | Action | To Status | Allowed Roles | Guard Rule |
| :--- | :--- | :--- | :--- | :--- |
| *(new)* | `CREATE` | `RUNNING` | `DA, SO, ADMIN` | Auto-generates unique 22-digit Nothi No |
| `RUNNING` / `RETURNED` | `SIGN_AND_FORWARD` | `RUNNING` or `AWAITING_APPROVAL` | Current holder | Signed note paragraph added; marked `AWAITING_APPROVAL` when sent to `AUTH`/`SO` step |
| `AWAITING_APPROVAL` | `APPROVE` | `RUNNING` | `SO, AUTH` | **Cannot self-approve** own note paragraph; `decisionReason` mandatory |
| `AWAITING_APPROVAL` | `REJECT` | `RETURNED` | `SO, AUTH` | `decisionReason` mandatory; returns to sender |
| `RUNNING` / `AWAITING_APPROVAL` | `RETURN` | `RETURNED` | `SO, AUTH` | `decisionReason` mandatory |
| `RUNNING` / `AWAITING_APPROVAL` | `PULL_BACK` | `RUNNING` | Previous sender | **Only if** recipient has not yet seen/acted (`lastMovedAt` unchanged & no newer note) |
| `RUNNING` / `RETURNED` | `PARK` | `PARKED` | Current holder | `callUpDate` required (`>= today`) |
| `PARKED` | `UNPARK` | `RUNNING` | Current holder / `SO` / `AUTH` | Returns to Inbox |
| `RUNNING` | `CLOSE_NOTHI` | `CLOSED` | `SO, AUTH` | Blocked if any **DRAFT unsigned note** or **DRAFT/AWAITING_APPROVAL Potro** exists inside |
| `CLOSED` | `CLASSIFY_ARCHIVE` | `ARCHIVED` | `DA, SO, ADMIN` | Requires `retentionClass` (`ক/খ/গ/ঘ`) + physical Room/Almirah/Shelf/Bundle |
| `CLOSED` / `ARCHIVED` | `REOPEN` | `RUNNING` | `AUTH, ADMIN` | Reopen reason mandatory + Audit logged |

### 10.3 Potro Lifecycle (`PotroItem.status`)

| From Status | Action | To Status | Allowed Roles | Guard Rule |
| :--- | :--- | :--- | :--- | :--- |
| *(new)* | `SAVE_DRAFT` | `DRAFT` | `DA, SO, AUTH` | Linked `nothiId` required; version `v1` created |
| `DRAFT` / `RETURNED` | `SUBMIT_FOR_APPROVAL` | `AWAITING_APPROVAL` | `DA, SO` | At least 1 `To` recipient & non-empty body |
| `AWAITING_APPROVAL` | `APPROVE_DRAFT` | `APPROVED_AWAITING_JARI` | `SO, AUTH` | Signatory selected; locks body revision |
| `AWAITING_APPROVAL` | `RETURN_DRAFT` | `RETURNED` | `SO, AUTH` | Remark mandatory; increments draft version on next edit |
| `APPROVED_AWAITING_JARI` | `ISSUE_JARI` | `ISSUED` | `DA, SO, REG` | Generates unique **Smarok No**, Dual Date (`বঙ্গাব্দ + খ্রিস্টাব্দ`), locks immutable output, auto-creates Dispatch rows |
| `ISSUED` | `LOG_DISPATCH` | `ISSUED` (`dispatchStatus = DISPATCHED`) | `REG, DA, SO` | Channel + Date required; Tracking/Peon No required for Post/Courier/Peon Book |

---

## 11. Role × Feature Permission Matrix (6 Roles × 12 Permissions)

| # | Permission Key | `ADMIN` | `AUTH` | `SO` | `DA` | `REG` | `AUD` |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | `dak.register` | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ |
| 2 | `dak.assign_forward` | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| 3 | `dak.view_sealed` | ❌ | ✅ *(if recipient)* | ✅ *(if recipient)* | ❌ | ❌ *(masked)* | ❌ |
| 4 | `nothi.create` | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ |
| 5 | `nothi.note_sign_forward` | ❌ | ✅ | ✅ | ✅ | ❌ | ❌ |
| 6 | `nothi.approve_reject` | ❌ | ✅ | ✅ *(section tier)* | ❌ | ❌ | ❌ |
| 7 | `nothi.close_reopen` | ✅ *(reopen)* | ✅ | ✅ *(close only)* | ❌ | ❌ | ❌ |
| 8 | `potro.draft` | ❌ | ✅ | ✅ | ✅ | ❌ | ❌ |
| 9 | `potro.jari_issue` | ❌ | ✅ | ✅ | ✅ *(if delegated)* | ✅ | ❌ |
| 10 | `archive.classify_destroy` | ✅ *(approve)* | ✅ *(approve)* | ✅ *(propose/approve)* | ✅ *(classify)* | ❌ | ❌ |
| 11 | `reports.view_export` | ✅ | ✅ | ✅ | ❌ | ✅ *(Dak only)* | ✅ |
| 12 | `settings.manage_audit` | ✅ | 👁 *(Audit only)* | ❌ | ❌ | ❌ | 👁 *(Audit only)* |

---

## 12. Complete TypeScript Domain Interfaces (Supplement to Section 8)

```typescript
export interface AttachmentFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  url: string;                     // Mock object URL / placeholder preview
  uploadedByPostId: string;
  uploadedAt: string;
}

export interface MovementLog {
  id: string;
  entityType: 'DAK' | 'NOTHI' | 'POTRO' | 'UO_NOTE';
  entityId: string;
  fromPostId: string;
  fromName: string;
  fromDesignation: string;
  toPostId: string;
  toName: string;
  toDesignation: string;
  action: 'REGISTER' | 'FORWARD' | 'RETURN' | 'APPROVE' | 'REJECT' | 'PULL_BACK' | 'PARK' | 'UNPARK' | 'CLOSE' | 'REOPEN' | 'JARI';
  remark?: string;
  seenAt?: string;
  stayDurationMinutes?: number;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorUserId: string;
  actorPostId: string;
  actorName: string;
  actorDesignation: string;
  action: string;
  entityType: string;
  entityRef: string;
  summary: string;
  oldValue?: string;
  newValue?: string;
  ipAddress: string;
}

export interface PotroRecipient {
  id: string;
  name: string;
  designation?: string;
  organization: string;
  address?: string;
  email?: string;
  type: 'TO' | 'CC';
}

export interface PotroItem {
  id: string;
  nothiId: string;
  nothiNo: string;
  smarokNo?: string;               // Assigned on Potrojari: e.g. "05.00.0000.130.08.0042.26.104"
  potroType: PotroType;
  language: 'bn' | 'en';
  subject: string;
  referenceText?: string;
  bodyHtml: string;
  recipientsTo: PotroRecipient[];
  recipientsCc: PotroRecipient[];
  signatoryPostId: string;
  attachmentIds: string[];
  status: 'DRAFT' | 'AWAITING_APPROVAL' | 'RETURNED' | 'APPROVED_AWAITING_JARI' | 'ISSUED';
  version: number;
  issueDateIso?: string;
  issueDateBangla?: string;        // e.g. "৭ পৌষ ১৪৩৩"
  expectedReplyDate?: string;
  remindersSent: number;
  readByPostIds: string[];         // For Orders & Circulars read receipts
  dispatchLogs: DispatchLog[];
  createdByPostId: string;
  updatedAt: string;
}

export interface DispatchLog {
  id: string;
  potroId: string;
  recipientId: string;
  recipientName: string;
  channel: 'POST' | 'COURIER' | 'PEON_BOOK' | 'EMAIL' | 'D_NOTHI';
  dispatchDate: string;
  trackingOrPeonNo?: string;
  status: 'PENDING' | 'DISPATCHED' | 'DELIVERED';
  remarks?: string;
}

export interface DistributionGroup {
  id: string;
  nameBn: string;
  nameEn: string;
  members: Omit<PotroRecipient, 'type'>[];
}

export interface GuardFile {
  id: string;
  title: string;
  category: 'ACT' | 'RULE' | 'POLICY' | 'CIRCULAR' | 'STANDING_ORDER';
  referenceNo: string;
  issueDate: string;
  issuingAuthority: string;
  sectionId?: string;
  tags: string[];
  file: AttachmentFile;
}

export interface MeetingItem {
  id: string;
  title: string;
  meetingDate: string;
  startTime: string;
  endTime: string;
  venueOrLink: string;
  chairPostId: string;
  linkedNothiId?: string;
  noticeSmarokNo?: string;
  status: 'UPCOMING' | 'NOTICE_ISSUED' | 'DRAFT_MINUTES' | 'APPROVED_MINUTES';
  attendeePostIds: string[];
  presentPostIds: string[];
  agendaItems: { id: string; order: number; title: string; linkedNothiId?: string }[];
  minutesHtml?: string;
  actionPointIds: string[];
}

export interface ActionPoint {
  id: string;
  meetingId: string;
  meetingTitle: string;
  decisionText: string;
  responsiblePostId: string;
  deadline: string;
  priority: PriorityLevel;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE';
  remarks?: string;
}

export interface ArchiveItem {
  id: string;
  nothiId: string;
  nothiNo: string;
  subject: string;
  sectionId: string;
  closedDate: string;
  retentionClass: RetentionClass;
  disposalReviewDate: string | null; // null for CLASS_A (Permanent)
  recordRoom: string;
  almirahNo: string;
  shelfNo: string;
  bundleNo: string;
  status: 'ARCHIVED' | 'DUE_FOR_REVIEW' | 'PROPOSED_DESTRUCTION' | 'DESTROYED';
  closingRemarks: string;
}

export interface DestructionProposal {
  id: string;
  certificateNo: string;           // e.g. "DEST-2026-004"
  archivedNothiIds: string[];
  proposalReason: string;
  proposedByPostId: string;
  proposedDate: string;
  approver1PostId: string;
  approver1Status: 'PENDING' | 'APPROVED';
  approver2PostId: string;         // Must differ from approver1PostId
  approver2Status: 'PENDING' | 'APPROVED';
  status: 'PENDING' | 'APPROVED' | 'COMPLETED';
}

export interface DelegationRecord {
  id: string;
  type: 'DELEGATION' | 'ADDITIONAL_CHARGE';
  fromPostId: string;
  toUserId: string;
  startDate: string;
  endDate: string;
  scope: 'FULL' | 'VIEW_AND_NOTE' | 'APPROVAL_EXCLUDED';
  orderRefNo?: string;
  reason: string;
  active: boolean;
}

export interface OrganogramNode {
  id: string;
  parentId?: string;
  level: 'MINISTRY' | 'DIRECTORATE' | 'WING' | 'SECTION';
  codeSegment: string;             // Used in 22-digit Nothi Number
  nameBn: string;
  nameEn: string;
}
```

---

## 13. Auth, Module Portal & Public `/dak-track` Specifications

- **Login Screen (`/login` — Implemented):**
  - Unmistakable **Bangladesh Government palette**: Deep bottle green (`#006A4E` / `#002B20` / `#003E2E`) + subtle crimson accent (`#F42A41` / `#DA291C`), 60fps liquid-wave SVG boundary, orbiting emblem rings around `/images/bangladesh-gov-logo.png`, crisp **solid white Sign In button** (`text-[#004D38]`), quick Demo Role selector (`ADMIN/AUTH/SO/DA/REG/AUD`), and live `EN / বাংলা` toggle.
- **Module Selection Portal (`/modules` — Implemented):**
  - Fresh, minimal, airy design: soft pastel ambient canvas, centered greeting (*"Welcome back, `<Name>`"*), floating top-right controls (`EN/বাং`, Theme, Sign Out), **Active Modules** (`e-Office & e-File`) and **Available Modules** (remaining 9 modules) with readable typography (`16px` card title, `13px` subtitle).
- **Public Citizen Dak Tracking (`/dak-track` — Phase 4):**
  - No login required. Header displays BD Gov Logo + Ministry name + `EN / বাংলা` toggle + `Back to Login` link.
  - Centered Lookup Card: `Tracking No` (`TRK-2026-XXXXX`) + optional Mobile last 4 digits check.
  - Result Card: Subject, Submission Date, Current Status Pill (`Received`, `Assigned`, `In Nothi`, `Disposed`), Current Office/Section *(never exposes internal officer names or confidential notes)*, and clean public-facing progress stepper.

---

## 14. Secondary Pages Detail Specification

- **Orders & Circulars (5 Sub-Pages):** Table adds `Read Receipt` progress pill (e.g., `18 / 24 Read`). Clicking opens a `DetailSheet` listing Officers who acknowledged (`Read` w/ timestamp) vs. `Unread`. Logged-in recipient sees a `Mark as Read` button.
- **Document Library (5 Sub-Pages):** Columns: Title, Category, Reference No, Year, Issuing Authority, Section, Tags, File Size, Actions (`Preview`, `Download`, `Pin to Guard File`).
- **Records & Archive — Destruction Certificate (*ক্রোড়পত্র-১২*):** Printable A4 certificate showing BD Gov Logo, Ministry/Office letterhead, Certificate No, Approval Date, List of Destroyed Nothis (`Nothi No`, `Subject`, `Retention Class`, `Year Closed`), Method (`Shredded / Pulped`), and **2-Officer Signature Blocks** (`Approver 1` & `Approver 2`).
- **Settings Sub-Pages:**
  - *Organogram:* Tree view + Add/Edit modal (`level`, `parentId`, `codeSegment`, `nameBn`, `nameEn`).
  - *Users & Designations:* Transfer/Additional Charge modal moves **post queue**, never personal history.
  - *Workflow & Remarks:* Editable SLA days per Priority + Add/Edit/Delete Canned Remarks list.
  - *D-Nothi Integration (Mock Console):* Mode toggle (`Integrate-and-Extend` / `Standalone`), masked API URL & Client Key inputs, `Test Connection` button (simulated 600ms check), and Sync Log table (`Timestamp`, `Direction: Push/Pull`, `Entity`, `Records`, `Status: Success/Failed`).

---

## 15. Edge Cases, Numbering Rules & Validation Guardrails

1. **Part File Numbering:** A Part File extends its parent Nothi number cleanly: `05.00.0000.130.08.0042.26(Part-1)` (auto-increments `Part-2`, `Part-3`).
2. **Annual Serial Reset:** Nothi serial (`0042`) and Smarok counter (`104`) auto-reset to `0001` when the 2-digit year rolls over (configurable in *Settings → Numbering Setup*).
3. **Self-Approval Block:** UI disables `Approve` / `Reject` buttons and service throws validation error if `latestNote.authorPostId === activeUser.postId`.
4. **Close Nothi Guardrail:** Cannot close a Nothi if it contains any `DRAFT` (unsigned) Note paragraph or any `DRAFT` / `AWAITING_APPROVAL` Potro. Shows clear warning toast listing the blocking item(s).
5. **Sealed / Confidential Dak Masking:** When `isSealed === true` and `securityLevel >= CONFIDENTIAL`, `REG` and `AUD` roles see a locked mask banner (*"সিলগালাকৃত / গোপনীয় ডাক — শুধুমাত্র নির্ধারিত প্রাপক দেখতে পারবেন"*) with attachment preview disabled.
6. **Pull Back Guardrail:** Available in *Sent by Me* **only** while the recipient has neither opened the item (`!seenAt`) nor added a subsequent note/action.
7. **Dual Destruction Approval:** `approver2PostId` cannot equal `approver1PostId`; Zod schema enforces uniqueness.
8. **SLA Escalation Display:** Items crossing 100% of Priority SLA days show red `OVERDUE` pill; Nothis open `> 30` days auto-appear in *ক্রোড়পত্র-২৯* Pendency Report preset.
