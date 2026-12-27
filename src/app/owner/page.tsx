'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { FinancialStrip } from '@/components/dashboard/financial-strip';
import { OccupancyMatrix } from '@/components/dashboard/occupancy-matrix';
import { PendingOverdueCard } from '@/components/dashboard/pending-overdue-card';
import { RecentTransactionsCard } from '@/components/dashboard/recent-transactions-card';
import { RevenueChart } from '@/components/dashboard/revenue-chart';
import { TenantConcernsCard } from '@/components/dashboard/tenant-concerns-card';
import { UpcomingDuesCard } from '@/components/dashboard/upcoming-dues-card';
import { StatusBadge } from '@/components/ui/badge';

export default function OwnerDashboardPage() {
  const { pendingVerificationsCount } = useDwellio();

  return (
    <div className="space-y-4">
      {pendingVerificationsCount > 0 && (
        <div
          role="region"
          aria-label="Pending payment verifications"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-5 py-3"
        >
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <StatusBadge
              label={`${pendingVerificationsCount} pending`}
              tone="orange"
              dot
            />
            <p className="text-[13px] text-[var(--text-primary)]">
              <strong className="num font-semibold">
                {pendingVerificationsCount}
              </strong>{' '}
              tenant online payment{' '}
              {pendingVerificationsCount === 1 ? 'submission awaits' : 'submissions await'}{' '}
              verification before posting to the ledger.
            </p>
          </div>
          <Link
            href="/owner/payments?tab=verifications"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Review in Payments</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      )}

      {/* Band 1: Real-time Financial & Occupancy Overview */}
      <FinancialStrip />

      {/* Band 2: Revenue Analytics & Room Occupancy Matrix */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8 flex flex-col [&>*]:flex-1">
          <RevenueChart />
        </div>
        <div className="xl:col-span-4 flex flex-col [&>*]:flex-1">
          <OccupancyMatrix />
        </div>
      </div>

      {/* Band 3: Payment Queues */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PendingOverdueCard />
        <UpcomingDuesCard />
      </div>

      {/* Band 4: Activity & Operations */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RecentTransactionsCard />
        <TenantConcernsCard />
      </div>
    </div>
  );
}
