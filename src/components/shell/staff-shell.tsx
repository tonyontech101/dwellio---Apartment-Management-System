'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Check,
  ClipboardList,
  CreditCard,
  Lock,
  Plus,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import { formatTimeStamp } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import {
  PortalFrame,
  type PortalNavGroup,
} from '@/components/shell/portal-frame';

const ROUTE_TITLES: Record<string, string> = {
  '/staff-portal': 'Operations Overview',
  '/staff-portal/payments': 'Payment Verification',
  '/staff-portal/maintenance': 'Maintenance & Concerns',
  '/staff-portal/notices': 'Building Notices',
};

export function StaffShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    staffMetrics,
    activeStaffId,
    setActiveStaffId,
    openSheet,
    touchSync,
  } = useDwellio();

  const staff = staffMetrics?.staff;
  const permissions = staffMetrics?.permissions;
  const assignedProperties = staffMetrics?.assignedProperties ?? [];

  const pageTitle = ROUTE_TITLES[pathname] ?? 'Staff Operations';
  const buildingSummary =
    assignedProperties.length > 0
      ? assignedProperties.map((p) => p.shortName).join(', ')
      : 'No assigned buildings';
  const pageSubtitle = staff
    ? `${staff.fullName} (${staff.role}) · ${buildingSummary} · ${staffMetrics?.units.length ?? 0} units`
    : 'Staff daily operations';

  const navGroups: PortalNavGroup[] = [
    {
      label: 'Daily Operations',
      items: [
        {
          href: '/staff-portal',
          label: 'Operations Overview',
          icon: ClipboardList,
        },
        {
          href: '/staff-portal/payments',
          label: 'Payment Verification',
          icon: CreditCard,
          badge:
            staffMetrics && staffMetrics.pendingSubmissions.length > 0
              ? staffMetrics.pendingSubmissions.length
              : undefined,
          badgeTone: 'red',
          badgeTitle: `${staffMetrics?.pendingSubmissions.length ?? 0} pending payment verifications`,
          disabled: !permissions?.recordPayments,
        },
        {
          href: '/staff-portal/maintenance',
          label: 'Maintenance & Concerns',
          icon: Wrench,
          badge:
            staffMetrics && staffMetrics.openConcernsCount > 0
              ? staffMetrics.openConcernsCount
              : undefined,
          badgeTone: 'orange',
          badgeTitle: `${staffMetrics?.openConcernsCount ?? 0} open concerns`,
          disabled: !permissions?.resolveConcerns,
        },
        {
          href: '/staff-portal/notices',
          label: 'Building Notices',
          icon: Bell,
          badge:
            staffMetrics && staffMetrics.unreadNotificationsCount > 0
              ? staffMetrics.unreadNotificationsCount
              : undefined,
          badgeTone: 'blue',
          badgeTitle: `${staffMetrics?.unreadNotificationsCount ?? 0} unread notices`,
          disabled: !permissions?.sendNotifications,
        },
      ],
    },
  ];

  const primaryAction = (() => {
    if (!permissions) return null;
    if (
      (pathname === '/staff-portal' || pathname === '/staff-portal/payments') &&
      permissions.recordPayments
    ) {
      return {
        label: 'Record Payment',
        onClick: () => openSheet({ type: 'record-payment' }),
      };
    }
    if (
      pathname === '/staff-portal/maintenance' &&
      permissions.resolveConcerns
    ) {
      return {
        label: 'Log Concern',
        onClick: () =>
          openSheet({
            type: 'new-concern',
            unitId: staffMetrics?.units[0]?.id,
          }),
      };
    }
    if (
      pathname === '/staff-portal/notices' &&
      permissions.sendNotifications
    ) {
      return {
        label: 'Send Notice',
        onClick: () => openSheet({ type: 'send-notification' }),
      };
    }
    return null;
  })();

  const permissionItems = permissions
    ? [
        { label: 'Record Payments', enabled: permissions.recordPayments },
        { label: 'Resolve Concerns', enabled: permissions.resolveConcerns },
        { label: 'Send Notices', enabled: permissions.sendNotifications },
      ]
    : [];

  const sidebarExtra = (
    <div className="space-y-3">
      <div>
        <label
          htmlFor="staff-account-switcher"
          className="block px-1 pb-1.5 text-[13px] font-medium text-[var(--text-secondary)]"
        >
          Active Staff Account
        </label>
        <select
          id="staff-account-switcher"
          value={activeStaffId}
          onChange={(e) => setActiveStaffId(e.target.value)}
          className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
        >
          {state.staff.map((member) => (
            <option key={member.id} value={member.id}>
              {member.fullName} ({member.role})
            </option>
          ))}
        </select>
      </div>

      {staff && (
        <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)] p-3 space-y-2.5">
          <div>
            <div className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
              {staff.role}
            </div>
            <div className="mt-0.5 text-[13px] text-[var(--text-secondary)] leading-snug">
              <span className="num font-medium text-[var(--text-primary)]">
                {assignedProperties.length}
              </span>{' '}
              {assignedProperties.length === 1 ? 'building' : 'buildings'}:{' '}
              {buildingSummary}
            </div>
          </div>

          <div className="border-t border-[var(--border-row)] pt-2">
            <div className="mb-1.5 text-[13px] font-medium text-[var(--text-secondary)]">
              Role permissions
            </div>
            <ul className="space-y-1">
              {permissionItems.map((perm) => (
                <li
                  key={perm.label}
                  className="flex items-center justify-between gap-2 text-[13px]"
                >
                  <span
                    className={
                      perm.enabled
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }
                  >
                    {perm.label}
                  </span>
                  {perm.enabled ? (
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--status-green-text)]">
                      <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                      <span>On</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                      <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span>Off</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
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
        <RefreshCw
          className="h-3.5 w-3.5 text-[var(--text-tertiary)]"
          strokeWidth={1.6}
        />
      </button>

      {primaryAction && (
        <button
          type="button"
          onClick={primaryAction.onClick}
          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          <span>{primaryAction.label}</span>
        </button>
      )}
    </>
  );

  return (
    <PortalFrame
      authorityLabel="Staff Portal"
      brandHref="/staff-portal"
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
