# Dwellio — Milestone 3: Multi-Role Portals Implementation Plan

> **For agentic workers:** Executed in 2 stages using parallel subagents with strictly disjoint file ownership.

**Goal:** Separate Dwellio into 4 dedicated authority-scoped Next.js portals (`/owner/*`, `/staff-portal/*`, `/tenant/*`, `/admin/*`) with a clean Apple HIG Portal Launcher at `/`, live cross-portal workflows (tenant online payments → staff/owner verification, anonymous concerns, live staff RBAC, and Super Admin SaaS management), backed by `dwellio.store.v3`.

**Spec:** `docs/superpowers/specs/2026-12-27-dwellio-milestone-3-multi-role-portals-design.md`

---

### Stage 1: Platform Domain v3, Store & Reusable Portal Frame (1 Subagent)

**Owned Files:**
- `src/lib/domain/types.ts` (add `isAnonymous`, `PaymentSubmission`, `SaaSClient`, new actions)
- `src/lib/domain/seed.ts` (seed anonymous concern `con-08`, 2 `pending_verification` submissions, 6 `saasClients`)
- `src/lib/domain/portal-metrics.ts` (create — `maskConcernIdentity`, `selectStaffMetrics`, `selectTenantMetrics`)
- `src/lib/domain/admin-metrics.ts` (create — `selectAdminMetrics`)
- `src/lib/domain/reducer.ts` (implement `SUBMIT_TENANT_PAYMENT`, `VERIFY_PAYMENT_SUBMISSION`, `REJECT_PAYMENT_SUBMISSION`, `ADMIN_ADD_CLIENT`, `ADMIN_UPDATE_CLIENT_PLAN`, `ADMIN_UPDATE_CLIENT_STATUS`, `isAnonymous` support, `parseStoredState` v3)
- `src/lib/domain/portal-workflows.test.ts` (create TDD suite covering all Stage 1 workflows)
- `src/lib/store/dwellio-provider.tsx` (`dwellio.store.v3`, `activeStaffId`, `activeTenantId`, `adminMetrics`, new dispatchers)
- `src/components/shell/portal-frame.tsx` (create reusable Apple HIG Split-View frame for all 4 portals)
- `src/app/layout.tsx` (strip hardcoded `AppShell` so each portal mounts its own authority shell)

---

### Stage 2: Four Parallel Portal Subagents (Disjoint Directories)

1. **Owner Portal & Launcher Engineer:**
   - `src/app/page.tsx` (Portal Launcher `/`)
   - `src/components/shell/owner-shell.tsx` (Owner Split-View shell using `PortalFrame`, `/owner/*` links, pending verification badge)
   - `src/app/owner/layout.tsx` + `src/app/owner/page.tsx` + all 8 `/owner/*` subpages (`properties`, `tenants`, `payments` with Payment Verification queue, `finances`, `concerns` with anonymous masking, `notifications`, `staff`, `account`)
   - Update `src/components/dashboard/*` links (`/payments` → `/owner/payments`, `/concerns` → `/owner/concerns`) and anonymous concern display in `tenant-concerns-card.tsx`
   - Update `src/components/sheets/tenant-sheet.tsx` & `concern-inspector-sheet.tsx` (`/account` → `/owner/account`, anonymous masking)
   - Turn legacy top-level routes (`/properties`, `/tenants`, `/payments`, `/finances`, `/concerns`, `/notifications`, `/staff`, `/account`) into clean Next.js `redirect('/owner/...')`.

2. **Staff Portal Engineer:**
   - `src/components/shell/staff-shell.tsx` (Staff Split-View shell with staff persona picker & RBAC nav)
   - `src/app/staff-portal/layout.tsx`
   - `src/app/staff-portal/page.tsx` (Daily Operations Overview scoped to assigned properties & permissions)
   - `src/app/staff-portal/payments/page.tsx` (Payment Verification Queue: Verify/Reject + manual recording if permitted)
   - `src/app/staff-portal/maintenance/page.tsx` (Assigned Maintenance & Concerns with anonymous privacy + status management)
   - `src/app/staff-portal/notices/page.tsx` (Building Reminders & Announcements if permitted)

3. **Tenant Portal Engineer:**
   - `src/components/shell/tenant-shell.tsx` (Tenant Split-View shell with resident persona picker & strict isolation)
   - `src/app/tenant/layout.tsx`
   - `src/app/tenant/page.tsx` (Resident Home: Lease & Unit summary, Balance Due, Pay Rent Online, Recent Receipts, Recent Notices)
   - `src/app/tenant/payments/page.tsx` (My Bills, Pay Rent Online form creating `pending_verification`, Submission tracker, Settled Receipts)
   - `src/app/tenant/concerns/page.tsx` (My Concerns + Report Concern form with explicit **Submit Anonymously** toggle)
   - `src/app/tenant/notices/page.tsx` (Resident Notices & Reminders)

4. **Super Admin Engineer:**
   - `src/components/shell/admin-shell.tsx` (Super Admin Split-View shell for SaaS Operations)
   - `src/app/admin/layout.tsx`
   - `src/app/admin/page.tsx` (SaaS Overview: Platform MRR, ARR, Active Clients, Total Tenants, Plan Revenue Breakdown visual, Capacity Alerts, Recent Activity)
   - `src/app/admin/clients/page.tsx` (Client Organizations Directory: filter/search, Onboard New Client form, Change Plan, Suspend/Reactivate)
   - `src/app/admin/plans/page.tsx` (4-Tier SaaS Plan Analytics & Revenue Breakdown)
   - `src/app/admin/system/page.tsx` (Platform Health, Multi-Tenant Isolation Summary, Capacity Alerts & Audit Feed)

---

### Stage 3: Full Verification & Visual Inspection (Coordinator)
- Run `npm test`, `npm run typecheck`, clean `.next` + `npm run build`.
- Serve production build, check HTTP 200 across all portal routes, run `lint.mjs --app src` and `inspect.mjs --app` on `/`, `/owner`, `/staff-portal`, `/tenant`, and `/admin` at `1440px`, `768px`, and `390px`, visually inspect screenshots, polish any findings, and commit cleanly.
