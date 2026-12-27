# Dwellio — Milestone 2: Full Owner Operations & Finance Design Spec

**Date:** 2026-12-27
**Status:** Draft for Review
**Extends:** `docs/superpowers/specs/2026-12-27-dwellio-owner-dashboard-design.md` (Milestone 1)
**Stack:** Next.js (App Router, TypeScript), Tailwind CSS v4, `lucide-react`, Vitest
**Data Mode:** Frontend-first with deterministic Philippine Peso (`₱`) seeded portfolio and `localStorage` persistence (`dwellio.store.v2`)

---

## 1. Purpose & Scope

Expand **Dwellio — Apartment Management** from the Milestone 1 Owner Dashboard into a complete **Owner Operations & Finance** suite following **Apple Human Interface Guidelines (HIG)**, keeping all data locally persisted, mathematically reconciled, and ready for Milestone 3's multi-role portals.

### In Scope (Milestone 2)
1. **Grouped Apple HIG Sidebar** — 4 sentence-case groups (`Portfolio`, `Finance`, `Operations`, `Account`) spanning 8 clean routes while preserving the live portfolio scope filter.
2. **Property & Room CRUD (`/properties`)** — Add/edit buildings and add/edit individual rooms (unit code, floor, unit type, monthly rent rate, occupancy status).
3. **Tenant Management, Agreements & Rental History (`/tenants`)** — Add tenants into vacant units with lease agreement terms (start/end, security deposit, due day, notes), inspect tenant rental/payment history, and end leases (move out archives the tenant into rental history and frees the unit).
4. **Monthly Bill Generation (`/payments`)** — Idempotent batch generator creating monthly rent invoices for occupied units in a chosen billing month and property scope without creating duplicates.
5. **Financial Management — Expenses & Net Profit (`/finances`)** — Operating expense tracking across Jan–Dec 2026, 12-month Revenue vs. Expenses cashflow chart, category expense breakdown, and exact `Net Profit = Collected Revenue − Operating Expenses` reconciliation (plus subtle Net Profit visibility on the Overview).
6. **Notification System (`/notifications`)** — Rent reminders, overdue alerts, automatic payment confirmations, and building announcements with read/unread state, one-click overdue alert dispatch, and manual composer.
7. **Staff Management & Role-Based Permissions (`/staff`)** — Staff roster across buildings with roles, active/inactive toggle, and 6 granular boolean permissions.
8. **Subscription Management & Capacity Enforcement (`/account`)** — Exact SaaS plan tiers (`Free ₱0 / 3`, `Starter ₱299 / 10`, `Professional ₱699 / 30`, `Business ₱1,499 / 100`), live tenant capacity bar, downgrade validation, and enforcement when adding new tenants.
9. **Activity Logs & Local Backup (`/account`)** — Automatic audit trail recorded on every owner mutation, searchable/filterable by category, plus one-click JSON backup export.

### Explicitly Deferred (Future Milestones)
* Anonymous tenant concerns, manual payment verification workflows (`Pending Verification` → `Verified`), Staff Dashboard, Tenant Portal, and Super Admin Console (Milestone 3).
* Natural-language AI Assistant (Milestone 4).
* Cloud database, authentication, and live SMS/email/payment integrations (Milestone 5).

---

## 2. Navigation & Route Architecture

### Grouped Sidebar (`AppShell`)
* **Portfolio**
  * `Overview` (`/`)
  * `Properties` (`/properties`)
  * `Tenants` (`/tenants`)
* **Finance**
  * `Payments` (`/payments` — red badge showing active overdue invoice count when `> 0`)
  * `Finances` (`/finances`)
* **Operations**
  * `Concerns` (`/concerns` — orange badge showing open concern count when `> 0`)
  * `Notifications` (`/notifications` — neutral/blue badge showing unread notification count when `> 0`)
  * `Staff` (`/staff`)
* **Account**
  * `Subscription & Logs` (`/account`)

Toolbar behavior stays Apple HIG consistent:
* `Monthly` | `Annual` segmented control displays on both `/` (Overview) and `/finances` (Financial Management).
* Primary System Blue CTA stays contextual per route (`Record Payment` on `/` & `/payments`, `Add Property` on `/properties`, `Add Tenant` on `/tenants`, `Record Expense` on `/finances`, `Log Concern` on `/concerns`, `Send Notice` on `/notifications`, `Add Staff` on `/staff`, `Export Backup` on `/account`).

---

## 3. Domain Model Extensions (`src/lib/domain/`)

### 3.1 New & Extended Types (`src/lib/domain/types.ts`)
* **`Tenant` (extended):** adds `depositAmount: number`, `agreementNotes?: string`, `status: 'active' | 'past'`, `movedOutAt?: string`. Only `status === 'active'` tenants count toward active tenant capacity and monthly bill generation; `'past'` tenants stay visible in the **Rental History** tab on `/tenants`.
* **`Expense`:**
  ```ts
  export type ExpenseCategory =
    | 'Utilities'
    | 'Maintenance'
    | 'Staff Payroll'
    | 'Property Tax'
    | 'Insurance'
    | 'Supplies'
    | 'Other';

  export interface Expense {
    id: string;
    propertyId: PropertyId | 'portfolio';
    category: ExpenseCategory;
    title: string;
    amount: number; // integer PHP
    date: string;   // YYYY-MM-DD
    vendor: string;
    note?: string;
  }
  ```
* **`NotificationItem`:**
  ```ts
  export type NotificationType =
    | 'rent_reminder'
    | 'overdue_alert'
    | 'payment_confirmation'
    | 'announcement';
  export type NotificationChannel = 'In-App' | 'SMS' | 'Email';

  export interface NotificationItem {
    id: string;
    propertyId: PropertyId | 'all';
    type: NotificationType;
    title: string;
    message: string;
    recipientLabel: string;
    channel: NotificationChannel;
    createdAt: string;
    read: boolean;
  }
  ```
* **`StaffMember`:**
  ```ts
  export type StaffRole =
    | 'Property Manager'
    | 'Billing Clerk'
    | 'Caretaker'
    | 'Maintenance Tech';

  export interface StaffPermissions {
    manageProperties: boolean;
    manageTenants: boolean;
    recordPayments: boolean;
    manageExpenses: boolean;
    resolveConcerns: boolean;
    sendNotifications: boolean;
  }

  export interface StaffMember {
    id: string;
    fullName: string;
    role: StaffRole;
    email: string;
    phone: string;
    assignedPropertyIds: PropertyId[];
    status: 'active' | 'inactive';
    permissions: StaffPermissions;
    joinedAt: string; // YYYY-MM-DD
  }
  ```
* **`SubscriptionState` & `SubscriptionPlan` (`src/lib/domain/plans.ts`):**
  ```ts
  export type SubscriptionPlanId = 'free' | 'starter' | 'professional' | 'business';

  export interface SubscriptionPlan {
    id: SubscriptionPlanId;
    name: string;
    monthlyPrice: number; // 0, 299, 699, 1499
    maxTenants: number;   // 3, 10, 30, 100
    tagline: string;
    features: string[];
  }

  export interface SubscriptionState {
    planId: SubscriptionPlanId;
    status: 'active' | 'past_due';
    startedAt: string;
    renewsAt: string;
    billingCycle: 'monthly';
  }
  ```
* **`ActivityLogEntry`:**
  ```ts
  export type ActivityCategory =
    | 'Payment'
    | 'Billing'
    | 'Property'
    | 'Tenant'
    | 'Expense'
    | 'Concern'
    | 'Notification'
    | 'Staff'
    | 'Subscription';

  export interface ActivityLogEntry {
    id: string;
    timestamp: string;
    actor: string;
    category: ActivityCategory;
    action: string;
    detail: string;
    propertyId?: PropertyId | 'all';
  }
  ```

### 3.2 Seeded Milestone 2 Data (`src/lib/domain/seed.ts`)
* **Expenses:** 12 months (`2026-01`–`2026-12`) of deterministic operating expenses across the 3 buildings + shared portfolio overhead (utilities, caretaker/tech payroll, preventive maintenance, quarterly property tax, insurance, cleaning supplies) averaging ~24%–29% of monthly collected revenue so Net Profit and Profit Margin are realistic (~71%–76%).
* **Notifications:** 6 seeded notices (2 unread overdue alerts, 1 unread rent reminder, 2 read payment confirmations, 1 building announcement).
* **Staff:** 4 realistic staff members (`Elena Domingo` Property Manager across all 3 buildings; `Ramon Flores` Caretaker for Acacia & Solana; `Carlo Mendez` Maintenance Tech across all 3 buildings; `Grace Tolentino` Billing Clerk across all 3 buildings).
* **Subscription:** Active **Business** plan (`₱1,499/mo`, max `100` tenants, started `2026-01-15`, renews `2027-01-15`) matching the 32 active tenants in the portfolio.
* **Activity Logs:** 8 recent chronological owner events anchored to Dec 22–27, 2026.

---

## 4. Business Rules, Reconciliation & Reducer Actions

### 4.1 Pure Financial Metrics (`src/lib/domain/financial-metrics.ts`)
`selectFinancialMetrics(state, scope)` computes:
* Scoped expenses include building-matched expenses when `scope !== 'all'` (and all building + `'portfolio'` shared expenses when `scope === 'all'`).
* `monthlySeries` (12 items `2026-01`–`2026-12`): `{ billingMonth, shortLabel, revenue, expenses, netProfit, isCurrent }`.
* **Invariants:**
  1. `monthlyNetProfit === monthlyRevenue - monthlyExpenses`
  2. `annualNetProfit === annualRevenue - annualExpenses`
  3. `sum(monthlySeries.revenue) === annualRevenue`
  4. `sum(monthlySeries.expenses) === annualExpenses`
  5. `sum(monthlySeries.netProfit) === annualNetProfit`
  6. `sum(expensesByCategory.amount) === scopedExpensesTotal` (for the active period: Dec 2026 or full year 2026).

### 4.2 Idempotent Monthly Bill Generation
`previewMonthlyBills(state, billingMonth, scope)` & `GENERATE_BILLS` reducer action:
* Finds all `occupied` units within `scope` that have an `active` tenant.
* Filters out units that already have a `RentInvoice` for `billingMonth`.
* Computes each invoice's `dueDate` from `billingMonth` + clamped `tenant.rentDueDay` (handling February safely up to day 28).
* Creates the missing invoices in one atomic dispatch and logs `"Generated N rent bills for YYYY-MM"` in `activityLogs`. Running it twice for the same month creates `0` duplicates.

### 4.3 Subscription Capacity & Downgrade Guards
* **Active Tenant Count:** `state.tenants.filter((t) => t.status === 'active').length`.
* **`ADD_TENANT`:** Rejected if `activeTenants >= activePlan.maxTenants`, or if target unit is not `'vacant'`, or if `fullName` is empty. On success: creates active `Tenant`, sets target unit `status = 'occupied'`, appends `ActivityLogEntry`.
* **`END_LEASE`:** Marks tenant `status = 'past'`, sets `movedOutAt = state.referenceDate`, flips unit `status = 'vacant'`, appends `ActivityLogEntry`.
* **`CHANGE_PLAN`:** Rejected if `targetPlan.maxTenants < activeTenants`. On success: updates `subscription.planId` and `renewsAt`, appends `ActivityLogEntry`.

### 4.4 Automated Notifications & Audit Logging
* `RECORD_PAYMENT`: Automatically appends a `payment_confirmation` `NotificationItem` (read: false) AND an `ActivityLogEntry` (`Payment`).
* `SEND_OVERDUE_ALERTS`: Dispatches an `overdue_alert` notification for each currently overdue invoice in scope and logs a summary `ActivityLogEntry`.
* Every mutating action (`ADD_PROPERTY`, `UPDATE_PROPERTY`, `ADD_UNIT`, `UPDATE_UNIT`, `ADD_TENANT`, `END_LEASE`, `GENERATE_BILLS`, `ADD_EXPENSE`, `DELETE_EXPENSE`, `SEND_NOTIFICATION`, `SEND_OVERDUE_ALERTS`, `ADD_STAFF`, `UPDATE_STAFF`, `CHANGE_PLAN`, `RECORD_PAYMENT`, `UPDATE_CONCERN_STATUS`, `ADD_CONCERN`, `UPDATE_UNIT_STATUS`) automatically prepends an `ActivityLogEntry`.

---

## 5. UI Screens & Interactive Sheets

### Updated & New Routes
* **`/` (Owner Dashboard):** Keeps all 8 Milestone 1 functions crisp and balanced, adding a subtle Net Profit (`Dec` / `2026`) metric note inside the Financial Strip's Revenue cell so owners see revenue and profit together without cluttering the screen.
* **`/properties`:** Adds `+ Add Property`, per-building `Edit` & `+ Add Unit` buttons, and interactive unit cards opening `UnitInspectorSheet` (which now supports editing unit rate/type/code as well as occupancy status).
* **`/tenants`:** Adds `Active` | `Past (History)` segmented switcher, live subscription capacity indicator (`32 / 100 tenants`), `+ Add Tenant` CTA, and clickable rows opening `TenantInspectorSheet` (lease details, deposit, payment timeline, `End Lease / Move Out` action).
* **`/payments`:** Adds `Generate Bills` button opening `GenerateBillsSheet` with live preview before committing.
* **`/finances` (New):** 4-cell financial hairline strip (`Collected Revenue`, `Operating Expenses`, `Net Profit & Margin`, `Outstanding Balances`), 12-month SVG Revenue vs. Expenses cashflow chart with interactive month readout, sorted Category Expense Breakdown bar list, and Expenses Ledger table with category filter, `+ Record Expense`, and delete action.
* **`/notifications` (New):** Filterable notification feed (`All`, `Unread`, `Reminders`, `Overdue`, `Confirmations`, `Announcements`), one-click `Send Overdue Alerts`, `Mark All Read`, per-row mark read toggle, and `+ Send Notice` sheet.
* **`/staff` (New):** Staff roster cards/table with role pills, assigned buildings, active/inactive status, permission badges, and click-to-edit `StaffSheet` with role presets and Apple HIG toggle switches.
* **`/account` (New):** Segmented tabs for **Subscription** (active plan card, tenant capacity progress bar, 4-tier SaaS plan selector with live capacity guards) and **Activity Logs** (category filter, keyword search, chronological audit feed, and one-click `Export JSON Backup`).

### New / Enhanced Slide-Over Sheets (`src/components/sheets/`)
* `property-sheet.tsx` — Add / Edit Property
* `unit-form-sheet.tsx` — Add / Edit Unit & Monthly Rate
* `tenant-sheet.tsx` — Add Tenant (with plan limit guard) & Tenant Lease/History Inspector + End Lease
* `generate-bills-sheet.tsx` — Preview & Generate Monthly Bills (idempotent)
* `expense-sheet.tsx` — Record Operating Expense
* `notification-sheet.tsx` — Compose Announcement or Rent Reminder
* `staff-sheet.tsx` — Add / Edit Staff Member & Toggle Permissions

---

## 6. Persistence & Verification Plan

* **Storage Key:** `dwellio.store.v2` (`parseStoredState` validates all Milestone 2 collections—`expenses`, `notifications`, `staff`, `subscription`, `activityLogs`—falling back safely to `createSeedState()` if invalid or corrupt).
* **Unit Tests (Vitest):**
  * `seed.test.ts`: validates Milestone 1 + Milestone 2 seed collections and invariants.
  * `metrics.test.ts`: existing dashboard metrics reconciliation + active-tenant filtering.
  * `operations.test.ts` (New): tests `selectFinancialMetrics` exact Net Profit & 12-month cashflow reconciliation, idempotent `GENERATE_BILLS` (and zero duplicates on second run), `ADD_PROPERTY`/`ADD_UNIT`/`UPDATE_UNIT`, `ADD_TENANT` + `END_LEASE` + subscription capacity block, `CHANGE_PLAN` downgrade guard, `ADD_EXPENSE`/`DELETE_EXPENSE`, auto payment-confirmation notification + `SEND_OVERDUE_ALERTS`, `ADD_STAFF`/`UPDATE_STAFF`, and automatic `activityLogs` recording.
* **Production Build & Browser Check:** `npm test`, `npm run typecheck`, `npm run build`, HTTP 200 across all 8 routes (`/`, `/properties`, `/tenants`, `/payments`, `/finances`, `/notifications`, `/staff`, `/account`), and real-browser inspection (`1440px`, `768px`, `390px`) with 0 FAIL on `/`, `/finances`, `/staff`, and `/account`.
