# Pakiza Gov360 ERP — Frontend Folder Structure (v2)

**Scope:** Frontend-only. All modules use Mock Data behind a `services/` layer so switching to live backend APIs later requires changing only `services/`.

## Dependency Rule

```text
routes  →  modules  →  components/shared  →  components/ui
                    →  lib / hooks / stores / config / types
```

- `routes/` stays thin and only mounts module pages.
- `modules/<module>/` never imports directly from another module.
- `components/shared/` never imports from any module.
- All imports use the `@/` path alias.

## Modules (`src/modules/`)

1. `e-office/` — e-Office & e-File
2. `citizen-services/` — Citizen Services Portal
3. `revenue-e-payment/` — Revenue Management & e-Payment
4. `land-property/` — Land & Property Management
5. `licensing-permit/` — Licensing & Permit Management
6. `procurement-asset/` — Procurement & Asset Management
7. `hrmis-payroll/` — HRMIS & Payroll
8. `budget-finance/` — Budget & Financial Management
9. `grievance-support/` — Grievance & Citizen Support
10. `mis-analytics/` — MIS & Analytics Dashboard

Each module follows the exact same internal layout:
`pages/`, `components/`, `hooks/`, `services/`, `data/`, `schemas/`, `types/`, `constants/`, `utils/`, `__tests__/`, `menu.ts`, `index.ts`, `README.md`.
