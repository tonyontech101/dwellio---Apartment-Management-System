'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { FinancialStrip } from '@/components/dashboard/financial-strip';
import { RevenueChart } from '@/components/dashboard/revenue-chart';
import { Building2, Home, Layers, Occupancy, Users } from '@/components/shell/nav-icons';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { formatPercent } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';

interface DashboardAction {
  count: number;
  label: string;
  href: string;
  tone: BadgeTone;
}

export default function OwnerDashboardPage() {
  const { pendingVerificationsCount, metrics } = useDwellio();
  const { occupancy } = metrics;
  const actions: DashboardAction[] = [
    {
      count: metrics.overdueCount,
      label: metrics.overdueCount === 1 ? 'Overdue invoice' : 'Overdue invoices',
      href: '/owner/payments?status=overdue',
      tone: 'red',
    },
    {
      count: pendingVerificationsCount,
      label: pendingVerificationsCount === 1 ? 'Payment awaiting approval' : 'Payments awaiting approval',
      href: '/owner/payments?tab=verifications&status=pending_verification',
      tone: 'orange',
    },
    {
      count: metrics.openConcernsCount,
      label: metrics.openConcernsCount === 1 ? 'Open tenant concern' : 'Open tenant concerns',
      href: '/owner/concerns?status=open',
      tone: 'orange',
    },
    {
      count: occupancy.maintenanceUnits,
      label: occupancy.maintenanceUnits === 1 ? 'Unit under maintenance' : 'Units under maintenance',
      href: '/owner/properties',
      tone: 'blue',
    },
  ];
  const activeActions = actions.filter((action) => action.count > 0);
  const portfolio = [
    { label: 'Properties', value: metrics.propertyCount, icon: Building2 },
    { label: 'Total units', value: occupancy.totalUnits, icon: Layers },
    { label: 'Occupied', value: occupancy.occupiedUnits, icon: Users },
    { label: 'Vacant', value: occupancy.vacantUnits, icon: Home },
    { label: 'Occupancy', value: formatPercent(occupancy.rate), icon: Occupancy },
  ];

  return (
    <div className="space-y-5">
      <FinancialStrip />
      <RevenueChart />
      <Card className="overflow-hidden">
        <CardHeader
          title="Action required"
          action={
            <span className="num text-[13px] text-[var(--text-secondary)]">
              {activeActions.length} {activeActions.length === 1 ? 'item' : 'items'}
            </span>
          }
        />
        <ul className="divide-y divide-[var(--border-row)] border-t border-[var(--border-row)]">
          {activeActions.map(({ count, label, href, tone }) => (
            <li key={href}>
              <Link href={href} className="flex items-center gap-3 px-5 py-3.5 hover:bg-[var(--bg-surface-secondary)] focus-visible:outline-offset-[-2px]">
                <StatusBadge label={String(count)} tone={tone} />
                <span className="flex-1">{label}</span>
                <ChevronRight aria-hidden="true" className="size-4 text-[var(--text-tertiary)]" />
              </Link>
            </li>
          ))}
          {!activeActions.length && (
            <li className="px-5 py-4 text-[var(--text-secondary)]">Nothing needs your attention right now.</li>
          )}
        </ul>
      </Card>
      <section aria-labelledby="portfolio-heading">
        <h2 id="portfolio-heading" className="mb-3 text-[15px] font-semibold">Portfolio</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {portfolio.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-[14px] border border-[var(--border-separator)] bg-[var(--bg-surface)] p-4 last:col-span-2 sm:last:col-span-1">
              <dt className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
                <Icon className="size-4 shrink-0 text-[var(--tint-blue-text)]" />
                {label}
              </dt>
              <dd className="num mt-2 text-[26px] font-semibold tracking-tight">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
