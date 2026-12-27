'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BadgeCheck,
  Bell,
  Building2,
  CreditCard,
  Download,
  LayoutGrid,
  Menu,
  MessageSquareWarning,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Sun,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { formatTimeStamp } from '@/lib/domain/format';
import type { RevenuePeriod, ThemeMode } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { SegmentedControl } from '@/components/ui/segmented-control';

const ROUTE_META: Record<string, { title: string }> = {
  '/': { title: 'Owner Dashboard' },
  '/properties': { title: 'Properties & Units' },
  '/tenants': { title: 'Tenants' },
  '/payments': { title: 'Payments & Ledger' },
  '/finances': { title: 'Financial Management' },
  '/concerns': { title: 'Tenant Concerns' },
  '/notifications': { title: 'Notifications' },
  '/staff': { title: 'Staff & Permissions' },
  '/account': { title: 'Subscription & Logs' },
};

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badge?: number;
  badgeTone?: 'red' | 'orange' | 'blue';
  badgeTitle?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

function DwellioMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="7"
        fill="var(--tint-blue)"
      />
      <path
        d="M8.25 19.75V12.4L14 8.25L19.75 12.4V19.75H16.25V15.2C16.25 14.0954 15.3546 13.2 14.25 13.2H13.75C12.6454 13.2 11.75 14.0954 11.75 15.2V19.75H8.25Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function AppShell({
  children,
  sheetHost,
}: {
  children: React.ReactNode;
  sheetHost?: React.ReactNode;
}) {
  const pathname = usePathname();
  const {
    state,
    metrics,
    unreadNotificationsCount,
    scope,
    setScope,
    period,
    setPeriod,
    theme,
    setTheme,
    openSheet,
    exportBackupJson,
    touchSync,
    resetDemoData,
  } = useDwellio();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  const pageTitle = ROUTE_META[pathname]?.title ?? 'Owner Dashboard';
  const scopeLabel = metrics.activeProperty
    ? `${metrics.activeProperty.name} · ${metrics.occupancy.totalUnits} units · ${metrics.activeProperty.city}`
    : `All Properties · ${metrics.propertyCount} buildings · ${metrics.occupancy.totalUnits} units`;

  const navGroups: NavGroup[] = [
    {
      label: 'Portfolio',
      items: [
        { href: '/', label: 'Overview', icon: LayoutGrid },
        { href: '/properties', label: 'Properties', icon: Building2 },
        { href: '/tenants', label: 'Tenants', icon: Users },
      ],
    },
    {
      label: 'Finance',
      items: [
        {
          href: '/payments',
          label: 'Payments',
          icon: CreditCard,
          badge: metrics.overdueCount > 0 ? metrics.overdueCount : undefined,
          badgeTone: 'red',
          badgeTitle: `${metrics.overdueCount} overdue`,
        },
        { href: '/finances', label: 'Finances', icon: Wallet },
      ],
    },
    {
      label: 'Operations',
      items: [
        {
          href: '/concerns',
          label: 'Concerns',
          icon: MessageSquareWarning,
          badge: metrics.openConcernsCount > 0 ? metrics.openConcernsCount : undefined,
          badgeTone: 'orange',
          badgeTitle: `${metrics.openConcernsCount} open`,
        },
        {
          href: '/notifications',
          label: 'Notifications',
          icon: Bell,
          badge:
            unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
          badgeTone: 'blue',
          badgeTitle: `${unreadNotificationsCount} unread`,
        },
        { href: '/staff', label: 'Staff', icon: UserCog },
      ],
    },
    {
      label: 'Account',
      items: [
        { href: '/account', label: 'Subscription & Logs', icon: BadgeCheck },
      ],
    },
  ];

  const primaryAction = (() => {
    switch (pathname) {
      case '/properties':
        return {
          label: 'Add Property',
          icon: Plus,
          onClick: () => openSheet({ type: 'property-form' }),
        };
      case '/tenants':
        return {
          label: 'Add Tenant',
          icon: Plus,
          onClick: () => openSheet({ type: 'add-tenant' }),
        };
      case '/finances':
        return {
          label: 'Record Expense',
          icon: Plus,
          onClick: () => openSheet({ type: 'add-expense' }),
        };
      case '/concerns':
        return {
          label: 'Log Concern',
          icon: Plus,
          onClick: () => openSheet({ type: 'new-concern' }),
        };
      case '/notifications':
        return {
          label: 'Send Notice',
          icon: Plus,
          onClick: () => openSheet({ type: 'send-notification' }),
        };
      case '/staff':
        return {
          label: 'Add Staff',
          icon: Plus,
          onClick: () => openSheet({ type: 'staff-form' }),
        };
      case '/account':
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

  const showPeriodControl = pathname === '/' || pathname === '/finances';

  const themeOptions: Array<{
    value: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'Auto', icon: Monitor },
  ];

  const sidebarBody = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3 shrink-0">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <DwellioMark />
          <div className="min-w-0">
            <div className="text-[15px] font-semibold leading-tight tracking-[-0.015em] text-[var(--text-primary)]">
              Dwellio
            </div>
            <div className="text-[13px] leading-tight text-[var(--text-secondary)] truncate">
              Apartment Management
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Scrollable Navigation & Scope */}
      <div className="flex-1 overflow-y-auto pb-3">
        <nav aria-label="Primary navigation" className="px-2.5 pt-1 space-y-4">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="px-2.5 pb-1 text-[13px] font-medium text-[var(--text-secondary)]">
                {group.label}
              </div>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  const badgeClass =
                    item.badgeTone === 'red'
                      ? 'bg-[var(--status-red-bg)] text-[var(--status-red-text)]'
                      : item.badgeTone === 'orange'
                        ? 'bg-[var(--status-orange-bg)] text-[var(--status-orange-text)]'
                        : 'bg-[var(--tint-blue-soft)] text-[var(--tint-blue-text)]';

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex h-9 items-center justify-between gap-2 rounded-[8px] px-2.5 text-[14px] transition-colors ${
                          active
                            ? 'bg-[var(--bg-active-nav)] font-medium text-[var(--text-primary)]'
                            : 'font-normal text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active
                                ? 'text-[var(--text-primary)]'
                                : 'text-[var(--text-tertiary)]'
                            }`}
                            strokeWidth={1.6}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span
                            title={item.badgeTitle}
                            className={`num inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[12px] font-medium ${badgeClass}`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Property Scope Switcher */}
        <div className="mt-5 border-t border-[var(--border-separator)] px-2.5 pt-4">
          <div className="px-2.5 pb-1 text-[13px] font-medium text-[var(--text-secondary)]">
            Portfolio scope
          </div>
          <ul className="space-y-0.5">
            <li>
              <button
                type="button"
                onClick={() => setScope('all')}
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
      </div>

      {/* Footer Utilities */}
      <div className="shrink-0 border-t border-[var(--border-separator)] px-3 py-3 space-y-2.5">
        <div
          role="group"
          aria-label="Appearance"
          className="grid grid-cols-3 gap-1 rounded-[8px] bg-[var(--bg-surface-secondary)] p-[2px] border border-[var(--border-separator)]"
        >
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value)}
                aria-pressed={active}
                className={`flex h-7 items-center justify-center gap-1 rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-separator)]'
                    : 'border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={resetDemoData}
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>Reset Demo Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Split-View Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-[240px] lg:flex-col border-r border-[var(--border-separator)] bg-[var(--bg-sidebar)]">
        {sidebarBody}
      </aside>

      {/* Mobile / Tablet Slide-Over Sidebar */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[var(--overlay-scrim)]"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-[264px] max-w-[82vw] flex-col border-r border-[var(--border-separator)] bg-[var(--bg-sidebar)]">
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-[240px]">
        {/* Unified Toolbar */}
        <header className="sticky top-0 z-20 border-b border-[var(--border-separator)] bg-[var(--bg-canvas)]">
          <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] lg:hidden cursor-pointer"
              >
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <div className="min-w-0">
                <h1 className="text-[22px] sm:text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)] truncate">
                  {pageTitle}
                </h1>
                <p className="text-[13px] text-[var(--text-secondary)] truncate">
                  {scopeLabel}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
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
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-5 sm:px-6 sm:py-6">
          {children}
        </main>
      </div>

      {sheetHost}
    </div>
  );
}
