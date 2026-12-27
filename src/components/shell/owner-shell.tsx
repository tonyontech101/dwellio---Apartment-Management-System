'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import {
  Download,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { BadgeCheck, Bell, Building2, ClipboardList, CreditCard, Layers, LayoutGrid, MessageSquareWarning, UserCog, Users, Wallet } from './nav-icons';
import { formatTimeStamp } from '@/lib/domain/format';
import type { RevenuePeriod } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { PortalFrame, type PortalNavGroup } from '@/components/shell/portal-frame';
import { SegmentedControl } from '@/components/ui/segmented-control';

const ROUTE_META: Record<string, { title: string }> = {
  '/owner': { title: 'Dashboard' },
  '/owner/properties': { title: 'Properties & Units' },
  '/owner/tenants': { title: 'Tenants' },
  '/owner/payments': { title: 'Payments & Ledger' },
  '/owner/finances': { title: 'Finance Overview' },
  '/owner/invoices': { title: 'Invoices' },
  '/owner/expenses': { title: 'Expenses' },
  '/owner/deposits': { title: 'Deposits' },
  '/owner/concerns': { title: 'Tenant Concerns' },
  '/owner/notifications': { title: 'Notifications' },
  '/owner/staff': { title: 'Staff & Permissions' },
  '/owner/account': { title: 'Subscription & Logs' },
};

export function OwnerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    metrics,
    unreadNotificationsCount,
    pendingVerificationsCount,
    scope,
    setScope,
    period,
    setPeriod,
    openSheet,
    exportBackupJson,
    touchSync,
  } = useDwellio();

  const pageTitle = ROUTE_META[pathname]?.title ?? 'Dashboard';
  const scopeLabel = metrics.activeProperty
    ? `${metrics.activeProperty.name} · ${metrics.occupancy.totalUnits} units · ${metrics.activeProperty.city}`
    : `All Properties · ${metrics.propertyCount} buildings · ${metrics.occupancy.totalUnits} units`;

  const paymentsAttentionCount = metrics.overdueCount + pendingVerificationsCount;
  const paymentsBadgeParts: string[] = [];
  if (metrics.overdueCount > 0) {
    paymentsBadgeParts.push(`${metrics.overdueCount} overdue`);
  }
  if (pendingVerificationsCount > 0) {
    paymentsBadgeParts.push(`${pendingVerificationsCount} pending verification`);
  }

  const navGroups: PortalNavGroup[] = [
    {
      label: 'Portfolio',
      items: [
        { href: '/owner', label: 'Overview', icon: LayoutGrid },
        { href: '/owner/properties', label: 'Properties', icon: Building2 },
        { href: '/owner/tenants', label: 'Tenants', icon: Users },
      ],
    },
    {
      label: 'Finance',
      items: [
        {
          href: '/owner/payments',
          label: 'Payments',
          icon: CreditCard,
          badge: paymentsAttentionCount > 0 ? paymentsAttentionCount : undefined,
          badgeTone: 'red',
          badgeTitle: paymentsBadgeParts.join(' · ') || undefined,
        },
        { href: '/owner/finances', label: 'Finances', icon: Wallet },
        { href: '/owner/invoices', label: 'Invoices', icon: ClipboardList },
        { href: '/owner/expenses', label: 'Expenses', icon: Layers },
        { href: '/owner/deposits', label: 'Deposits', icon: BadgeCheck },
      ],
    },
    {
      label: 'Operations',
      items: [
        {
          href: '/owner/concerns',
          label: 'Concerns',
          icon: MessageSquareWarning,
          badge: metrics.openConcernsCount > 0 ? metrics.openConcernsCount : undefined,
          badgeTone: 'orange',
          badgeTitle: `${metrics.openConcernsCount} open`,
        },
        {
          href: '/owner/notifications',
          label: 'Notifications',
          icon: Bell,
          badge:
            unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
          badgeTone: 'blue',
          badgeTitle: `${unreadNotificationsCount} unread`,
        },
        { href: '/owner/staff', label: 'Staff', icon: UserCog },
      ],
    },
    {
      label: 'Account',
      items: [
        {
          href: '/owner/account',
          label: 'Subscription & Logs',
          icon: BadgeCheck,
        },
      ],
    },
  ];

  const primaryAction = (() => {
    switch (pathname) {
      case '/owner/properties':
        return {
          label: 'Add Property',
          icon: Plus,
          onClick: () => openSheet({ type: 'property-form' }),
        };
      case '/owner/tenants':
        return {
          label: 'Add Tenant',
          icon: Plus,
          onClick: () => openSheet({ type: 'add-tenant' }),
        };
      case '/owner/finances':
      case '/owner/invoices':
      case '/owner/expenses':
      case '/owner/deposits':
        return null;
      case '/owner/concerns':
        return {
          label: 'Log Concern',
          icon: Plus,
          onClick: () => openSheet({ type: 'new-concern' }),
        };
      case '/owner/notifications':
        return {
          label: 'Send Notice',
          icon: Plus,
          onClick: () => openSheet({ type: 'send-notification' }),
        };
      case '/owner/staff':
        return {
          label: 'Add Staff',
          icon: Plus,
          onClick: () => openSheet({ type: 'staff-form' }),
        };
      case '/owner/account':
        return {
          label: 'Export Backup',
          icon: Download,
          onClick: exportBackupJson,
        };
      default:
        return {
          label: 'Record Payment',
          icon: Plus,
          onClick: () => openSheet({ type: 'record-payment' }),
        };
    }
  })();

  const PrimaryActionIcon = primaryAction?.icon;
  const showPeriodControl = ['/owner', '/owner/finances', '/owner/expenses'].includes(pathname);

  const sidebarExtra = (
    <select
      aria-label="Portfolio scope"
      value={scope}
      onChange={(event) => setScope(event.target.value)}
      className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-surface)] p-2 text-[13px]"
    >
      <option value="all">All properties</option>
      {state.properties.map((property) => (
        <option key={property.id} value={property.id}>{property.name}</option>
      ))}
    </select>
  );

  const toolbarRight = (
    <>
      <button
        type="button"
        onClick={touchSync}
        title={`Refresh, updated ${formatTimeStamp(state.lastUpdatedAt)}`}
        aria-label="Refresh snapshot"
        className="hidden sm:block p-2 cursor-pointer"
      >
        <RefreshCw className="h-3.5 w-3.5 text-[var(--text-tertiary)]" strokeWidth={1.6} />
      </button>

      {showPeriodControl && (
        <SegmentedControl<RevenuePeriod>
          ariaLabel="Revenue period"
          value={period}
          onChange={setPeriod}
          options={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'annual', label: 'Annual' },
          ]}
        />
      )}

      {primaryAction && PrimaryActionIcon && <button
        type="button"
        onClick={primaryAction.onClick}
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:opacity-85 transition-colors cursor-pointer whitespace-nowrap"
      >
        <PrimaryActionIcon className="h-4 w-4" strokeWidth={2} />
        <span>{primaryAction.label}</span>
      </button>}
    </>
  );

  return (
    <PortalFrame
      authorityLabel="Owner Portal"
      brandHref="/owner"
      navGroups={navGroups}
      sidebarExtra={sidebarExtra}
      pageTitle={pageTitle}
      pageSubtitle={scopeLabel}
      toolbarRight={toolbarRight}
    >
      {children}
    </PortalFrame>
  );
}
