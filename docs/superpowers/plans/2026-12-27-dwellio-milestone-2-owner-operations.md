# Dwellio — Milestone 2: Full Owner Operations & Finance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expand Dwellio into a complete Apple HIG Owner Operations & Finance suite adding Property/Room CRUD, Tenant Agreements & Rental History, Idempotent Monthly Bill Generation, Financial Management (Expenses & Net Profit), Notification System, Staff & Role Permissions, SaaS Subscription Plans with live tenant capacity enforcement, and automatic Activity Logs + JSON Backup.

**Architecture:** Extend `src/lib/domain/` with modular pure TypeScript (`plans.ts`, `financial-metrics.ts`, expanded `types.ts`, `seed.ts`, `reducer.ts`) persisted in `dwellio.store.v2`. Reorganize `AppShell` into 4 Apple HIG sidebar groups across 8 routes (`/`, `/properties`, `/tenants`, `/payments`, `/finances`, `/concerns`, `/notifications`, `/staff`, `/account`) and add slide-over Apple sheets for every owner CRUD workflow.

**Tech Stack:** Next.js 15 (App Router, TypeScript), React 19, Tailwind CSS v4, `lucide-react`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-27-dwellio-milestone-2-owner-operations-design.md`

## Global Constraints

- Preserve all 8 Milestone 1 Owner Dashboard functions and exact peso reconciliation.
- Subscription tiers verbatim: `Free` (`₱0`, 3 tenants), `Starter` (`₱299`, 10 tenants), `Professional` (`₱699`, 30 tenants), `Business` (`₱1,499`, 100 tenants; active default for 32 seeded tenants).
- Financial invariant: `Net Profit === Collected Revenue − Operating Expenses`; 12-month cashflow series sums exactly to annual Revenue, Expenses, and Net Profit.
- Monthly bill generation is strictly idempotent (zero duplicate invoices for the same unit & billing month).
- Every mutating owner action appends an `ActivityLogEntry`; recording a payment also emits a `payment_confirmation` notification.
- Strict Apple HIG styling: WCAG AA >= 4.5:1 contrast, tabular numerals, `14px` flat cards with `1px` borders, `>= 13px` secondary text, 0 FAIL in `inspect.mjs --app`.

---

### Task 1: Domain Plans, Extended Types, Financial Metrics & Operations Reducer (TDD)

**Files:**
- Create: `src/lib/domain/plans.ts`
- Modify: `src/lib/domain/types.ts`
- Create: `src/lib/domain/financial-metrics.ts`
- Modify: `src/lib/domain/seed.ts`
- Modify: `src/lib/domain/metrics.ts`
- Modify: `src/lib/domain/reducer.ts`
- Test: `src/lib/domain/operations.test.ts` (and keep `seed.test.ts`, `metrics.test.ts` passing)

- [ ] **Step 1:** Create `src/lib/domain/plans.ts` (`SUBSCRIPTION_PLANS`, `getPlanById`, `ROLE_DEFAULT_PERMISSIONS`) and extend `src/lib/domain/types.ts`.
- [ ] **Step 2:** Write failing TDD suite `src/lib/domain/operations.test.ts` covering Net Profit & 12-month cashflow reconciliation, idempotent `GENERATE_BILLS`, Property/Unit/Tenant CRUD + `END_LEASE`, subscription capacity enforcement + downgrade guard, `ADD_EXPENSE`/`DELETE_EXPENSE`, auto payment-confirmation notification + `SEND_OVERDUE_ALERTS`, `ADD_STAFF`/`UPDATE_STAFF`, automatic `activityLogs`, and `parseStoredState` v2 validation.
- [ ] **Step 3:** Run `npm test` to verify RED.
- [ ] **Step 4:** Implement `src/lib/domain/financial-metrics.ts`, update `seed.ts`, `metrics.ts`, and `reducer.ts`.
- [ ] **Step 5:** Run `npm test` to verify GREEN, commit.

### Task 2: Store Provider v2, Grouped Apple HIG Shell & Overview Net Profit Tie-in

**Files:**
- Modify: `src/lib/store/dwellio-provider.tsx`
- Modify: `src/components/shell/app-shell.tsx`
- Modify: `src/components/dashboard/financial-strip.tsx`

- [ ] **Step 1:** Upgrade `dwellio-provider.tsx` to `dwellio.store.v2`, expose `financialMetrics`, `activePlan`, `activeTenantsCount`, unread notifications count, all Milestone 2 dispatchers, expanded `ActiveSheet` union, and `exportBackupJson`.
- [ ] **Step 2:** Organize `app-shell.tsx` sidebar into 4 Apple groups (`Portfolio`, `Finance`, `Operations`, `Account`) with live badges (`Payments` overdue, `Concerns` open, `Notifications` unread) and route-contextual primary toolbar action.
- [ ] **Step 3:** Add compact Net Profit readout to `financial-strip.tsx` and verify `npm run typecheck`. Commit.

### Task 3: Interactive Apple Slide-Over CRUD & Operations Sheets

**Files:**
- Create: `src/components/sheets/property-sheet.tsx`
- Create: `src/components/sheets/unit-form-sheet.tsx`
- Create: `src/components/sheets/tenant-sheet.tsx`
- Create: `src/components/sheets/generate-bills-sheet.tsx`
- Create: `src/components/sheets/expense-sheet.tsx`
- Create: `src/components/sheets/notification-sheet.tsx`
- Create: `src/components/sheets/staff-sheet.tsx`
- Modify: `src/components/sheets/unit-inspector-sheet.tsx`
- Modify: `src/components/sheets/sheet-host.tsx`

- [ ] **Step 1:** Implement all 7 new Apple HIG slide-over sheets with inline validation, accessible `aria-describedby`, and live capacity/idempotency feedback.
- [ ] **Step 2:** Enhance `unit-inspector-sheet.tsx` (`Edit unit` trigger + active tenant lookup) and wire all sheets in `sheet-host.tsx`.
- [ ] **Step 3:** Verify `npm run typecheck` and commit.

### Task 4: Upgrade Properties, Tenants & Payments Routes

**Files:**
- Modify: `src/app/properties/page.tsx`
- Modify: `src/app/tenants/page.tsx`
- Modify: `src/app/payments/page.tsx`

- [ ] **Step 1:** Add building `Edit` & `+ Add Unit` controls to `/properties`.
- [ ] **Step 2:** Add `Active` | `Past (History)` switcher, live plan capacity bar (`32 / 100 tenants`), and click-to-inspect `TenantSheet` (with lease agreement & Move Out) to `/tenants`.
- [ ] **Step 3:** Add `Generate Bills` action button to `/payments`.
- [ ] **Step 4:** Verify `npm run typecheck` and commit.

### Task 5: Financial Management Screen (`/finances`) & SVG Cashflow Chart

**Files:**
- Create: `src/components/finances/cashflow-chart.tsx`
- Create: `src/app/finances/page.tsx`

- [ ] **Step 1:** Build accessible 12-month SVG Revenue vs. Expenses cashflow chart with interactive month readout (Revenue, Expenses, Net Profit, Margin) and annual reconciliation footer.
- [ ] **Step 2:** Build `/finances` with 4-cell hairline summary strip, Cashflow Chart + Category Expense Breakdown bar list, and filterable Expenses Ledger with `+ Record Expense` & delete action.
- [ ] **Step 3:** Verify `npm run typecheck` and commit.

### Task 6: Notifications, Staff Permissions & Account (Subscription + Activity Logs)

**Files:**
- Create: `src/app/notifications/page.tsx`
- Create: `src/app/staff/page.tsx`
- Create: `src/app/account/page.tsx`

- [ ] **Step 1:** Build `/notifications` with type/unread filters, one-click `Send Overdue Alerts`, `Mark All Read`, per-row read toggle, and `+ Send Notice`.
- [ ] **Step 2:** Build `/staff` with roster, role pills, building assignments, active status, permission tags, and click-to-edit `StaffSheet`.
- [ ] **Step 3:** Build `/account` with `Subscription` | `Activity Logs` tabs: active plan card, tenant capacity bar, 4 SaaS tier cards with live downgrade validation, searchable/filterable audit trail, and `Export JSON Backup`.
- [ ] **Step 4:** Verify `npm run typecheck` and `npm run build`, commit.

### Task 7: Verification, Real-Browser Visual Inspection & Polish

- [ ] **Step 1:** Run `npm test`, `npm run typecheck`, `npm run build`.
- [ ] **Step 2:** Serve production build, check HTTP 200 on all 9 routes (`/`, `/properties`, `/tenants`, `/payments`, `/finances`, `/concerns`, `/notifications`, `/staff`, `/account`), run `lint.mjs --app src` and `inspect.mjs --app` on `/` and `/finances` (and `/account`), visually inspect screenshots across `1440px`, `768px`, and `390px`.
- [ ] **Step 3:** Fix any contrast, layout, or spacing findings, re-verify `0 FAIL`, clean temporary `.taste-skill/`, stop background server, and commit.
