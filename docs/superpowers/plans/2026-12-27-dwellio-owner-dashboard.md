# Dwellio — Apartment Management (Owner Dashboard) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **Dwellio — Apartment Management**, a Next.js App Router web application featuring an Apple HIG Owner Dashboard covering all 8 required apartment management functions, interactive slide-over inspector/action sheets, linked sidebar views, and a live reconciled Philippine Peso (`₱`) local data engine.

**Architecture:** Pure TypeScript domain layer (`src/lib/domain/`) holding normalized entities, deterministic 3-building / 36-unit Philippine Peso seed data, pure metric selectors, and a reducer wrapped in a `localStorage`-backed React provider (`src/lib/store/`). UI uses Tailwind CSS v4 with Apple HIG semantic Light/Dark CSS tokens, a responsive Split-View shell (`src/components/shell/`), custom accessible SVG charts (`src/components/dashboard/`), and slide-over Apple sheets (`src/components/sheets/`).

**Tech Stack:** Next.js (App Router, TypeScript), React 19, Tailwind CSS v4, `lucide-react`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-27-dwellio-owner-dashboard-design.md`

## Global Constraints

- App brand name: `Dwellio` with subtitle `Apartment Management`.
- Currency & locale: Philippine Peso (`₱`), realistic Metro Manila apartment rents (`₱12,000–₱28,000/mo`) across 3 buildings (`Acacia Residences` 14 units, `Solana Heights` 12 units, `Mabini Lofts` 10 units = 36 rooms total; seeded 32 occupied, 3 vacant, 1 maintenance = `88.9%`), anchored to `referenceDate = '2026-12-27'`.
- Persistence: Frontend-first `localStorage` (`dwellio.store.v1`) with deterministic seed fallback and one-click Reset Demo Data.
- Apple HIG styling: System SF Pro font stack, `tabular-nums` on every figure/date/percentage, right-aligned numeric columns, Light (default) + Dark + System theme support, WCAG AA `>= 4.5:1` text contrast, `14px` cards with `1px` hairline border and no resting shadow, `8px` controls, restrained semantic tints (`#007AFF` blue, `#34C759` green, `#FF9500` orange, `#FF3B30` red; high-contrast readable text variants on light surfaces).
- Banned UI patterns: No decorative gradients, no icons inside colored circles/squares on KPI cards, no KPI sparklines, no zebra-striped tables, no uppercase letter-spaced eyebrows, no rainbow charts, no resting shadows on cards, no font sizes below `11px` or KPI numbers `>= 48px`.
- Mathematical invariants: Every KPI, chart bar, badge count, and queue total is computed from the normalized state; `sum(monthlySeries.expected) === annualExpectedIncome`, `sum(monthlySeries.collected) === annualCollectedIncome`, `overdueTotal + pendingTotal === monthlyExpectedIncome - monthlyCollectedIncome`.

---

### Task 1: Project Scaffolding, Tailwind v4, Apple HIG Tokens & Vitest Setup

**Files:**
- Create: `package.json`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `postcss.config.mjs`
- Create: `vitest.config.ts`
- Create: `.gitignore`
- Create: `src/app/globals.css`

**Interfaces:**
- Produces: Runnable Next.js + Tailwind v4 + TypeScript + Vitest project with Apple HIG CSS custom properties (`--bg-canvas`, `--bg-sidebar`, `--bg-surface`, `--bg-surface-secondary`, `--border-separator`, `--border-control`, `--text-primary`, `--text-secondary`, `--text-tertiary`, `--tint-blue`, `--tint-blue-text`, `--status-green-bg/text`, `--status-orange-bg/text`, `--status-red-bg/text`) for `:root` and `:root[data-theme="dark"]`.

- [ ] **Step 1: Create `package.json`, build configs, `.gitignore`, and `vitest.config.ts`**

Create `package.json`:
```json
{
  "name": "dwellio",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "lucide-react": "^0.511.0",
    "next": "^15.3.3",
    "react": "^19.1.0",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.1.8",
    "@types/node": "^22.15.29",
    "@types/react": "^19.1.6",
    "@types/react-dom": "^19.1.5",
    "tailwindcss": "^4.1.8",
    "typescript": "^5.8.3",
    "vitest": "^3.2.2"
  }
}
```

Create `next.config.ts`:
```ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
```

Create `postcss.config.mjs`:
```js
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};

export default config;
```

Create `tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

Create `vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

Create `.gitignore`:
```text
node_modules/
.next/
out/
.taste-skill/
*.log
.DS_Store
```

- [ ] **Step 2: Install dependencies**

Run: `npm install`
Expected: Exit code 0, `node_modules` populated, `package-lock.json` created.

- [ ] **Step 3: Create `src/app/globals.css` with Apple HIG Light & Dark semantic tokens**

```css
@import "tailwindcss";

:root {
  color-scheme: light;
  --font-sf: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", system-ui, sans-serif;

  /* Apple HIG Grouped Light Surfaces */
  --bg-canvas: #f5f5f7;
  --bg-sidebar: #efeff4;
  --bg-surface: #ffffff;
  --bg-surface-secondary: #f2f2f7;
  --bg-hover: #eaeaef;
  --bg-active-nav: #e3e3e8;

  /* Borders & Hairlines */
  --border-separator: #e2e2e7;
  --border-row: #ececf0;
  --border-control: #d1d1d6;
  --chart-grid: #e5e5ea;

  /* Text Hierarchy (all >= 4.5:1 on white & #f5f5f7) */
  --text-primary: #1d1d1f;
  --text-secondary: #58585e;
  --text-tertiary: #636366;

  /* Apple Semantic Tints */
  --tint-blue: #007aff;
  --tint-blue-hover: #0066d6;
  --tint-blue-text: #005ecb;
  --tint-blue-soft: #eaf3ff;

  --tint-green: #28a745;
  --status-green-bg: #e8f7ed;
  --status-green-text: #146c2e;

  --tint-orange: #e07b00;
  --status-orange-bg: #fff4e5;
  --status-orange-text: #944a00;

  --tint-red: #d72c22;
  --status-red-bg: #ffeceb;
  --status-red-text: #a91b14;

  /* Unit Matrix Fills */
  --unit-occupied-bg: #e8f7ed;
  --unit-occupied-border: #b7e4c4;
  --unit-occupied-text: #146c2e;
  --unit-vacant-bg: #f2f2f7;
  --unit-vacant-border: #d8d8df;
  --unit-vacant-text: #58585e;
  --unit-maint-bg: #fff4e5;
  --unit-maint-border: #f5cfa0;
  --unit-maint-text: #944a00;

  /* Chart Fills */
  --chart-expected: #dedee4;
  --chart-collected: #007aff;
  --chart-collected-current: #005ecb;

  /* Radius System (3 values max) */
  --radius-card: 14px;
  --radius-control: 8px;
  --radius-pill: 999px;

  /* Overlay Elevation */
  --overlay-scrim: rgba(29, 29, 31, 0.28);
  --shadow-sheet: -12px 0 36px rgba(0, 0, 0, 0.14);
}

:root[data-theme="dark"] {
  color-scheme: dark;

  --bg-canvas: #000000;
  --bg-sidebar: #141416;
  --bg-surface: #1c1c1e;
  --bg-surface-secondary: #2c2c2e;
  --bg-hover: #262629;
  --bg-active-nav: #2c2c2e;

  --border-separator: #2c2c2e;
  --border-row: #262629;
  --border-control: #3a3a3c;
  --chart-grid: #2c2c2e;

  --text-primary: #f5f5f7;
  --text-secondary: #aeaeb2;
  --text-tertiary: #8e8e93;

  --tint-blue: #0a84ff;
  --tint-blue-hover: #3399ff;
  --tint-blue-text: #4da3ff;
  --tint-blue-soft: #102840;

  --tint-green: #30d158;
  --status-green-bg: #132d1c;
  --status-green-text: #4cd964;

  --tint-orange: #ff9f0a;
  --status-orange-bg: #33240d;
  --status-orange-text: #ffb340;

  --tint-red: #ff453a;
  --status-red-bg: #361717;
  --status-red-text: #ff6961;

  --unit-occupied-bg: #132d1c;
  --unit-occupied-border: #1e4b2e;
  --unit-occupied-text: #4cd964;
  --unit-vacant-bg: #242426;
  --unit-vacant-border: #3a3a3c;
  --unit-vacant-text: #aeaeb2;
  --unit-maint-bg: #33240d;
  --unit-maint-border: #5a3e14;
  --unit-maint-text: #ffb340;

  --chart-expected: #323236;
  --chart-collected: #0a84ff;
  --chart-collected-current: #4da3ff;

  --overlay-scrim: rgba(0, 0, 0, 0.56);
  --shadow-sheet: -12px 0 40px rgba(0, 0, 0, 0.55);
}

* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  background-color: var(--bg-canvas);
  color: var(--text-primary);
  font-family: var(--font-sf);
  font-size: 14px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.num {
  font-variant-numeric: tabular-nums;
}

button,
input,
select,
textarea {
  font-family: inherit;
}

:focus-visible {
  outline: 2px solid var(--tint-blue);
  outline-offset: 2px;
}
```

- [ ] **Step 4: Commit scaffolding**

Run:
```bash
git add package.json package-lock.json next.config.ts tsconfig.json postcss.config.mjs vitest.config.ts .gitignore src/app/globals.css
git commit -m "chore: scaffold Next.js app with Apple HIG tokens and Vitest"
```

---

### Task 2: Domain Types, Formatters & Deterministic Seed Portfolio (TDD)

**Files:**
- Create: `src/lib/domain/types.ts`
- Create: `src/lib/domain/format.ts`
- Create: `src/lib/domain/seed.ts`
- Test: `src/lib/domain/seed.test.ts`

**Interfaces:**
- Produces:
  - Types in `src/lib/domain/types.ts`: `Property`, `Unit`, `UnitStatus`, `Tenant`, `RentInvoice`, `InvoiceStatus`, `Transaction`, `PaymentMethod`, `TenantConcern`, `ConcernCategory`, `ConcernPriority`, `ConcernStatus`, `DwellioState`, `PropertyScope`, `RevenuePeriod`, `DwellioAction`
  - Formatters in `src/lib/domain/format.ts`: `formatPHP(amount: number): string`, `formatPHPCompact(amount: number): string`, `formatPercent(value: number): string`, `formatShortDate(isoDate: string): string`, `formatMonthLabel(yyyyMm: string): string`, `daysBetween(fromDate: string, toDate: string): number`, `formatDueCountdown(dueDate: string, referenceDate: string): string`
  - Seed builder in `src/lib/domain/seed.ts`: `REFERENCE_DATE = '2026-12-27'`, `CURRENT_BILLING_MONTH = '2026-12'`, `CURRENT_YEAR = '2026'`, `createSeedState(): DwellioState`

- [ ] **Step 1: Write `src/lib/domain/types.ts`**

Define all normalized entities and reducer action discriminated union (`RECORD_PAYMENT`, `UPDATE_CONCERN_STATUS`, `ADD_CONCERN`, `UPDATE_UNIT_STATUS`, `TOUCH_SYNC`, `RESET_DEMO_DATA`, `HYDRATE_STATE`).

- [ ] **Step 2: Write failing tests in `src/lib/domain/seed.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { createSeedState, CURRENT_BILLING_MONTH, REFERENCE_DATE } from './seed';
import { formatPHP, formatPHPCompact, formatDueCountdown } from './format';

describe('formatters', () => {
  it('formats PHP currency with peso sign and thousand separators', () => {
    expect(formatPHP(0)).toBe('₱0');
    expect(formatPHP(22500)).toBe('₱22,500');
    expect(formatPHP(645000)).toBe('₱645,000');
  });

  it('formats compact PHP ticks for chart axes', () => {
    expect(formatPHPCompact(0)).toBe('₱0');
    expect(formatPHPCompact(250000)).toBe('₱250k');
    expect(formatPHPCompact(1200000)).toBe('₱1.2M');
  });

  it('formats due countdown relative to reference date', () => {
    expect(formatDueCountdown('2026-12-27', REFERENCE_DATE)).toBe('Due today');
    expect(formatDueCountdown('2026-12-30', REFERENCE_DATE)).toBe('Due in 3d');
    expect(formatDueCountdown('2026-12-20', REFERENCE_DATE)).toBe('7d overdue');
  });
});

describe('createSeedState', () => {
  it('seeds 3 buildings and 36 units with 32 occupied, 3 vacant, 1 maintenance', () => {
    const state = createSeedState();
    expect(state.properties).toHaveLength(3);
    expect(state.units).toHaveLength(36);
    expect(state.units.filter((u) => u.status === 'occupied')).toHaveLength(32);
    expect(state.units.filter((u) => u.status === 'vacant')).toHaveLength(3);
    expect(state.units.filter((u) => u.status === 'maintenance')).toHaveLength(1);
    expect(state.tenants).toHaveLength(32);
  });

  it('reconciles every invoice amountPaid 1:1 with linked transactions', () => {
    const state = createSeedState();
    const txByInvoice = new Map<string, number>();
    for (const tx of state.transactions) {
      txByInvoice.set(tx.invoiceId, (txByInvoice.get(tx.invoiceId) ?? 0) + tx.amount);
    }
    for (const inv of state.invoices) {
      expect(txByInvoice.get(inv.id) ?? 0).toBe(inv.amountPaid);
    }
  });

  it('includes 4 overdue and 3 pending invoices in December 2026 plus 5 January 2027 upcoming bills', () => {
    const state = createSeedState();
    const dec = state.invoices.filter((i) => i.billingMonth === CURRENT_BILLING_MONTH);
    expect(dec).toHaveLength(32);
    const overdue = dec.filter((i) => i.amountPaid < i.amountDue && i.dueDate < REFERENCE_DATE);
    const pending = dec.filter((i) => i.amountPaid < i.amountDue && i.dueDate >= REFERENCE_DATE);
    const janUpcoming = state.invoices.filter((i) => i.billingMonth === '2027-01');
    expect(overdue).toHaveLength(4);
    expect(pending).toHaveLength(3);
    expect(janUpcoming).toHaveLength(5);
    expect(overdue.some((i) => i.amountPaid > 0)).toBe(true); // partial payment case
  });

  it('seeds 7 tenant concerns across open, in_progress, and resolved states', () => {
    const state = createSeedState();
    expect(state.concerns).toHaveLength(7);
    expect(state.concerns.filter((c) => c.status === 'open')).toHaveLength(3);
    expect(state.concerns.filter((c) => c.status === 'in_progress')).toHaveLength(2);
    expect(state.concerns.filter((c) => c.status === 'resolved')).toHaveLength(2);
  });
});
```

- [ ] **Step 3: Run test to verify it fails (RED)**

Run: `npm test`
Expected: FAIL (`format.ts` and `seed.ts` not found).

- [ ] **Step 4: Implement `src/lib/domain/format.ts` and `src/lib/domain/seed.ts`**

Build realistic Filipino tenant names, 3 Metro Manila apartment buildings (`Acacia Residences`, `Solana Heights`, `Mabini Lofts`), 36 rooms (`101`–`305`), deterministic Jan–Nov 2026 historical invoices (29–33 occupied units progressing across the year, 100% settled with matching transactions), Dec 2026 active invoices (25 paid, 4 overdue including 1 partial payment, 3 pending due Dec 28–30), 5 Jan 2027 upcoming invoices (Jan 1–5), and 7 tenant concerns.

- [ ] **Step 5: Run tests to verify they pass (GREEN)**

Run: `npm test`
Expected: PASS (all assertions green).

- [ ] **Step 6: Commit**

Run:
```bash
git add src/lib/domain/types.ts src/lib/domain/format.ts src/lib/domain/seed.ts src/lib/domain/seed.test.ts
git commit -m "feat(domain): add types, PHP formatters, and deterministic seed portfolio"
```

---

### Task 3: Pure Metrics Engine & State Reducer (TDD)

**Files:**
- Create: `src/lib/domain/metrics.ts`
- Create: `src/lib/domain/reducer.ts`
- Test: `src/lib/domain/metrics.test.ts`

**Interfaces:**
- Consumes: `src/lib/domain/types.ts`, `src/lib/domain/seed.ts`, `src/lib/domain/format.ts`
- Produces:
  - `deriveInvoiceStatus(invoice: RentInvoice, referenceDate: string, currentBillingMonth?: string): InvoiceStatus`
  - `selectDashboardMetrics(state: DwellioState, scope: PropertyScope): DashboardMetrics`
  - `dwellioReducer(state: DwellioState, action: DwellioAction): DwellioState`
  - `parseStoredState(raw: string | null): DwellioState`

- [ ] **Step 1: Write failing tests in `src/lib/domain/metrics.test.ts`**

Test:
1. `deriveInvoiceStatus` returns `'paid'`, `'overdue'`, `'pending'`, and `'upcoming'` accurately.
2. `selectDashboardMetrics(seed, 'all')` satisfies every reconciliation invariant:
   - `monthlySeries` has 12 entries (`2026-01`..`2026-12`)
   - `sum(monthlySeries.expected) === annualExpectedIncome`
   - `sum(monthlySeries.collected) === annualCollectedIncome`
   - `overdueTotal + pendingTotal === monthlyExpectedIncome - monthlyCollectedIncome`
   - `upcomingDueDates` returns all 8 unpaid bills due between `2026-12-27` and `2027-01-10` sorted ascending by `dueDate`
   - `occupancy.rate` equals `(32 / 36) * 100`
3. Single-property scoping (`'prop-acacia'`) filters every revenue, occupancy, queue, transaction, and concern metric strictly to that building while preserving all reconciliation invariants.
4. `dwellioReducer` with `RECORD_PAYMENT`:
   - Partial payment reduces `overdueTotal`, raises `monthlyCollectedIncome` and `annualCollectedIncome` by exact payment amount, and appends a linked `Transaction`.
   - Full settlement transitions invoice to `'paid'` and decrements `overdueCount`.
   - Invalid payment (`<= 0` or `> remaining`) leaves state unchanged.
5. `UPDATE_CONCERN_STATUS`, `ADD_CONCERN`, `UPDATE_UNIT_STATUS`, `RESET_DEMO_DATA`, and `parseStoredState` fallback on corrupt JSON.

- [ ] **Step 2: Run test to verify RED**

Run: `npm test`
Expected: FAIL (`metrics.ts` and `reducer.ts` missing).

- [ ] **Step 3: Implement `src/lib/domain/metrics.ts` and `src/lib/domain/reducer.ts`**

Keep every function pure, zero side effects, and return enriched rows (with joined `unit`, `property`, `tenant` labels) so UI components stay thin and readable.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test`
Expected: PASS (all unit tests green).

- [ ] **Step 5: Commit**

Run:
```bash
git add src/lib/domain/metrics.ts src/lib/domain/reducer.ts src/lib/domain/metrics.test.ts
git commit -m "feat(domain): implement reconciled metrics selectors and live reducer"
```

---

### Task 4: Live Store Provider, Apple HIG UI Primitives & Split-View Shell

**Files:**
- Create: `src/lib/store/dwellio-provider.tsx`
- Create: `src/components/ui/card.tsx`
- Create: `src/components/ui/segmented-control.tsx`
- Create: `src/components/ui/badge.tsx`
- Create: `src/components/ui/sheet.tsx`
- Create: `src/components/ui/empty-state.tsx`
- Create: `src/components/shell/app-shell.tsx`
- Create: `src/app/layout.tsx`

**Interfaces:**
- Produces:
  - `DwellioProvider`, `useDwellio()` returning `{ state, metrics, scope, setScope, period, setPeriod, theme, setTheme, activeSheet, openSheet, closeSheet, recordPayment, updateConcern, addConcern, updateUnitStatus, touchSync, resetDemoData }`
  - UI primitives: `Card`, `CardHeader`, `SegmentedControl`, `StatusBadge`, `SlideOverSheet`, `EmptyState`
  - `AppShell` wrapping all routes with Split-View sidebar (`240px`), Property Scope switcher, 5 routes with live overdue/open badges, mobile drawer (`< 1024px`), Light/Dark/System theme toggle, and unified toolbar.

- [ ] **Step 1: Implement `src/lib/store/dwellio-provider.tsx`**
  - Hydrates `dwellio.store.v1` and `dwellio.theme.v1` from `localStorage` inside `useEffect` (SSR-safe, zero hydration mismatch).
  - Applies `data-theme="dark"` on `document.documentElement` when Dark mode or OS prefers-color-scheme matches `system`.
  - Exposes typed `ActiveSheet` discriminated union (`record-payment`, `unit-inspector`, `concern-inspector`, `new-concern`, `transaction-receipt`, or `null`).

- [ ] **Step 2: Implement Apple HIG primitives in `src/components/ui/`**
  - `card.tsx`: crisp `14px` radius, `1px solid var(--border-separator)`, `var(--bg-surface)`, zero resting shadow.
  - `segmented-control.tsx`: Apple HIG segmented track (`var(--bg-surface-secondary)`, `8px` radius, white/elevated active pill with crisp border, `role="tablist"` / `aria-pressed` accessibility).
  - `badge.tsx`: Semantic status pills (`paid`, `overdue`, `pending`, `upcoming`, `open`, `in_progress`, `resolved`, `urgent`, `normal`, `low`) using WCAG AA high-contrast tint/text pairs.
  - `sheet.tsx`: Slide-over right sheet (`max-w-[440px] w-full`), `Esc` key dismissal, backdrop click dismissal, accessible `role="dialog" aria-modal="true"`.
  - `empty-state.tsx`: Quiet framed empty state with subtle dashed slot and single descriptive sentence.

- [ ] **Step 3: Implement `src/components/shell/app-shell.tsx` and `src/app/layout.tsx`**
  - Custom geometric SVG **Dwellio** monogram (arch/roof + doorway geometry in System Blue) next to `Dwellio` / `Apartment Management`.
  - Sidebar with Property Scope Switcher (`All Properties` + 3 buildings), 5 routes (`Overview`, `Properties`, `Tenants`, `Payments` + overdue count, `Concerns` + open count), Light/Dark/System segmented switcher, and `Reset Demo Data`.
  - Unified toolbar (`56px` height) with route `h1`, live scope subtitle, `Live · Updated HH:MM` freshness pill (clickable to ping live sync), `Monthly` / `Annual` segmented control (shown on `/`), and one System Blue `Record Payment` button.

- [ ] **Step 4: Run typecheck**

Run: `npm run typecheck`
Expected: Exit code 0 (zero errors; placeholder `src/app/page.tsx` created if needed or verified after Task 6).

- [ ] **Step 5: Commit**

Run:
```bash
git add src/lib/store src/components/ui src/components/shell src/app/layout.tsx
git commit -m "feat(shell): add Dwellio store provider, Apple HIG primitives, and split-view shell"
```

---

### Task 5: Owner Dashboard Core Financial Strip & Analytics Row

**Files:**
- Create: `src/components/dashboard/financial-strip.tsx`
- Create: `src/components/dashboard/revenue-chart.tsx`
- Create: `src/components/dashboard/occupancy-matrix.tsx`

**Interfaces:**
- Consumes: `useDwellio()` (`metrics`, `period`, `openSheet`)
- Produces:
  - `FinancialStrip`: Single grouped Apple card split by `1px` hairlines into 4 equal cells (collapses to 2x2 on tablet/mobile) answering: (1) Total Monthly / Annual Revenue (`28px` lead figure, companion period in subline), (2) Expected vs. Collected Rental Income (`₱` collected of `₱` expected + exact collection %), (3) Pending & Overdue Payments (`₱` total uncollected + overdue red count + pending orange count), (4) Room Occupancy Rate (`XX.X%` + `32 / 36 rooms` + vacant/maintenance count).
  - `RevenueChart`: Accessible SVG 12-month Expected vs. Collected paired/overlaid bar chart (`Jan`–`Dec 2026`), 4 clean horizontal gridlines with rounded `₱k` ticks, neutral Expected bar + System Blue Collected bar, interactive hover/focus bar showing exact month expected/collected/rate, header legend with matching swatches, and bottom annual summary footer.
  - `OccupancyMatrix`: Compact thin SVG ring (`88.9%`) + status breakdown + Dwellio's signature interactive Building Room Matrix grouped by building; clicking any unit cell opens `UnitInspectorSheet`.

- [ ] **Step 1: Implement `src/components/dashboard/financial-strip.tsx`**
- [ ] **Step 2: Implement `src/components/dashboard/revenue-chart.tsx`**
- [ ] **Step 3: Implement `src/components/dashboard/occupancy-matrix.tsx`**
- [ ] **Step 4: Verify TypeScript compilation**

Run: `npm run typecheck`
Expected: Exit code 0.

- [ ] **Step 5: Commit**

Run:
```bash
git add src/components/dashboard/financial-strip.tsx src/components/dashboard/revenue-chart.tsx src/components/dashboard/occupancy-matrix.tsx
git commit -m "feat(dashboard): add financial strip, SVG revenue chart, and occupancy room matrix"
```

---

### Task 6: Owner Dashboard Queues, Activity Rows & Overview Page Assembly

**Files:**
- Create: `src/components/dashboard/pending-overdue-card.tsx`
- Create: `src/components/dashboard/upcoming-dues-card.tsx`
- Create: `src/components/dashboard/recent-transactions-card.tsx`
- Create: `src/components/dashboard/tenant-concerns-card.tsx`
- Create: `src/app/page.tsx`

**Interfaces:**
- Consumes: `useDwellio()`, `Card`, `SegmentedControl`, `StatusBadge`, `EmptyState`, dashboard widgets from Task 5.
- Produces: Complete Owner Dashboard at `/` covering all 8 required functions in balanced, equal-height paired rows with zero dead space.

- [ ] **Step 1: Implement `pending-overdue-card.tsx`**
  - Segmented filter (`All` | `Overdue` | `Pending`) with live counts, capped at 5 rows (`View all in Payments` footer link), right-aligned tabular `₱` remaining balance, days overdue/remaining badge, and one-click `Pay` button opening `RecordPaymentSheet` prefilled for that invoice.
- [ ] **Step 2: Implement `upcoming-dues-card.tsx`**
  - Chronological next-14-days rent schedule (capped at 5 rows with total upcoming `₱` in header), date pill (`Dec 28`, `Jan 1`), countdown (`Due in 1d`), unit + tenant, right-aligned expected `₱`, and quick `Record` button.
- [ ] **Step 3: Implement `recent-transactions-card.tsx`**
  - Latest 5 transactions with tenant, unit + building, channel label (`GCash`, `BDO Transfer`, `Maya`, etc.), date, and right-aligned tabular `₱` amount; clicking any row opens `TransactionReceiptSheet`.
- [ ] **Step 4: Implement `tenant-concerns-card.tsx`**
  - Filter (`All` | `Open` | `In Progress` | `Resolved`), `+ Log` button in header, priority dot, concern title, unit & tenant, category, status badge, relative age; clicking any row opens `ConcernInspectorSheet`.
- [ ] **Step 5: Assemble `src/app/page.tsx`**
  - Combine Band 1 (`FinancialStrip`), Band 2 (`RevenueChart` 8 cols + `OccupancyMatrix` 4 cols), Band 3 (`PendingOverdueCard` 6 cols + `UpcomingDuesCard` 6 cols), Band 4 (`RecentTransactionsCard` 6 cols + `TenantConcernsCard` 6 cols). Ensure paired cards share balanced height cleanly (`flex flex-col` with `mt-auto` footer links only when needed, avoiding hollow gaps).
- [ ] **Step 6: Run `npm run typecheck`**

Run: `npm run typecheck`
Expected: Exit code 0.

- [ ] **Step 7: Commit**

Run:
```bash
git add src/components/dashboard src/app/page.tsx
git commit -m "feat(dashboard): assemble Owner Dashboard with payment queues, transactions, and concerns"
```

---

### Task 7: Interactive Apple Slide-Over Sheets

**Files:**
- Create: `src/components/sheets/record-payment-sheet.tsx`
- Create: `src/components/sheets/unit-inspector-sheet.tsx`
- Create: `src/components/sheets/concern-inspector-sheet.tsx`
- Create: `src/components/sheets/transaction-receipt-sheet.tsx`
- Create: `src/components/sheets/sheet-host.tsx`
- Modify: `src/components/shell/app-shell.tsx` (mount `<SheetHost />`)

**Interfaces:**
- Consumes: `useDwellio()`, `SlideOverSheet`, `StatusBadge`, `SegmentedControl`, formatters.
- Produces: Full interactive CRUD workflows backed by live reducer + `localStorage`:
  - Recording a full or partial payment immediately updates revenue KPIs, 12-month chart, overdue/pending queues, upcoming dues, sidebar badge, and recent transactions.
  - Changing a unit status immediately updates room occupancy rate and room matrix.
  - Logging or resolving a tenant concern immediately updates the concerns card and sidebar open count.

- [ ] **Step 1: Implement all 4 sheet components and `sheet-host.tsx`**
- [ ] **Step 2: Mount `<SheetHost />` inside `src/components/shell/app-shell.tsx`**
- [ ] **Step 3: Run `npm run typecheck` and `npm test`**

Run: `npm run typecheck; npm test`
Expected: Exit code 0, all tests passing.

- [ ] **Step 4: Commit**

Run:
```bash
git add src/components/sheets src/components/shell/app-shell.tsx
git commit -m "feat(sheets): add interactive Apple inspector and payment sheets"
```

---

### Task 8: Linked Sidebar Views (`/properties`, `/tenants`, `/payments`, `/concerns`)

**Files:**
- Create: `src/app/properties/page.tsx`
- Create: `src/app/tenants/page.tsx`
- Create: `src/app/payments/page.tsx`
- Create: `src/app/concerns/page.tsx`

**Interfaces:**
- Consumes: `useDwellio()`, `Card`, `SegmentedControl`, `StatusBadge`, `EmptyState`.
- Produces: Four clean, working secondary views matching Apple HIG styling and sharing the live store & inspector sheets so every sidebar destination is genuine and functional.

- [ ] **Step 1: Implement `/properties` (per-building occupancy, revenue, collection rate, and full clickable room grid)**
- [ ] **Step 2: Implement `/tenants` (searchable directory with building/unit, lease end date, monthly rent, rent due day, and current standing)**
- [ ] **Step 3: Implement `/payments` (segmented switch between `Invoices` and `Transactions`, status filters, search, and one-click `Record Payment` / `Receipt`)**
- [ ] **Step 4: Implement `/concerns` (status & priority filters, `+ Log Concern` CTA, clickable rows opening `ConcernInspectorSheet`)**
- [ ] **Step 5: Run `npm run typecheck` and `npm run build`**

Run: `npm run typecheck; npm run build`
Expected: Exit code 0, all 5 routes built cleanly.

- [ ] **Step 6: Commit**

Run:
```bash
git add src/app/properties src/app/tenants src/app/payments src/app/concerns
git commit -m "feat(routes): add linked Properties, Tenants, Payments, and Concerns views"
```

---

### Task 9: Full Verification, Real-Browser Visual Inspection & Polish

**Files:**
- Modify: any UI/CSS components needing spacing, contrast, alignment, or responsive fixes discovered in browser screenshots.

- [ ] **Step 1: Run automated verification suite**

Run: `npm test; npm run typecheck; npm run build`
Expected: 0 test failures, 0 TS errors, clean production build.

- [ ] **Step 2: Serve production build & run real-browser inspection**

Start `npm run start` on port `3000` (background task) and run:
- `node "C:\Users\My PC\.gemini\config\skills\design-taste-frontend\scripts\lint.mjs" --app src`
- `node "C:\Users\My PC\.gemini\config\skills\design-taste-frontend\scripts\inspect.mjs" --app http://localhost:3000 --out .taste-skill/inspect`

Also verify interactive flows in headless Chromium / Orca browser:
- Recording a payment updates Monthly Revenue, Collected Income, Pending/Overdue queue, and Recent Transactions immediately
- Switching `Monthly` / `Annual` segmented control updates revenue readout
- Switching property scope (`Acacia Residences`) filters all 8 modules consistently
- Resolving a tenant concern updates counts and status badge
- Dark mode renders cleanly with readable contrast across all cards and charts

- [ ] **Step 3: Open and inspect every screenshot (`1440px`, `768px`, `390px`)**

Read screenshots with `read_file` and verify:
- All 8 Owner Dashboard functions are clear, crisp, and mathematically reconciled
- No `FAIL` in `inspect.mjs --app`, no ragged card rows, no horizontal overflow, folded mobile navigation at `390px`, authentic Apple HIG polish.

- [ ] **Step 4: Apply any polish fixes, re-run full verification (`npm test; npm run typecheck; npm run build`), re-inspect screenshots, clean up `.taste-skill/` if untracked, stop background server, and commit**

Run:
```bash
git status
git add -A
git commit -m "polish(ui): refine Apple HIG alignment and responsive spacing"
```
