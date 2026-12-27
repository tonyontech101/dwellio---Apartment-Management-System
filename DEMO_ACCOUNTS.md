# Dwellio — Sample Login Credentials

Use these static accounts on the **Sign In** screen (`/login` or `/`) to test each authority portal in **Dwellio — Apartment Management (SaaS)**.

| Authority | Username | Password | Account & Scope | Portal Route |
| --- | --- | --- | --- | --- |
| **Property Owner** | `owner` | `owner123` | Dwellio Owner · Full portfolio (Acacia, Solana, Mabini · 36 units) | `/owner` |
| **Staff (Property Manager)** | `staff` | `staff123` | Elena Domingo · All 3 buildings · Full staff operations | `/staff-portal` |
| **Staff (Billing Clerk)** | `billing` | `staff123` | Grace Tolentino · All 3 buildings · Payments & notices (Maintenance restricted) | `/staff-portal` |
| **Staff (Caretaker)** | `caretaker` | `staff123` | Ramon Flores · Acacia & Solana only · Maintenance & notices (Payments restricted) | `/staff-portal` |
| **Tenant (Resident)** | `tenant` | `tenant123` | Marco Villanueva · Acacia Residences Unit 204 (single-tenant isolated) | `/tenant` |
| **Super Admin** | `admin` | `admin123` | Platform Admin · SaaS clients, 4-tier plans, MRR & system audit | `/admin` |

## Notes

- Usernames are case-insensitive; passwords are case-sensitive.
- Each account is locked to its own portal via `RoleGuard`. Visiting another authority's URL redirects back to your signed-in portal.
- Use **Sign Out** in the bottom-left sidebar to switch accounts.
- All portals share the same live `localStorage` state (`dwellio.store.v3`), so actions performed as a Tenant (e.g., submitting an online rent payment or anonymous concern) appear immediately when you sign in as Staff or Property Owner.
- Use **Reset Demo Data** in the sidebar at any time to restore the initial seeded dataset.
