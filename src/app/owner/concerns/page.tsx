'use client';

import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { formatFullDate } from '@/lib/domain/format';
import { maskConcernIdentity } from '@/lib/domain/portal-metrics';
import type { ConcernStatus } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type Filter = 'all' | ConcernStatus;

const STATUS_META: Record<ConcernStatus, { label: string; tone: BadgeTone }> = {
  open: { label: 'Open', tone: 'red' },
  in_progress: { label: 'In progress', tone: 'orange' },
  resolved: { label: 'Resolved', tone: 'green' },
};

export default function OwnerConcernsPage() {
  const { metrics, openSheet } = useDwellio();
  const [filter, setFilter] = useState<Filter>('all');

  React.useEffect(() => {
    if (new URLSearchParams(window.location.search).get('status') === 'open') {
      setFilter('open');
    }
  }, []);

  const items = useMemo(() => {
    if (filter === 'all') return metrics.concerns;
    return metrics.concerns.filter((c) => c.concern.status === filter);
  }, [metrics.concerns, filter]);

  return (
    <Card>
      <CardHeader
        title="Tenant concerns & maintenance"
        subtitle={`${metrics.openConcernsCount} open · ${metrics.inProgressConcernsCount} in progress · ${metrics.resolvedConcernsCount} resolved`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl<Filter>
              size="sm"
              ariaLabel="Filter concerns by status"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All', count: metrics.concerns.length },
                { value: 'open', label: 'Open', count: metrics.openConcernsCount },
                {
                  value: 'in_progress',
                  label: 'In progress',
                  count: metrics.inProgressConcernsCount,
                },
                {
                  value: 'resolved',
                  label: 'Resolved',
                  count: metrics.resolvedConcernsCount,
                },
              ]}
            />
            <button
              type="button"
              onClick={() => openSheet({ type: 'new-concern' })}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Log Concern</span>
            </button>
          </div>
        }
      />

      <div className="border-t border-[var(--border-row)] px-5 py-2">
        {items.length === 0 ? (
          <div className="py-4">
            <EmptyState message="No tenant concerns match this filter." />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-row)]">
            {items.map((item) => {
              const meta = STATUS_META[item.concern.status];
              const identity = maskConcernIdentity(
                item.concern,
                item.tenant,
                item.unit
              );

              return (
                <li key={item.concern.id}>
                  <button
                    type="button"
                    onClick={() =>
                      openSheet({
                        type: 'concern-inspector',
                        concernId: item.concern.id,
                      })
                    }
                    className="flex w-full flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3.5 text-left hover:bg-[var(--bg-surface-secondary)] -mx-2 px-2 rounded-[8px] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-medium text-[var(--text-primary)]">
                          {item.concern.title}
                        </span>
                        {item.concern.priority === 'urgent' && (
                          <StatusBadge label="Urgent" tone="red" dot />
                        )}
                        <StatusBadge label={item.concern.category} tone="neutral" />
                        {identity.isAnonymous && (
                          <StatusBadge label="Anonymous" tone="neutral" />
                        )}
                      </div>
                      <p className="mt-1 text-[13px] text-[var(--text-secondary)] line-clamp-1">
                        {item.concern.description}
                      </p>
                      <div className="num mt-1 text-[13px] text-[var(--text-secondary)]">
                        {item.property.name} · {identity.unitLabel} ·{' '}
                        {identity.reporterLabel} · Logged{' '}
                        {formatFullDate(item.concern.createdAt)}
                      </div>
                    </div>

                    <div className="shrink-0">
                      <StatusBadge label={meta.label} tone={meta.tone} />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
