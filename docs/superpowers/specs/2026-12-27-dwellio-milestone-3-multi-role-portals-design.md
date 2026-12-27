# Dwellio — Milestone 3: Multi-Role Portals & Authority Separation Design Spec

**Date:** 2026-12-27
**Status:** Approved for Implementation
**Extends:** Milestone 1 (`Owner Dashboard`) & Milestone 2 (`Full Owner Operations & Finance`)
**Stack:** Next.js 15 (App Router, TypeScript), React 19, Tailwind CSS v4, `lucide-react`, Vitest
**Storage Key:** `dwellio.store.v3`

---

## 1. Purpose & Authority Separation

Separate **Dwellio — Apartment Management (SaaS)** into four strictly scoped user portals with distinct URL namespaces, dedicated Apple HIG shells, real role-based permissions, and live cross-portal data synchronization:

| Authority | Route Namespace | Dedicated Shell | Core Responsibility |
| --- | --- | --- | --- |
| **Portal Launcher** | `/` | Standalone centered Apple HIG entry screen (no sidebar) | Enter any of the 4 portals as a chosen demo account |
| **Property Owner** | `/owner/*` | `OwnerShell` | Full property, tenant, billing, payment verification, expense/profit, staff RBAC, concern, notification & plan management |
| **Staff** | `/staff-portal/*` | `StaffShell` | Daily operations scoped strictly to `assignedPropertyIds` & `StaffPermissions` (payment verification, maintenance, notices) |
| **Tenant** | `/tenant/*` | `TenantShell` | Single-tenant isolated portal: own lease & balance, online rent payment submission, receipts, reminders, standard & **anonymous** concerns |
| **Super Admin** | `/admin/*` | `AdminShell` | SaaS platform management: client organizations, MRR/ARR, 4-tier subscription analytics, client onboarding, plan upgrades & suspension, platform audit |

Legacy Milestone 1–2 top-level routes (`/properties`, `/tenants`, `/payments`, `/finances`, `/concerns`, `/notifications`, `/staff`, `/account`) redirect cleanly to `/owner/*` so no links break.

Every portal sidebar includes a clean **Switch Portal** control returning to `/` (or switching roles directly) alongside Light/Dark/Auto appearance and Reset Demo Data.

---

## 2. Domain Extensions (`src/lib/domain/`, `dwellio.store.v3`)

### 2.1 Anonymous Concerns
* `TenantConcern.isAnonymous?: boolean` and `AddConcernPayload.isAnonymous?: boolean`.
* Seed adds `con-08` (`"Late-night corridor noise near stairwell"`, `Noise`, `open`, `isAnonymous: true`, `prop-acacia`).
* Pure helper `maskConcernIdentity(concern, tenant, unit)`: returns `{ reporterLabel: 'Anonymous Resident', unitLabel: 'Unit hidden' }` when `concern.isAnonymous === true`, preserving building visibility for operational action while protecting resident identity in Owner and Staff views.

### 2.2 Online Payment Submission & Verification (`PaymentSubmission`)
* Statuses: `'pending_verification' | 'verified' | 'rejected'`.
* Seed includes 2 realistic `pending_verification` tenant submissions (`Clarisse Mendoza · Acacia 301 · ₱18,000 · GCash` and `Rafael Pascual · Solana 204 · ₱24,000 · BPI Transfer`).
* Pure reducer transitions:
  * `SUBMIT_TENANT_PAYMENT`: validates `0 < amount <= remaining` and non-empty `referenceNo`; creates `pending_verification` submission, appends `ActivityLogEntry`, notifies Owner/Staff.
  * `VERIFY_PAYMENT_SUBMISSION`: transitions submission to `'verified'`, applies payment amount to `invoice.amountPaid`, records settled `Transaction`, creates `payment_confirmation` notification, appends `ActivityLogEntry` with `reviewedBy` actor.
  * `REJECT_PAYMENT_SUBMISSION`: transitions submission to `'rejected'` with `reviewNote`, sends rejection notice to tenant, appends `ActivityLogEntry`.

### 2.3 SaaS Client Management & Super Admin Metrics (`SaaSClient`, `admin-metrics.ts`)
* Seed includes 6 Philippine apartment SaaS client organizations:
  1. `Dwellio Residences` (`isPrimaryWorkspace: true`, synced live with `state.subscription`, `state.properties`, `state.units`, and active tenants)
  2. `MetroStay Dormitel` (Manila · `Business` · 79/100 tenants · `active`)
  3. `Cedar Court Apartments` (Cebu · `Professional` · 26/30 tenants · `active`)
  4. `Narra Suites & Boarding` (QC · `Professional` · 29/30 tenants · `past_due`)
  5. `Baguio Pine Studios` (Baguio · `Starter` · 9/10 tenants · `active`)
  6. `Vigan Heritage Rooms` (Vigan · `Free` · 3/3 tenants · `trial`)
* Pure selector `selectAdminMetrics(state)` computes:
  * Live-synced client records (`clients`)
  * `activeMRR` (sum of monthly plan price across `active` clients), `atRiskMRR` (`past_due` clients), `projectedARR = activeMRR * 12`
  * `activeClientsCount`, `trialClientsCount`, `pastDueClientsCount`, `suspendedClientsCount`, `totalPlatformTenants`, `totalPlatformUnits`
  * `planBreakdown` (per tier: client count, MRR, active tenants, share %)
  * `capacityAlerts` (clients at >= 85% tenant capacity)
* Super Admin reducer actions: `ADMIN_ADD_CLIENT`, `ADMIN_UPDATE_CLIENT_PLAN` (syncs `state.subscription.planId` when `isPrimaryWorkspace`), `ADMIN_UPDATE_CLIENT_STATUS`.

### 2.4 Staff RBAC & Tenant Isolation Selectors (`src/lib/domain/portal-metrics.ts`)
* `selectStaffMetrics(state, staffId)`: filters units, invoices, pending payment submissions, concerns, and notifications strictly to `staff.assignedPropertyIds`, and computes permission flags from `staff.permissions`.
* `selectTenantMetrics(state, tenantId)`: returns ONLY that single tenant's profile, property, unit, invoices (current balance, upcoming dues, historical bills), payment submissions, settled transactions/receipts, submitted concerns (including their own anonymous ones), and building/global notices. Zero cross-tenant leakage.

---

## 3. Portal Layouts & Route Map

* **`src/app/layout.tsx`:** Root HTML + `<DwellioProvider>{children}<SheetHost /></DwellioProvider>` (no forced Owner sidebar on root).
* **`src/components/shell/portal-frame.tsx`:** Shared reusable Apple HIG Split-View frame (brand mark, authority badge, grouped nav items, optional scope/persona picker slot, appearance switcher, Reset Demo Data, Switch Portal link to `/`, sticky toolbar, mobile drawer).
* **`/` (`src/app/page.tsx`):** Clean Apple HIG Portal Launcher showing the 4 authority cards with live stats (e.g., pending verifications, active tenants, platform MRR) and direct persona entry buttons.
* **`/owner/*` (`src/app/owner/layout.tsx` + 9 routes):** Full Owner suite (`/owner`, `/owner/properties`, `/owner/tenants`, `/owner/payments` + Payment Verification tab/queue, `/owner/finances`, `/owner/concerns` with anonymous masking, `/owner/notifications`, `/owner/staff`, `/owner/account`).
* **`/staff-portal/*` (`src/app/staff-portal/layout.tsx` + 4 routes):**
  * `/staff-portal` — Daily Operations Overview (scoped to assigned buildings & permissions)
  * `/staff-portal/payments` — Payment Verification Queue (`Verify` / `Reject` tenant submissions + manual recording when `recordPayments` is enabled; locked state when unauthorized)
  * `/staff-portal/maintenance` — Assigned Maintenance & Tenant Concerns (with anonymous masking; status updates when `resolveConcerns` is enabled)
  * `/staff-portal/notices` — Building Reminders & Announcements (when `sendNotifications` is enabled)
* **`/tenant/*` (`src/app/tenant/layout.tsx` + 4 routes):**
  * `/tenant` — Resident Home (My Unit & Lease card, Current Balance Due, Pay Rent Online CTA, Recent Receipts, Recent Notices)
  * `/tenant/payments` — My Rent Bills, **Pay Rent Online** form/sheet (GCash / Maya / BDO / BPI + reference # → `pending_verification`), Pending Submissions status tracker, and Settled Receipts
  * `/tenant/concerns` — My Concerns + **Report Concern** form with explicit **Submit Anonymously** Apple toggle
  * `/tenant/notices` — Building announcements, rent reminders, and payment confirmations for this tenant
* **`/admin/*` (`src/app/admin/layout.tsx` + 4 routes):**
  * `/admin` — Super Admin SaaS Overview (Platform MRR, ARR, Active Clients, Total Platform Tenants, Plan Revenue Breakdown bar visual, Capacity Alerts, Recent Client Activity)
  * `/admin/clients` — Subscribed Clients Directory (filter by plan/status, search, Onboard New Client sheet/form, Change Plan, Suspend/Reactivate)
  * `/admin/plans` — 4-Tier SaaS Plan Matrix (`Free`, `Starter`, `Professional`, `Business`), per-tier revenue, tenant utilization, and feature summary
  * `/admin/system` — Platform Usage, Isolation Summary, Capacity Warnings & Audit Trail

---

## 4. Verification Plan

1. **Vitest (`portal-workflows.test.ts` + all existing 21 tests):**
   - Tenant payment submission → Staff/Owner verification updates invoice, revenue, transactions, and notifications atomically; rejection preserves balance and logs review note.
   - Anonymous concern masking hides tenant name & unit in Owner/Staff views while retaining building attribution.
   - Staff RBAC scoping restricts buildings and permissions per staff member.
   - Tenant isolation returns zero records from other tenants.
   - Super Admin MRR/ARR calculation, primary workspace sync on `ADMIN_UPDATE_CLIENT_PLAN`, client onboarding, and suspension.
2. **Build & Real-Browser Visual Inspection:**
   - `npm test`, `npm run typecheck`, `npm run build` (clean rebuild).
   - Verify HTTP 200 across `/`, `/owner`, `/staff-portal`, `/tenant`, `/admin` and their sub-routes.
   - Run `lint.mjs --app src` (0 FAIL) and `inspect.mjs --app` across `/`, `/owner`, `/staff-portal`, `/tenant`, and `/admin` (`1440px`, `768px`, `390px`), inspect screenshots visually, and fix any issues.
