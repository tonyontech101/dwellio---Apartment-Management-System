'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { formatPHP } from '@/lib/domain/format';
import { selectDashboardMetrics } from '@/lib/domain/metrics';
import type { StaffPermissions, ThemeMode } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { DwellioMark } from '@/components/shell/portal-frame';
import { StatusBadge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

const THEME_OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Auto', icon: Monitor },
];

const PERMISSION_KEYS: Array<keyof StaffPermissions> = [
  'manageProperties',
  'manageTenants',
  'recordPayments',
  'manageExpenses',
  'resolveConcerns',
  'sendNotifications',
];

export default function PortalLauncherPage() {
  const {
    state,
    staffMetrics,
    tenantMetrics,
    adminMetrics,
    activeStaffId,
    setActiveStaffId,
    activeTenantId,
    setActiveTenantId,
    theme,
    setTheme,
    resetDemoData,
  } = useDwellio();

  const portfolioMetrics = useMemo(
    () => selectDashboardMetrics(state, 'all'),
    [state]
  );

  const totalPendingVerifications = useMemo(
    () =>
      state.paymentSubmissions.filter(
        (s) => s.status === 'pending_verification'
      ).length,
    [state.paymentSubmissions]
  );

  const propertyById = useMemo(
    () => new Map(state.properties.map((p) => [p.id, p])),
    [state.properties]
  );

  const unitById = useMemo(
    () => new Map(state.units.map((u) => [u.id, u])),
    [state.units]
  );

  const activeTenants = useMemo(() => {
    return state.tenants
      .filter((t) => t.status === 'active')
      .slice()
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [state.tenants]);

  const selectedStaff = staffMetrics?.staff ?? state.staff[0] ?? null;

  const selectedStaffPermCount = useMemo(() => {
    if (!selectedStaff) return 0;
    return PERMISSION_KEYS.filter((k) => selectedStaff.permissions[k]).length;
  }, [selectedStaff]);

  const selectedStaffBuildingsLabel = useMemo(() => {
    if (!selectedStaff) return 'Unassigned';
    const assigned = selectedStaff.assignedPropertyIds
      .map((id) => propertyById.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    if (assigned.length === 0) return 'No buildings assigned';
    if (assigned.length === state.properties.length && assigned.length > 0) {
      return `All ${assigned.length} buildings`;
    }
    return assigned.map((p) => p.shortName).join(', ');
  }, [selectedStaff, propertyById, state.properties.length]);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Bar */}
      <header className="border-b border-[var(--border-separator)] bg-[var(--bg-canvas)]">
        <div className="mx-auto flex w-full max-w-[1080px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <DwellioMark />
            <div className="flex flex-wrap items-baseline gap-x-2 min-w-0">
              <span className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                Dwellio
              </span>
              <span className="text-[13px] text-[var(--text-secondary)]">
                Apartment Management SaaS
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label="Appearance"
            className="inline-grid grid-cols-3 gap-1 rounded-[8px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] p-[2px]"
          >
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  aria-pressed={active}
                  className={`flex h-7 items-center justify-center gap-1 rounded-[6px] px-2.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border border-[var(--border-separator)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Centered Launcher */}
      <main className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col justify-center px-5 py-8 sm:px-6 sm:py-10">
        <div className="mb-6">
          <h1 className="text-[24px] sm:text-[28px] font-semibold leading-tight tracking-[-0.025em] text-[var(--text-primary)]">
            Select a workspace portal
          </h1>
          <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
            All four authorities operate in separate URL scopes while sharing one live synchronized dataset.
          </p>
        </div>

        {/* 4 Balanced Portal Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* 1. Property Owner */}
          <Card className="flex h-full flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                  Property Owner
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                  Full portfolio operations, billing, finances, and staff RBAC
                </p>
              </div>
              <StatusBadge label="Owner" tone="blue" />
            </div>

            <div className="mt-4 flex-1 space-y-3 border-t border-[var(--border-row)] pt-4">
              <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-3.5 py-2.5">
                <div className="text-[13px] font-medium text-[var(--text-secondary)]">
                  Live portfolio snapshot
                </div>
                <div className="num mt-1 text-[14px] font-semibold text-[var(--text-primary)]">
                  {state.properties.length} buildings · {state.units.length} units ·{' '}
                  {formatPHP(portfolioMetrics.monthlyCollectedIncome)} Dec collected
                </div>
                <div className="num mt-1 text-[13px] text-[var(--text-secondary)]">
                  {totalPendingVerifications > 0 ? (
                    <span className="font-medium text-[var(--status-orange-text)]">
                      {totalPendingVerifications} pending{' '}
                      {totalPendingVerifications === 1
                        ? 'verification'
                        : 'verifications'}
                    </span>
                  ) : (
                    <span>All tenant payment submissions verified</span>
                  )}
                  {' · '}
                  {portfolioMetrics.openConcernsCount} open concerns
                </div>
              </div>

              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                Manage buildings and units, verify tenant online payments, track expenses and net profit, configure staff roles, and manage subscription capacity.
              </p>
            </div>

            <div className="mt-5 border-t border-[var(--border-row)] pt-4">
              <Link
                href="/owner"
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors"
              >
                <span>Open Owner Portal</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
              </Link>
            </div>
          </Card>

          {/* 2. Staff Portal */}
          <Card className="flex h-full flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                  Staff Portal
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                  Role-scoped daily operations limited to assigned buildings
                </p>
              </div>
              <StatusBadge label="Staff" tone="neutral" />
            </div>

            <div className="mt-4 flex-1 space-y-3 border-t border-[var(--border-row)] pt-4">
              <div>
                <label
                  htmlFor="launcher-staff-select"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]"
                >
                  Staff account
                </label>
                <select
                  id="launcher-staff-select"
                  value={activeStaffId}
                  onChange={(e) => setActiveStaffId(e.target.value)}
                  className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {state.staff.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.fullName} · {member.role}
                    </option>
                  ))}
                </select>
              </div>

              {selectedStaff && (
                <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-3.5 py-2.5 text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">
                      Assigned buildings
                    </span>
                    <span className="font-medium text-[var(--text-primary)]">
                      {selectedStaffBuildingsLabel}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">
                      Active permissions
                    </span>
                    <span className="num font-medium text-[var(--text-primary)]">
                      {selectedStaffPermCount} of {PERMISSION_KEYS.length} enabled
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 border-t border-[var(--border-row)] pt-4">
              <Link
                href="/staff-portal"
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors"
              >
                <span>Open Staff Portal</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
              </Link>
            </div>
          </Card>

          {/* 3. Tenant Portal */}
          <Card className="flex h-full flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                  Tenant Portal
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                  Single-resident lease, online rent payments, receipts, and concerns
                </p>
              </div>
              <StatusBadge label="Resident" tone="green" />
            </div>

            <div className="mt-4 flex-1 space-y-3 border-t border-[var(--border-row)] pt-4">
              <div>
                <label
                  htmlFor="launcher-tenant-select"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]"
                >
                  Resident account
                </label>
                <select
                  id="launcher-tenant-select"
                  value={activeTenantId}
                  onChange={(e) => setActiveTenantId(e.target.value)}
                  className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {activeTenants.map((tenant) => {
                    const prop = propertyById.get(tenant.propertyId);
                    const unit = unitById.get(tenant.unitId);
                    return (
                      <option key={tenant.id} value={tenant.id}>
                        {tenant.fullName} · {prop?.shortName ?? tenant.propertyId}{' '}
                        {unit?.code ?? ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              {tenantMetrics && (
                <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-3.5 py-2.5 text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">
                      Assigned unit
                    </span>
                    <span className="num font-medium text-[var(--text-primary)]">
                      {tenantMetrics.property.name} · Unit {tenantMetrics.unit.code}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">
                      Current balance due
                    </span>
                    <span
                      className={`num font-semibold ${
                        tenantMetrics.currentBalanceDue > 0
                          ? 'text-[var(--status-red-text)]'
                          : 'text-[var(--status-green-text)]'
                      }`}
                    >
                      {tenantMetrics.currentBalanceDue > 0
                        ? formatPHP(tenantMetrics.currentBalanceDue)
                        : '₱0 (Settled)'}
                    </span>
                  </div>
                </div>
              )}

              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                Pay rent online via GCash, Maya, or bank transfer, review settled receipts, and report maintenance issues or anonymous concerns.
              </p>
            </div>

            <div className="mt-5 border-t border-[var(--border-row)] pt-4">
              <Link
                href="/tenant"
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors"
              >
                <span>Open Tenant Portal</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
              </Link>
            </div>
          </Card>

          {/* 4. Super Admin Console */}
          <Card className="flex h-full flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                  Super Admin Console
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                  SaaS client governance, 4-tier subscription revenue, and platform health
                </p>
              </div>
              <StatusBadge label="Platform" tone="orange" />
            </div>

            <div className="mt-4 flex-1 space-y-3 border-t border-[var(--border-row)] pt-4">
              <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-3.5 py-2.5">
                <div className="text-[13px] font-medium text-[var(--text-secondary)]">
                  Live SaaS metrics
                </div>
                <div className="num mt-1 text-[14px] font-semibold text-[var(--text-primary)]">
                  {adminMetrics.activeClientsCount} active clients ·{' '}
                  {formatPHP(adminMetrics.activeMRR)}/mo MRR
                </div>
                <div className="num mt-1 text-[13px] text-[var(--text-secondary)]">
                  {adminMetrics.totalPlatformTenants} platform tenants across{' '}
                  {adminMetrics.totalClientsCount} client workspaces
                </div>
              </div>

              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                Onboard new landlord organizations, track recurring revenue and capacity alerts across plans, and review platform-wide audit events.
              </p>
            </div>

            <div className="mt-5 border-t border-[var(--border-row)] pt-4">
              <Link
                href="/admin"
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors"
              >
                <span>Open Super Admin</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
              </Link>
            </div>
          </Card>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[var(--border-separator)] bg-[var(--bg-canvas)]">
        <div className="mx-auto flex w-full max-w-[1080px] flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6 text-[13px] text-[var(--text-secondary)]">
          <span>
            Local demo environment · All portals share live persisted state
          </span>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
