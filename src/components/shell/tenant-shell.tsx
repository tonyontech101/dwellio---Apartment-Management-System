'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  CreditCard,
  Home,
  MessageSquarePlus,
  MessageSquareWarning,
} from 'lucide-react';
import { formatPHP } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { PortalFrame, type PortalNavGroup } from '@/components/shell/portal-frame';

const ROUTE_META: Record<string, { title: string }> = {
  '/tenant': { title: 'My Home' },
  '/tenant/payments': { title: 'My Payments' },
  '/tenant/concerns': { title: 'My Concerns' },
  '/tenant/notices': { title: 'Notices & Reminders' },
};

export function TenantShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, tenantMetrics, activeTenantId, setActiveTenantId } = useDwellio();

  const activeTenants = useMemo(
    () => state.tenants.filter((t) => t.status === 'active'),
    [state.tenants]
  );

  const propertyById = useMemo(
    () => new Map(state.properties.map((p) => [p.id, p])),
    [state.properties]
  );

  const unitById = useMemo(
    () => new Map(state.units.map((u) => [u.id, u])),
    [state.units]
  );

  const pageTitle = ROUTE_META[pathname]?.title ?? 'My Home';
  const pageSubtitle = tenantMetrics
    ? `${tenantMetrics.tenant.fullName} · ${tenantMetrics.property.name} · Unit ${tenantMetrics.unit.code}`
    : 'Resident portal';

  const overdueCount = tenantMetrics?.overdueInvoices.length ?? 0;
  const openConcernsCount = tenantMetrics?.openConcernsCount ?? 0;
  const unreadNoticesCount = tenantMetrics?.unreadNoticesCount ?? 0;
  const hasUnpaidBills = (tenantMetrics?.unpaidInvoices.length ?? 0) > 0;

  const navGroups: PortalNavGroup[] = [
    {
      label: 'My Residence',
      items: [
        {
          href: '/tenant',
          label: 'My Home',
          icon: Home,
        },
        {
          href: '/tenant/payments',
          label: 'My Payments',
          icon: CreditCard,
          badge: overdueCount > 0 ? overdueCount : undefined,
          badgeTone: 'red',
          badgeTitle: `${overdueCount} overdue`,
        },
        {
          href: '/tenant/concerns',
          label: 'My Concerns',
          icon: MessageSquareWarning,
          badge: openConcernsCount > 0 ? openConcernsCount : undefined,
          badgeTone: 'orange',
          badgeTitle: `${openConcernsCount} open`,
        },
        {
          href: '/tenant/notices',
          label: 'Notices',
          icon: Bell,
          badge: unreadNoticesCount > 0 ? unreadNoticesCount : undefined,
          badgeTone: 'blue',
          badgeTitle: `${unreadNoticesCount} unread`,
        },
      ],
    },
  ];

  const sidebarExtra = (
    <div className="space-y-3">
      <div>
        <label
          htmlFor="resident-account-select"
          className="block px-1 pb-1.5 text-[13px] font-medium text-[var(--text-secondary)]"
        >
          Resident Account
        </label>
        <select
          id="resident-account-select"
          value={activeTenantId}
          onChange={(e) => setActiveTenantId(e.target.value)}
          className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] text-[var(--text-primary)] cursor-pointer"
        >
          {activeTenants.map((tenant) => {
            const prop = propertyById.get(tenant.propertyId);
            const unit = unitById.get(tenant.unitId);
            const propShort = prop?.shortName ?? tenant.propertyId;
            const unitCode = unit?.code ?? '';
            return (
              <option key={tenant.id} value={tenant.id}>
                {tenant.fullName} · {propShort} {unitCode}
              </option>
            );
          })}
        </select>
      </div>

      {tenantMetrics && (
        <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)] p-3 space-y-1.5">
          <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
            {tenantMetrics.property.name}
          </div>
          <dl className="space-y-1 text-[13px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--text-secondary)]">Unit</dt>
              <dd className="num font-medium text-[var(--text-primary)]">
                Unit {tenantMetrics.unit.code}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--text-secondary)]">Room type</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {tenantMetrics.unit.type}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border-row)] pt-1.5">
              <dt className="text-[var(--text-secondary)]">Monthly rent</dt>
              <dd className="num font-semibold text-[var(--text-primary)]">
                {formatPHP(tenantMetrics.unit.monthlyRent)}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );

  const toolbarRight = (() => {
    if (pathname === '/tenant/concerns') {
      return (
        <a
          href="#report-concern-form"
          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors whitespace-nowrap"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Report Concern</span>
        </a>
      );
    }

    if (hasUnpaidBills) {
      if (pathname === '/tenant/payments') {
        return (
          <a
            href="#pay-rent-form"
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors whitespace-nowrap"
          >
            <CreditCard className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Pay Rent</span>
          </a>
        );
      }

      return (
        <Link
          href="/tenant/payments"
          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors whitespace-nowrap"
        >
          <CreditCard className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Pay Rent</span>
        </Link>
      );
    }

    return (
      <Link
        href="/tenant/concerns"
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors whitespace-nowrap"
      >
        <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={2} />
        <span>Report Concern</span>
      </Link>
    );
  })();

  return (
    <PortalFrame
      authorityLabel="Tenant Portal"
      brandHref="/tenant"
      navGroups={navGroups}
      sidebarExtra={sidebarExtra}
      pageTitle={pageTitle}
      pageSubtitle={pageSubtitle}
      toolbarRight={toolbarRight}
    >
      {children}
    </PortalFrame>
  );
}
