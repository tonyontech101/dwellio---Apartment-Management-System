'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import {
  BadgeCheck,
  Bell,
  Building2,
  CreditCard,
  Download,
  LayoutGrid,
  MessageSquareWarning,
  Plus,
  RefreshCw,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import { formatTimeStamp } from '@/lib/domain/format';
import type { RevenuePeriod } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { PortalFrame, type PortalNavGroup } from '@/components/shell/portal-frame';
import { SegmentedControl } from '@/components/ui/segmented-control';

const ROUTE_META: Record<string, { title: string }> = {
  '/owner': { title: 'Owner Dashboard' },
  '/owner/properties': { title: 'Properties & Units' },
  '/owner/tenants': { title: 'Tenants' },
  '/owner/payments': { title: 'Payments & Ledger' },
  '/owner/finances': { title: 'Financial Management' },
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

  const pageTitle = ROUTE_META[pathname]?.title ?? 'Owner Dashboard';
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
        return {
          label: 'Record Expense',
          icon: Plus,
          onClick: () => openSheet({ type: 'add-expense' }),
        };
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

  const PrimaryActionIcon = primaryAction.icon;
  const showPeriodControl = pathname === '/owner' || pathname === '/owner/finances';

  const sidebarExtra = (
    <div>
      <div className="px-2.5 pb-1 text-[13px] font-medium text-[var(--text-secondary)]">
        Portfolio scope
      </div>
      <ul className="space-y-0.5">
        <li>
          <button
            type="button"
            onClick={() => setScope('all')}
            aria-pressed={scope === 'all'}
            className={`flex h-8 w-full items-center justify-between gap-2 rounded-[8px] px-2.5 text-left text-[13px] transition-colors cursor-pointer ${
              scope === 'all'
                ? 'bg-[var(--bg-active-nav)] font-medium text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="truncate">All Properties</span>
            <span className="num text-[13px] text-[var(--text-secondary)]">
              {state.units.length}
            </span>
          </button>
        </li>
        {state.properties.map((prop) => {
          const count = state.units.filter((u) => u.propertyId === prop.id).length;
          const active = scope === prop.id;
          return (
            <li key={prop.id}>
              <button
                type="button"
                onClick={() => setScope(prop.id)}
                aria-pressed={active}
                className={`flex h-8 w-full items-center justify-between gap-2 rounded-[8px] px-2.5 text-left text-[13px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-active-nav)] font-medium text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="truncate">{prop.name}</span>
                <span className="num text-[13px] text-[var(--text-secondary)]">
                  {count}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  const toolbarRight = (
    <>
      <button
        type="button"
        onClick={touchSync}
        title="Refresh real-time snapshot"
        className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-2.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-[var(--tint-green)]"
        />
        <span className="num">Live · {formatTimeStamp(state.lastUpdatedAt)}</span>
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

      <button
        type="button"
        onClick={primaryAction.onClick}
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
      >
        <PrimaryActionIcon className="h-4 w-4" strokeWidth={2} />
        <span>{primaryAction.label}</span>
      </button>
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
