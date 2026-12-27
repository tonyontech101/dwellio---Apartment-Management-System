'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Lock, Play, Plus } from 'lucide-react';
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
  in_progress: { label: 'In Progress', tone: 'orange' },
  resolved: { label: 'Resolved', tone: 'green' },
};

export default function StaffMaintenancePage() {
  const { staffMetrics, openSheet, updateConcern } = useDwellio();
  const [filter, setFilter] = useState<Filter>('all');

  const filteredConcerns = useMemo(() => {
    if (!staffMetrics) return [];
    if (filter === 'all') return staffMetrics.concerns;
    return staffMetrics.concerns.filter((c) => c.concern.status === filter);
  }, [staffMetrics, filter]);

  if (!staffMetrics) {
    return (
      <Card className="p-6">
        <EmptyState message="No active staff profile found." />
      </Card>
    );
  }

  const {
    staff,
    permissions,
    assignedProperties,
    concerns,
    openConcernsCount,
    inProgressConcernsCount,
    resolvedConcernsCount,
  } = staffMetrics;

  if (!permissions.resolveConcerns) {
    return (
      <Card className="p-6">
        <div className="max-w-[540px] space-y-3">
          <div className="flex items-center gap-2 text-[16px] font-semibold text-[var(--text-primary)]">
            <Lock
              className="h-5 w-5 shrink-0 text-[var(--text-secondary)]"
              strokeWidth={1.75}
            />
            <h2>Access Restricted</h2>
          </div>
          <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
            Your role ({staff.role}) does not have Resolve Concerns permission.
            Sign out to log in with an authorized account or ask the Property
            Owner to grant access.
          </p>
          <div className="pt-1">
            <Link
              href="/staff-portal"
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Return to Operations Overview</span>
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  const buildingNames = assignedProperties.map((p) => p.shortName).join(', ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-full overflow-x-auto pb-0.5">
          <SegmentedControl<Filter>
            ariaLabel="Filter concerns by status"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All', count: concerns.length },
              { value: 'open', label: 'Open', count: openConcernsCount },
              {
                value: 'in_progress',
                label: 'In Progress',
                count: inProgressConcernsCount,
              },
              {
                value: 'resolved',
                label: 'Resolved',
                count: resolvedConcernsCount,
              },
            ]}
          />
        </div>

        <button
          type="button"
          onClick={() =>
            openSheet({
              type: 'new-concern',
              unitId: staffMetrics.units[0]?.id,
            })
          }
          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Log Concern</span>
        </button>
      </div>

      <Card>
        <CardHeader
          title="Assigned maintenance & tenant concerns"
          subtitle={`${openConcernsCount} open · ${inProgressConcernsCount} in progress · ${resolvedConcernsCount} resolved across ${buildingNames}`}
        />

        <div className="border-t border-[var(--border-row)] px-5 py-2">
          {filteredConcerns.length === 0 ? (
            <div className="py-4">
              <EmptyState message="No maintenance items or tenant concerns match this filter." />
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-row)]">
              {filteredConcerns.map((item) => {
                const statusMeta = STATUS_META[item.concern.status];
                const identity = maskConcernIdentity(
                  item.concern,
                  item.tenant,
                  item.unit
                );

                return (
                  <li
                    key={item.concern.id}
                    className="flex flex-col gap-3 py-4 lg:flex-row lg:items-start lg:justify-between"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        openSheet({
                          type: 'concern-inspector',
                          concernId: item.concern.id,
                        })
                      }
                      className="min-w-0 flex-1 text-left rounded-[8px] -m-1.5 p-1.5 hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                          {item.concern.title}
                        </span>
                        <StatusBadge
                          label={statusMeta.label}
                          tone={statusMeta.tone}
                          dot
                        />
                        {item.concern.priority === 'urgent' && (
                          <StatusBadge label="Urgent" tone="red" dot />
                        )}
                        <StatusBadge
                          label={item.concern.category}
                          tone="neutral"
                        />
                        {identity.isAnonymous && (
                          <StatusBadge label="Anonymous" tone="blue" />
                        )}
                      </div>

                      <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                        {item.concern.description}
                      </p>

                      <div className="num mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--text-secondary)]">
                        <span className="font-medium text-[var(--text-primary)]">
                          {item.property.name}
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-[var(--text-tertiary)]"
                        >
                          ·
                        </span>
                        <span>
                          {identity.reporterLabel} · {identity.unitLabel}
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-[var(--text-tertiary)]"
                        >
                          ·
                        </span>
                        <span>
                          Logged {formatFullDate(item.concern.createdAt)}
                        </span>
                      </div>

                      {item.concern.ownerNote && (
                        <div className="mt-1.5 text-[13px] text-[var(--text-secondary)]">
                          Note: {item.concern.ownerNote}
                        </div>
                      )}
                    </button>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 lg:pt-1">
                      {item.concern.status === 'open' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateConcern({
                              concernId: item.concern.id,
                              status: 'in_progress',
                            })
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Start Work</span>
                        </button>
                      )}

                      {item.concern.status !== 'resolved' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateConcern({
                              concernId: item.concern.id,
                              status: 'resolved',
                            })
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            strokeWidth={1.75}
                          />
                          <span>Mark Resolved</span>
                        </button>
                      )}

                      {item.concern.status === 'resolved' && (
                        <button
                          type="button"
                          onClick={() =>
                            openSheet({
                              type: 'concern-inspector',
                              concernId: item.concern.id,
                            })
                          }
                          className="inline-flex h-8 items-center rounded-[7px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          View Details
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}
