# Module 02 — Citizen Services Portal

Frontend-only prototype inside **Pakiza Gov360 ERP** implementing both the **Officer Back-Office** (57 routes inside the shared `<AppShell>` layout) and the **Public Citizen Portal** (8 routes under `/portal/*`).

## Persistence & Cross-Module Bridge
- `localStorage` key: `pakiza_gov360_citizen_v1`
- Submitting an application automatically creates a linked `CITIZEN` Dak entry inside Module 01 (`pakiza_gov360_eoffice_v5`) without cross-module TypeScript imports.

## Route Groups
- **Officer Back-Office (`/citizen-services/*` — 57 routes):**
  - Dashboard (`/citizen-services/dashboard`)
  - My Desk (7 queues) & Applications (10 queues)
  - Assisted Counter (5 pages: New, Drafts, Payment, Ack Slip, Citizen Search)
  - Service Catalogue (6 pages: Services, Categories, 7-Column Charter, Form Builder, Checklists, Fee Schedule)
  - Certificates (5 pages: Issue, Issued, Verify QR, Revoked/Corrected, Templates)
  - Payments (4 pages) & Communication (4 pages)
  - Reports & Monitoring (7 pages incl. Charter Compliance)
  - Settings & Admin (8 pages incl. Mock Integrations Console & Audit Log)
- **Public Citizen Portal (`/portal/*` — 8 routes):**
  - Home, Services, Apply Wizard, Track, Verify QR, My Applications, My Certificates, Profile & Document Vault
