'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import { formatRelativeAge } from '@/lib/domain/format';
import { maskConcernIdentity } from '@/lib/domain/portal-metrics';
import type { ConcernStatus } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type ConcernFilter = 'active' | 'all' | 'resolved';

const STATUS_META: Record<ConcernStatus, { label: string; tone: BadgeTone }> = {
  open: { label: 'Open', tone: 'red' },
  in_progress: { label: 'In progress', tone: 'orange' },
  resolved: { label: 'Resolved', tone: 'green' },
};

export function TenantConcernsCard() {
  const { state, metrics, openSheet } = useDwellio();
  const [filter, setFilter] = useState<ConcernFilter>('active');

  const filtered = useMemo(() => {
    if (filter === 'active') {
      return metrics.concerns.filter((c) => c.concern.status !== 'resolved');
    }
    if (filter === 'resolved') {
      return metrics.concerns.filter((c) => c.concern.status === 'resolved');
    }
    return metrics.concerns;
  }, [filter, metrics.concerns]);

  const visible = filtered.slice(0, 5);
  const activeCount = metrics.openConcernsCount + metrics.inProgressConcernsCount;

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Recent tenant concerns"
        subtitle={`${metrics.openConcernsCount} open · ${metrics.inProgressConcernsCount} in progress`}
        action={
          <div className="flex items-center gap-2">
            <SegmentedControl<ConcernFilter>
              size="sm"
              ariaLabel="Filter tenant concerns"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'active', label: 'Active', count: activeCount },
                { value: 'all', label: 'All', count: metrics.concerns.length },
                { value: 'resolved', label: 'Done', count: metrics.resolvedConcernsCount },
              ]}
            />
            <button
              type="button"
              onClick={() => openSheet({ type: 'new-concern' })}
              aria-label="Log new tenant concern"
              className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Log</span>
            </button>
          </div>
        }
      />

      <div className="flex-1 px-5 pb-3">
        {visible.length === 0 ? (
          <EmptyState message="No tenant concerns in this filter." />
        ) : (
          <ul className="divide-y divide-[var(--border-row)]">
            {visible.map((item) => {
              const statusMeta = STATUS_META[item.concern.status];
              const identity = maskConcernIdentity(
                item.concern,
                item.tenant,
                item.unit
              );
              const priorityColor =
                item.concern.priority === 'urgent'
                  ? 'bg-[var(--tint-red)]'
                  : item.concern.priority === 'normal'
                    ? 'bg-[var(--tint-orange)]'
                    : 'bg-[var(--text-tertiary)]';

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
                    className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-[var(--bg-surface-secondary)] -mx-2 px-2 rounded-[8px] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span
                        aria-label={`${item.concern.priority} priority`}
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${priorityColor}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[14px] font-medium text-[var(--text-primary)] truncate">
                            {item.concern.title}
                          </span>
                          {identity.isAnonymous && (
                            <StatusBadge label="Anonymous" tone="neutral" />
                          )}
                        </div>
                        <div className="mt-0.5 text-[13px] text-[var(--text-secondary)] truncate">
                          {identity.isAnonymous
                            ? `${identity.reporterLabel} · ${item.property.shortName} · ${item.concern.category}`
                            : `${item.property.shortName} · ${identity.unitLabel}${item.tenant ? ` · ${identity.reporterLabel}` : ''} · ${item.concern.category}`}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
                      <span className="num text-[12px] text-[var(--text-tertiary)]">
                        {formatRelativeAge(item.concern.createdAt, state.referenceDate)}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-[var(--border-row)] px-5 py-3 text-[13px]">
        <span className="num text-[var(--text-secondary)]">
          Showing {visible.length} of {filtered.length}
        </span>
        <Link
          href="/owner/concerns"
          className="inline-flex items-center gap-1 font-medium text-[var(--tint-blue-text)] hover:underline"
        >
          <span>Manage all concerns</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Link>
      </div>
    </Card>
  );
}
