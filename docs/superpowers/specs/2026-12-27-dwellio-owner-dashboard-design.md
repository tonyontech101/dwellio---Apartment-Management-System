# Dwellio — Apartment Management (Owner Dashboard) Design Spec

**Date:** 2026-12-27
**Status:** Draft for Review
**App Name:** Dwellio — Apartment Management
**Stack:** Next.js (App Router, TypeScript), Tailwind CSS v4, `lucide-react`, Vitest
**Data Mode:** Frontend-first with deterministic Philippine Peso (`₱`) seeded portfolio and `localStorage` persistence (`dwellio.store.v1`)

---

## 1. Purpose & Scope

Build **Dwellio — Apartment Management**, a Next.js web application centered on an **Owner Dashboard** designed strictly according to **Apple Human Interface Guidelines (HIG)** (macOS Sequoia / iPadOS 18 Split View aesthetic).

### Required Owner Dashboard Functions
1. **Real-time property overview** — live property scope filter (*All Properties* or individual building), live sync timestamp, active building/unit/lease summary, and immediate UI recomputation on every owner action.
2. **Total monthly and annual revenue** — headline revenue readout with an Apple Segmented Control (`Monthly` | `Annual`) and companion sub-metric so both monthly and annual totals are visible at a glance.
3. **Expected and collected rental income** — side-by-side collection summary, exact collection percentage, uncollected gap, and a 12-month Expected vs. Collected SVG bar chart.
4. **Pending and overdue payments** — actionable queue separating **Overdue** (past due date) and **Pending** (due within the active billing cycle) with days overdue/remaining and one-click settlement.
5. **Room occupancy rate** — exact occupancy rate (`occupied / total`), thin SVG occupancy ring, and an interactive **Building Room Matrix** showing every unit's live status (`Occupied`, `Vacant`, `Maintenance`).
6. **Recent transactions** — clean Apple inset financial ledger displaying tenant, unit, local payment channel (`GCash`, `Maya`, `BDO Transfer`, `BPI Transfer`, `Cash`), reference number, date, and tabular `₱` amount.
7. **Recent tenant concerns** — filterable maintenance/tenant issue list (`All` | `Open` | `In Progress` | `Resolved`) with urgency indicators, unit/tenant attribution, and status transition workflow.
8. **Upcoming rent due dates** — chronological schedule of unpaid rent bills due within the next 14 days with countdown labels and quick payment/inspection actions.

### Scope Boundaries
* **In scope:** Complete Owner Dashboard on `/`, interactive Apple HIG slide-over inspector/action sheets (`RecordPaymentSheet`, `UnitInspectorSheet`, `ConcernInspectorSheet`, `TransactionReceiptSheet`), and functional linked sidebar routes (`/properties`, `/tenants`, `/payments`, `/concerns`) sharing the same live store.
* **Out of scope (deferred to future backend milestone):** Authentication/multi-owner accounts, real SMS/email notifications, payment gateway webhooks, and external database hosting.

---

## 2. Apple HIG Visual System & Design Tokens

### 2.1 Typography
* **Font Family:** `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif`.
* **Scale:**
  * Page Title (`h1`): `24px`, weight `600`, tracking `-0.02em`
  * Headline Monetary Figure: `28px–30px`, weight `700`, `tabular-nums`, tracking `-0.02em`
  * Secondary KPI Value: `22px–24px`, weight `600`, `tabular-nums`
  * Section / Card Title (`h2`): `15px–16px`, weight `600`, tracking `-0.01em`
  * Body / List Primary: `14px`, weight `400–500`, line-height `1.45`
  * Secondary / Metadata: `12px–13px`, weight `400`, secondary label ink
  * Micro Caption / Axis Ticks: `11px–12px`, `tabular-nums` (never below `11px`)
* **Numeric Discipline:** Every `₱` amount, percentage, date, reference code, and unit number uses `font-variant-numeric: tabular-nums`. Financial columns are right-aligned.

### 2.2 Semantic Color Tokens (Light & Dark Modes)
Supports **Light** (default), **Dark**, and **System** appearance via CSS custom properties on `:root` / `[data-theme="dark"]`. Chrome stays ~95% neutral; color is applied only to data, semantic status, and the single primary action.

| Role | Light Mode | Dark Mode | Usage |
| --- | --- | --- | --- |
| `--bg-canvas` | `#F5F5F7` | `#000000` | Primary grouped background |
| `--bg-sidebar` | `#F2F2F7` | `#161618` | Split-view navigation sidebar |
| `--bg-surface` | `#FFFFFF` | `#1C1C1E` | Elevated grouped cards & sheets |
| `--bg-surface-secondary` | `#F2F2F7` | `#2C2C2E` | Segmented tracks, hover fills, inset pills |
| `--border-separator` | `rgba(60, 60, 67, 0.12)` | `rgba(84, 84, 88, 0.42)` | Hairline `1px` dividers & card borders |
| `--text-primary` | `#1D1D1F` | `#F5F5F7` | Primary text & figures |
| `--text-secondary` | `#6E6E73` | `#98989D` | Subtitles, column headers, timestamps |
| `--text-tertiary` | `#86868B` | `#636366` | Axis labels, muted metadata |
| `--tint-blue` | `#007AFF` | `#0A84FF` | Primary button, collected revenue series, active focus |
| `--tint-green` | `#34C759` | `#30D158` | Paid/collected state, occupied unit status |
| `--tint-orange` | `#FF9500` | `#FF9F0A` | Pending payments, due-soon badges, in-progress concerns, maintenance units |
| `--tint-red` | `#FF3B30` | `#FF453A` | Overdue payments, urgent concerns |

### 2.3 Surface & Restraint Rules
* Cards use `14px` corner radius, `1px solid var(--border-separator)`, and no resting drop shadows.
* Floating overlays (slide-over sheets, popovers) use translucent material (`backdrop-filter: blur(20px)`) with a subtle elevation shadow.
* **Explicitly prohibited:** Decorative gradients, icons inside tinted circular/square badges on KPI tiles, sparklines inside KPI tiles, zebra-striped tables, uppercase letter-spaced eyebrows, and multi-hue rainbow charts.

---

## 3. Layout & Shell Architecture

### 3.1 Split-View Shell (`AppShell`)
* **Desktop (`>= 1024px`):** Fixed `240px` left sidebar + fluid main workspace (`max-width: 1320px` content column with uniform `24px` outer padding and `16px` grid gutters).
* **Tablet & Mobile (`< 1024px`):** Sidebar collapses into a slide-over drawer triggered from the toolbar menu button; grid rows collapse cleanly to 2-up (tablet) and 1-up (mobile) without horizontal overflow.
* **Sidebar Contents:**
  * Brand header: Custom geometric **Dwellio** monogram in System Blue + wordmark `Dwellio` and subtitle `Apartment Management`.
  * **Property Scope Selector:** `All Properties (36)` plus each of the 3 buildings with live unit counts.
  * **Navigation Links:** `Overview` (`/`), `Properties` (`/properties`), `Tenants` (`/tenants`), `Payments` (`/payments` with red overdue count badge when `> 0`), `Concerns` (`/concerns` with open concern count badge when `> 0`).
  * **Footer Utilities:** Appearance toggle (`Light` | `Dark` | `System`) and `Reset Demo Data` action.
* **Unified Toolbar (`56px` height):**
  * Left: Mobile drawer button (below `1024px`), view `h1` title (`Owner Dashboard`) + live scope subtitle (e.g., `All Properties · 3 Buildings · 36 Units`).
  * Right: Live freshness pill (`Live · Updated HH:MM` with manual sync ping), Apple Segmented Control (`Monthly` | `Annual` on Overview), and one primary System Blue button (`Record Payment`).

### 3.2 Owner Dashboard Grid (`/`)
All 8 Owner Dashboard functions map into four clean horizontal bands with balanced row heights:

1. **Band 1 — Core Financial & Occupancy Strip (Single grouped card split by 1px vertical hairlines into 4 equal columns):**
   * **Total Revenue** (`Monthly` or `Annual` per toolbar toggle; displays the opposite period cleanly as subtext so both Monthly and Annual revenue are always readable).
   * **Expected vs. Collected Income** (shows Collected `₱` against Expected `₱`, collection rate `%`, and remaining gap).
   * **Pending & Overdue Payments** (shows total uncollected `₱`, explicitly splitting Overdue count in `--tint-red` and Pending count in `--tint-orange`).
   * **Room Occupancy Rate** (`XX.X%`, `32 / 36 occupied`, with vacant & maintenance breakdown).
2. **Band 2 — Analytics & Portfolio Visuals (`12`-column grid: `8` cols left / `4` cols right on desktop):**
   * **Expected vs. Collected Rental Income Chart (8 cols):** Custom accessible SVG 12-month paired/overlaid bar chart (`Jan–Dec 2026`). Light neutral background bars represent Expected Rent; System Blue foreground bars represent Collected Rent; the current month (`Dec`) is highlighted; hovering or focusing a month reveals exact Expected, Collected, and Collection `%` values without layout shift. Includes clean horizontal gridlines (4 ticks, integer `₱k` labels), no y-axis spine, and a compact header legend.
   * **Room Occupancy & Building Matrix (4 cols):** Compact thin SVG ring (`88.9%`) paired with Dwellio's signature **Interactive Room Matrix**—each building displays its units as crisp rounded cells (`Occupied`, `Vacant`, `Maintenance`). Clicking any unit opens `UnitInspectorSheet`.
3. **Band 3 — Payment Queues (`6` cols / `6` cols balanced row):**
   * **Pending & Overdue Payments:** Card header with segmented filter (`All` | `Overdue` | `Pending`). Each row displays unit code + property short name, tenant name, status indicator (`9d overdue` in red or `Due in 2d` in orange), right-aligned remaining `₱` balance, and a direct `Pay` button that opens `RecordPaymentSheet` prefilled for that invoice. Capped cleanly at 5 visible rows with a `View all in Payments` link.
   * **Upcoming Rent Due Dates:** Chronological list of unpaid rent invoices due in the next 14 days (e.g., Dec 28, 2026 – Jan 10, 2027), showing due date badge, countdown (`Due in 1d`, `Due in 5d`), unit, tenant, expected `₱` amount, and quick `Record` action.
4. **Band 4 — Operations & Activity (`6` cols / `6` cols balanced row):**
   * **Recent Transactions:** Inset list of the latest 5 rent payments (tenant, unit, channel pill e.g. `GCash` / `BDO Transfer`, formatted date, right-aligned `+₱XX,XXX`). Clicking any row opens `TransactionReceiptSheet`. Footer links to `/payments`.
   * **Recent Tenant Concerns:** Card header with filter (`All` | `Open` | `In Progress` | `Resolved`) plus `+ Log` quick action. Each row shows priority dot (red urgent / orange normal / grey low), issue title, unit & tenant, category, status pill, and age. Clicking any row opens `ConcernInspectorSheet`. Footer links to `/concerns`.

### 3.3 Interactive Apple Sheets & Linked Routes
* **`RecordPaymentSheet`:** Modal/slide-over sheet with invoice picker (filtered to unpaid/partially paid invoices in current scope, or preselected from a row), editable payment amount (defaults to remaining balance; supports partial payments and validates `amount > 0`), payment method selector (`GCash`, `Maya`, `BDO Transfer`, `BPI Transfer`, `Cash`), payment date, optional reference number (auto-generated if blank), and optional note. Submitting atomically settles/reduces the invoice and logs the transaction.
* **`UnitInspectorSheet`:** Displays unit details (property, floor, room type, monthly rent, status switcher `Occupied` / `Vacant` / `Maintenance`), active tenant & lease dates (if occupied), open concerns for that unit, and recent payment history.
* **`ConcernInspectorSheet`:** Displays concern description, tenant & unit metadata, status segmented control (`Open` | `In Progress` | `Resolved`), priority selector, and editable owner resolution note; also supports creating a new concern.
* **`TransactionReceiptSheet`:** Clean Apple-style payment summary receipt (reference number, tenant, unit, building, billing month, payment channel, date/time, amount paid, and remaining invoice balance).
* **Linked Routes:**
  * `/properties` — Building cards with per-building revenue, collection rate, occupancy breakdown, and full interactive room grid.
  * `/tenants` — Searchable tenant directory with unit, lease dates, rent due day, and current payment standing.
  * `/payments` — Full invoices & transactions ledger with status filter (`All` | `Overdue` | `Pending` | `Upcoming` | `Paid`), search, and one-click `Record Payment`.
  * `/concerns` — Full tenant concerns board with status/priority filters, `+ Log Concern` button, and inline inspector sheet.

---

## 4. Domain Model, Seeded Portfolio & Derived Metrics

### 4.1 Core Types (`src/lib/domain/types.ts`)
```ts
export type PropertyId = string;
export type UnitStatus = 'occupied' | 'vacant' | 'maintenance';
export type InvoiceStatus = 'paid' | 'pending' | 'overdue' | 'upcoming';
export type PaymentMethod = 'GCash' | 'Maya' | 'BDO Transfer' | 'BPI Transfer' | 'Cash';
export type ConcernCategory = 'Plumbing' | 'Electrical' | 'Aircon' | 'Security' | 'Noise' | 'Lease';
export type ConcernPriority = 'urgent' | 'normal' | 'low';
export type ConcernStatus = 'open' | 'in_progress' | 'resolved';

export interface Property {
  id: PropertyId;
  name: string;
  shortName: string;
  address: string;
  city: string;
  floors: number;
}

export interface Unit {
  id: string;
  propertyId: PropertyId;
  code: string;
  floor: number;
  type: 'Studio' | '1BR' | '2BR';
  monthlyRent: number; // integer PHP
  status: UnitStatus;
}

export interface Tenant {
  id: string;
  propertyId: PropertyId;
  unitId: string;
  fullName: string;
  phone: string;
  email: string;
  leaseStart: string; // YYYY-MM-DD
  leaseEnd: string;   // YYYY-MM-DD
  rentDueDay: number; // 1..30
}

export interface RentInvoice {
  id: string;
  propertyId: PropertyId;
  unitId: string;
  tenantId: string;
  billingMonth: string; // YYYY-MM
  dueDate: string;      // YYYY-MM-DD
  amountDue: number;
  amountPaid: number;
}

export interface Transaction {
  id: string;
  invoiceId: string;
  propertyId: PropertyId;
  unitId: string;
  tenantId: string;
  paidAt: string; // ISO string
  amount: number;
  method: PaymentMethod;
  referenceNo: string;
  note?: string;
}

export interface TenantConcern {
  id: string;
  propertyId: PropertyId;
  unitId: string;
  tenantId: string;
  title: string;
  description: string;
  category: ConcernCategory;
  priority: ConcernPriority;
  status: ConcernStatus;
  createdAt: string;
  updatedAt: string;
  ownerNote: string;
}

export interface DwellioState {
  referenceDate: string; // '2026-12-27'
  lastUpdatedAt: string; // ISO string
  properties: Property[];
  units: Unit[];
  tenants: Tenant[];
  invoices: RentInvoice[];
  transactions: Transaction[];
  concerns: TenantConcern[];
}
```

### 4.2 Seeded Philippine Portfolio (`src/lib/domain/seed.ts`)
Deterministic dataset anchored to **`2026-12-27`** (`currentBillingMonth = '2026-12'`, `currentYear = '2026'`):
* **Acacia Residences** (Salcedo Village, Makati · 3 floors · **14 units**, `₱16,500–₱28,000/mo`): 13 occupied, 1 vacant (`304`).
* **Solana Heights** (Ortigas Center, Mandaluyong · 3 floors · **12 units**, `₱14,000–₱24,000/mo`): 10 occupied, 1 vacant (`203`), 1 maintenance (`302`).
* **Mabini Lofts** (Tomas Morato, Quezon City · 2 floors · **10 units**, `₱12,000–₱19,500/mo`): 9 occupied, 1 vacant (`205`).
* **Portfolio Total:** **36 units** — **32 occupied**, **3 vacant**, **1 maintenance** (**88.9% occupancy rate**).
* **Invoices & Transactions:**
  * Historical `2026-01` through `2026-11`: generated deterministically with realistic seasonal occupancy progression (29–33 leased units across the year) and 100% settled historical invoices, each backed 1:1 by a `Transaction` record so the 12-month chart and annual revenue reconcile to the exact peso without stale multi-month arrears cluttering December.
  * Active `2026-12` billing month (32 occupied units): 25 units paid in full, **4 overdue** invoices (due Dec 15–Dec 22, 5–12 days overdue, including 1 partial payment to exercise partial-balance math), and **3 pending** invoices (due Dec 28–Dec 30).
  * Next-cycle `2027-01` upcoming invoices: **5 upcoming** invoices due Jan 1–Jan 5, 2027 so the *Upcoming Rent Due Dates* module spans a complete 14-day horizon (`Dec 28, 2026 – Jan 10, 2027`, 8 bills total combining the 3 Dec pending bills and 5 Jan next-cycle bills).
* **Tenant Concerns:** 7 realistic apartment concerns across all 3 buildings (e.g., split-type AC leak, hallway breaker tripping, bathroom sink trap clog, balcony door lock alignment, parking gate remote sync) spanning `open` (3, including 1 urgent), `in_progress` (2), and `resolved` (2).

### 4.3 Derived Status & Reconciliation Rules (`src/lib/domain/metrics.ts`)
Invoice status is **always derived** from `(invoice, referenceDate)`—never stored redundantly:
* `remaining = Math.max(0, invoice.amountDue - invoice.amountPaid)`
* `remaining === 0` → `'paid'`
* `remaining > 0 && invoice.dueDate < referenceDate` → `'overdue'`
* `remaining > 0 && invoice.dueDate >= referenceDate && invoice.billingMonth === currentMonth` → `'pending'`
* `remaining > 0 && invoice.billingMonth > currentMonth` → `'upcoming'`

Key reconciliation invariants enforced by pure selectors and unit tests:
1. `monthlyExpectedIncome` = sum of `amountDue` for `2026-12` invoices (within selected property scope).
2. `monthlyCollectedIncome` = sum of `amountPaid` for `2026-12` invoices (equals the sum of `Transaction.amount` for `2026-12` invoices).
3. `monthlySeries` (12 items `Jan`–`Dec 2026`): `sum(series.expected) === annualExpectedIncome` and `sum(series.collected) === annualCollectedIncome`.
4. `overdueTotal + pendingTotal === monthlyExpectedIncome - monthlyCollectedIncome` (exact peso reconciliation for the active `2026-12` billing cycle; any overdue invoices from prior cycles would also roll into `overdueTotal`).
5. `upcomingDueDates` = unpaid invoices with `dueDate` in `[referenceDate, referenceDate + 14 days]`, sorted ascending by `dueDate`.
6. `occupancyRate` = `totalUnits === 0 ? 0 : (occupiedUnits / totalUnits) * 100`.
7. Recording a payment of `amount` on `invoiceId` validates `0 < amount <= remaining`, increments `invoice.amountPaid` by `amount`, appends a `Transaction` with `amount`, and updates `lastUpdatedAt`.

---

## 5. State Persistence, Error Handling & Edge Cases

* **Persistence:** `DwellioProvider` hydrates from `localStorage` key `dwellio.store.v1` on mount (avoiding SSR hydration mismatches by rendering the deterministic seed consistently on initial pass and reconciling stored deltas cleanly). If `localStorage` throws or contains malformed JSON/missing arrays, the app silently recovers to `createSeedState()`.
* **Form Validation:** `RecordPaymentSheet` rejects non-positive amounts, non-numeric input, or amounts exceeding the invoice's remaining balance with inline Apple-style error feedback tied via `aria-describedby`. `ConcernInspectorSheet` requires a non-empty title when creating a concern.
* **Empty & Zero States:** Every queue card (`Pending & Overdue`, `Upcoming Due Dates`, `Recent Transactions`, `Recent Tenant Concerns`) keeps its full frame and renders a concise empty state when 0 items match the filter; zero monetary figures display as `₱0` and zero percentages as `0.0%`.

---

## 6. Module Map & Testing Strategy

### 6.1 Directory Layout
```text
src/
  app/
    layout.tsx              # Root HTML, DwellioProvider, AppShell
    globals.css             # Tailwind v4 + Apple HIG Light/Dark CSS tokens
    page.tsx                # Owner Dashboard (/)
    properties/page.tsx     # Linked Properties & Room Matrix view
    tenants/page.tsx        # Linked Tenants directory view
    payments/page.tsx       # Linked Payments & Invoices ledger view
    concerns/page.tsx       # Linked Tenant Concerns board view
  lib/
    domain/
      types.ts              # Entities & action types
      format.ts             # PHP currency (₱), dates, countdowns, percentages
      seed.ts               # Deterministic 3-building / 36-unit dataset
      metrics.ts            # Pure selectors & reconciliation math
      reducer.ts            # Pure state transitions
      metrics.test.ts       # Vitest reconciliation & reducer test suite
    store/
      dwellio-provider.tsx  # Context, localStorage persistence, scope & sheet controls
  components/
    shell/
      app-shell.tsx         # Split-view sidebar, mobile drawer, unified toolbar
    ui/
      card.tsx              # Apple grouped container primitives
      segmented-control.tsx # Apple segmented picker
      sheet.tsx             # Accessible slide-over sheet (Esc close, focus management)
      badge.tsx             # Semantic status indicators
      empty-state.tsx       # Quiet empty states
    dashboard/
      financial-strip.tsx
      revenue-chart.tsx
      occupancy-matrix.tsx
      pending-overdue-card.tsx
      upcoming-dues-card.tsx
      recent-transactions-card.tsx
      tenant-concerns-card.tsx
    sheets/
      record-payment-sheet.tsx
      unit-inspector-sheet.tsx
      concern-inspector-sheet.tsx
      transaction-receipt-sheet.tsx
```

### 6.2 Verification Plan
1. **Unit Tests (Vitest):** Test `createSeedState()`, `deriveInvoiceStatus()`, `selectDashboardMetrics()` (all-properties and single-property scopes), full and partial `RECORD_PAYMENT` reconciliation, `UPDATE_CONCERN_STATUS`, `ADD_CONCERN`, `UPDATE_UNIT_STATUS`, and malformed storage fallback.
2. **Typecheck & Production Build:** `npx tsc --noEmit` and `npm run build` must succeed with zero errors.
3. **Real-Browser Visual & Interactive Check:** Serve the production build (`npm run start`), test core interactive workflows (recording a payment and confirming live KPI/chart updates, resolving a concern, toggling `Monthly`/`Annual`, switching property scope, toggling Dark Mode), and capture/inspect screenshots at `1440px`, `768px`, and `390px` to verify Apple HIG visual polish, tabular alignment, contrast, and responsive integrity.
