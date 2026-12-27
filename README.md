# Dwellio — Apartment Management System (SaaS)

## System Summary

**Dwellio** is a subscription-based **Apartment Management System (SaaS)** designed to digitalize and simplify daily operations for apartments, boarding houses, dormitories, and multi-building rental properties.

Instead of tracking leases, rent payments, expenses, and maintenance requests across spreadsheets and chat messages, Dwellio brings every stakeholder into one centralized platform with strict role-based separation:

* **Property Owners** monitor real-time occupancy, monthly/annual revenue, operating expenses, and net profit, generate monthly rent bills, manage rooms and leases, configure staff permissions, and oversee subscription limits.
* **Staff** handle day-to-day property operations—verifying online rent submissions, resolving maintenance issues, and sending building notices—scoped strictly to their assigned buildings and granted permissions.
* **Tenants** access a private resident portal to check lease details and balances, submit online rent payments (`GCash`, `Maya`, `BDO`, `BPI`), review settled receipts, receive reminders, and report maintenance issues or **anonymous concerns**.
* **Super Admins** oversee the SaaS platform itself—monitoring subscribed landlord organizations, recurring revenue (MRR/ARR), subscription capacity limits, and platform-wide audit activity.

Built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS v4** following **Apple Human Interface Guidelines (HIG)**, this frontend-first build runs locally with a deterministic, mathematically reconciled Philippine Peso (`₱`) portfolio persisted in `localStorage` so cross-portal workflows update live with zero external setup.

---

## Portals & Features

### 1. Property Owner Portal (`/owner/*`)
* **Owner Dashboard (`/owner`):** Real-time property overview, total monthly & annual revenue, expected vs. collected rental income (with 12-month interactive SVG bar chart), pending & overdue payments, room occupancy rate & interactive Building Room Matrix, recent transactions, recent tenant concerns, upcoming rent due dates, and pending payment verification alerts.
* **Properties & Units (`/owner/properties`):** Add/edit apartment buildings and individual units (`Studio`, `1BR`, `2BR`), monthly rent rates, and live room statuses (`Occupied`, `Vacant`, `Maintenance`).
* **Tenant Management (`/owner/tenants`):** High-visibility tenant directory search (name, unit, building, phone, email), lease agreements & security deposits, active vs. archived rental history, move-out workflow, and live subscription tenant capacity enforcement.
* **Billing & Payment Verification (`/owner/payments`):** Idempotent monthly batch bill generation, manual payment recording, **Payment Verification** queue (`Verify` or `Reject` tenant online submissions), and full settled transactions ledger with receipts.
* **Financial Management (`/owner/finances`):** 12-month Collected Revenue vs. Operating Expenses cashflow chart, category expense breakdown, reconciled **Net Profit** & profit margin, and operating expenses ledger.
* **Tenant Concerns (`/owner/concerns`):** Priority & status workflow (`Open` → `In Progress` → `Resolved`) with identity masking for anonymous resident reports (`Anonymous Resident · Unit hidden`).
* **Notifications (`/owner/notifications`):** Rent reminders, one-click overdue alerts, automatic payment confirmations, and building announcements.
* **Staff & Permissions (`/owner/staff`):** Manage personnel roles, building assignments, and granular RBAC permission switches.
* **Subscription & Activity Logs (`/owner/account`):** Active SaaS plan usage, plan switching with capacity guards, searchable audit trail recorded automatically on every mutation, and one-click JSON backup export.

### 2. Staff Portal (`/staff-portal/*`)
* Strictly scoped to each staff member's assigned buildings and granted permissions (`Property Manager`, `Billing Clerk`, `Caretaker`, `Maintenance Tech`).
* Includes **Operations Overview**, **Payment Verification** (`Verify & Settle` / `Reject`), **Maintenance & Concerns** (preserving anonymous resident privacy), and **Building Notices**, with access restrictions enforced for unauthorized routes.

### 3. Tenant Portal (`/tenant/*`)
* Single-tenant isolated resident workspace showing only the signed-in tenant's lease, balance due, receipts, concerns, and building notices.
* Supports **Pay Rent Online** (`GCash`, `Maya`, `BDO Transfer`, `BPI Transfer`) submitting payments into the live Staff/Owner verification queue, plus **Submit Concern** with an explicit **Submit anonymously** toggle.

### 4. Super Admin Console (`/admin/*`)
* **Platform Overview (`/admin`):** Active Platform MRR, Projected ARR, subscribed client organizations, managed tenants across all workspaces, plan revenue breakdown, and tenant capacity upgrade leads.
* **Subscribed Clients (`/admin/clients`):** Filter/search organizations, onboard new landlord clients, change plans (live-synced with `Dwellio Residences`), and suspend/reactivate accounts.
* **Plans & Revenue (`/admin/plans`):** 4-tier SaaS plan metrics and revenue reconciliation.
* **System & Audit (`/admin/system`):** Multi-tenant isolation summary, platform JSON backup export, and cross-role activity feed.

---

## SaaS Subscription Plans

| Plan | Monthly Price | Active Tenant Capacity |
| --- | --- | --- |
| **Free** | ₱0 | Up to 3 tenants |
| **Starter** | ₱299 | Up to 10 tenants |
| **Professional** | ₱699 | Up to 30 tenants |
| **Business** | ₱1,499 | Up to 100 tenants |

---

## Sample Login Credentials

Dwellio uses static demo authentication at `/login` with strict role route guards and **Sign Out** in every portal sidebar. See [`DEMO_ACCOUNTS.md`](./DEMO_ACCOUNTS.md) for full details.

| Authority | Username | Password | Portal Route |
| --- | --- | --- | --- |
| **Property Owner** | `owner` | `owner123` | `/owner` |
| **Staff (Property Manager)** | `staff` | `staff123` | `/staff-portal` |
| **Staff (Billing Clerk)** | `billing` | `staff123` | `/staff-portal` |
| **Staff (Caretaker)** | `caretaker` | `staff123` | `/staff-portal` |
| **Tenant (Resident)** | `tenant` | `tenant123` | `/tenant` |
| **Super Admin** | `admin` | `admin123` | `/admin` |

---

## Tech Stack & Project Structure

* **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict mode)
* **Styling:** Tailwind CSS v4 with semantic Apple HIG CSS tokens (`src/app/globals.css`), tabular numerals (`.num`), and `lucide-react` icons
* **Testing:** Vitest (`33` unit tests verifying revenue/profit reconciliation, idempotent billing, RBAC/tenant isolation, auth, and SaaS MRR math)

```text
src/
  app/
    login/                  # Static Sign-In page (/login)
    owner/                  # Property Owner portal (/owner/*)
    staff-portal/           # RBAC-enforced Staff portal (/staff-portal/*)
    tenant/                 # Isolated Tenant portal (/tenant/*)
    admin/                  # Super Admin SaaS console (/admin/*)
  components/
    auth/                   # RoleGuard route protection
    shell/                  # Shared PortalFrame + Owner/Staff/Tenant/Admin shells
    dashboard/              # Owner Dashboard KPI strip, SVG charts, matrices & queues
    finances/               # 12-month Revenue vs. Expenses cashflow chart
    sheets/                 # Slide-over Apple HIG CRUD & inspector sheets
    ui/                     # Reusable grouped cards, segmented controls, badges, sheets
  lib/
    domain/                 # Pure TypeScript types, seed portfolio, metrics, auth & reducer
    store/                  # DwellioProvider (localStorage persistence: dwellio.store.v3 & dwellio.auth.v1)
```

---

## Getting Started

### Prerequisites
* Node.js `20+` (tested on Node `22`)
* `npm`

### Install & Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser—you will be directed to `/login`.

### Scripts

```bash
npm run dev        # Start local development server
npm run build      # Create optimized production build
npm run start      # Serve production build
npm run typecheck  # Run TypeScript compiler check (tsc --noEmit)
npm test           # Run Vitest domain & reconciliation test suite
```

### Demo Data & Reset
All portals share the same persisted browser state (`localStorage` key `dwellio.store.v3`). Use **Reset Demo Data** in the bottom-left sidebar at any time to restore the initial 3-building, 36-unit seeded Philippine portfolio.
