import React from 'react';
import { FinancialStrip } from '@/components/dashboard/financial-strip';
import { OccupancyMatrix } from '@/components/dashboard/occupancy-matrix';
import { PendingOverdueCard } from '@/components/dashboard/pending-overdue-card';
import { RecentTransactionsCard } from '@/components/dashboard/recent-transactions-card';
import { RevenueChart } from '@/components/dashboard/revenue-chart';
import { TenantConcernsCard } from '@/components/dashboard/tenant-concerns-card';
import { UpcomingDuesCard } from '@/components/dashboard/upcoming-dues-card';

export default function OwnerDashboardPage() {
  return (
    <div className="space-y-4">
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
