'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Download,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { Building2, Layers, LayoutGrid, ShieldCheck } from './nav-icons';
import { formatPHP, formatTimeStamp } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { PortalFrame, type PortalNavGroup } from './portal-frame';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, adminMetrics, touchSync, exportBackupJson } = useDwellio();

  const pageMeta = (() => {
    switch (pathname) {
      case '/admin/clients':
        return {
          title: 'Subscribed Clients',
          subtitle: `${adminMetrics.totalClientsCount} client organizations · ${adminMetrics.pastDueClientsCount} past due · ${adminMetrics.trialClientsCount} trial`,
        };
      case '/admin/plans':
        return {
          title: 'Plans & Revenue',
          subtitle: `4 SaaS tiers · Active MRR ${formatPHP(adminMetrics.activeMRR)} · Projected ARR ${formatPHP(adminMetrics.projectedARR)}`,
        };
      case '/admin/system':
        return {
          title: 'System & Audit',
          subtitle: `Multi-tenant isolation active · ${state.activityLogs.length} audit events logged`,
        };
      default:
        return {
          title: 'Platform Overview',
          subtitle: `${adminMetrics.activeClientsCount} active client orgs · ${adminMetrics.totalPlatformTenants} managed tenants · Active MRR ${formatPHP(adminMetrics.activeMRR)}`,
        };
    }
  })();

  const navGroups: PortalNavGroup[] = [
    {
      label: 'SaaS Platform',
      items: [
        {
          href: '/admin',
          label: 'Platform Overview',
          icon: LayoutGrid,
        },
        {
          href: '/admin/clients',
          label: 'Subscribed Clients',
          icon: Building2,
          badge:
            adminMetrics.pastDueClientsCount > 0
              ? adminMetrics.pastDueClientsCount
              : undefined,
          badgeTone: 'red',
          badgeTitle: `${adminMetrics.pastDueClientsCount} past-due accounts`,
        },
        {
          href: '/admin/plans',
          label: 'Plans & Revenue',
          icon: Layers,
        },
        {
          href: '/admin/system',
          label: 'System & Audit',
          icon: ShieldCheck,
          badge:
            adminMetrics.capacityAlerts.length > 0
              ? adminMetrics.capacityAlerts.length
              : undefined,
          badgeTone: 'orange',
          badgeTitle: `${adminMetrics.capacityAlerts.length} clients near capacity`,
        },
      ],
    },
  ];

  const sidebarExtra = (
    <div>
      <div className="px-2.5 pb-2 text-[13px] font-medium text-[var(--text-secondary)]">
        SaaS Platform Status
      </div>
      <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-3 py-2.5 space-y-2">
        <div>
          <div className="text-[13px] text-[var(--text-secondary)]">
            Active MRR
          </div>
          <div className="num mt-0.5 text-[16px] font-semibold leading-tight tracking-[-0.015em] text-[var(--text-primary)]">
            {formatPHP(adminMetrics.activeMRR)}
          </div>
        </div>

        <div className="border-t border-[var(--border-row)] pt-2 space-y-1 text-[13px]">
          <div className="num font-medium text-[var(--text-primary)]">
            {adminMetrics.activeClientsCount} / {adminMetrics.totalClientsCount}{' '}
            active orgs
          </div>
          <div className="num text-[var(--text-secondary)]">
            {adminMetrics.totalPlatformTenants} managed tenants
          </div>
        </div>
      </div>
    </div>
  );

  const isSystemRoute = pathname === '/admin/system';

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

      {isSystemRoute ? (
        <button
          type="button"
          onClick={exportBackupJson}
          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="h-4 w-4" strokeWidth={2} />
          <span>Export Backup</span>
        </button>
      ) : (
        <Link
          href="/admin/clients?new=1"
          onClick={() => {
            if (pathname === '/admin/clients') {
              window.dispatchEvent(new CustomEvent('dwellio:admin-open-onboard'));
            }
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          <span>Onboard Client</span>
        </Link>
      )}
    </>
  );

  return (
    <PortalFrame
      authorityLabel="Super Admin"
      brandHref="/admin"
      navGroups={navGroups}
      sidebarExtra={sidebarExtra}
      pageTitle={pageMeta.title}
      pageSubtitle={pageMeta.subtitle}
      toolbarRight={toolbarRight}
    >
      {children}
    </PortalFrame>
  );
}
