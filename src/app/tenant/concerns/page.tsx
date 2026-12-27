'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { formatFullDate } from '@/lib/domain/format';
import type {
  ConcernCategory,
  ConcernPriority,
  ConcernStatus,
} from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

const CATEGORIES: ConcernCategory[] = [
  'Plumbing',
  'Electrical',
  'Aircon',
  'Security',
  'Noise',
  'Lease',
];

const STATUS_META: Record<ConcernStatus, { label: string; tone: BadgeTone }> = {
  open: { label: 'Open', tone: 'red' },
  in_progress: { label: 'In progress', tone: 'orange' },
  resolved: { label: 'Resolved', tone: 'green' },
};

type StatusFilter = 'all' | ConcernStatus;

export default function TenantConcernsPage() {
  const { tenantMetrics, activeTenantId, addConcern } = useDwellio();

  const [category, setCategory] = useState<ConcernCategory>('Plumbing');
  const [priority, setPriority] = useState<ConcernPriority>('normal');
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [titleError, setTitleError] = useState<string>('');
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>('all');

  useEffect(() => {
    setConfirmation(null);
    setTitle('');
    setDescription('');
    setTitleError('');
    setIsAnonymous(false);
    setFilter('all');
  }, [activeTenantId]);

  const filteredConcerns = useMemo(() => {
    if (!tenantMetrics) return [];
    if (filter === 'all') return tenantMetrics.concerns;
    return tenantMetrics.concerns.filter((c) => c.concern.status === filter);
  }, [tenantMetrics, filter]);

  if (!tenantMetrics) {
    return (
      <Card className="p-6">
        <EmptyState message="Select an active resident account to submit or track concerns." />
      </Card>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setTitleError('Enter a short summary of your maintenance issue or concern.');
      return;
    }

    addConcern({
      unitId: tenantMetrics.unit.id,
      title: cleanTitle,
      description: description.trim(),
      category,
      priority,
      isAnonymous,
    });

    setConfirmation(
      isAnonymous
        ? `Anonymous concern submitted for ${tenantMetrics.property.name} — your name and unit number remain hidden from property owners and staff.`
        : `Concern submitted for ${tenantMetrics.property.name} · Unit ${tenantMetrics.unit.code}.`
    );
    setTitle('');
    setDescription('');
    setTitleError('');
    setIsAnonymous(false);
    setCategory('Plumbing');
    setPriority('normal');
  };

  return (
    <div className="space-y-5">
      {/* Section A: Submit a Concern or Maintenance Request */}
      <Card className="scroll-mt-20">
        <div id="report-concern-form">
          <CardHeader
            title="Submit a concern or maintenance request"
            subtitle={`Scoped to your residence: ${tenantMetrics.property.name} · Unit ${tenantMetrics.unit.code}`}
          />
        </div>

        <div className="border-t border-[var(--border-row)] px-5 py-4 space-y-4">
          {confirmation && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--border-separator)] bg-[var(--status-green-bg)] px-4 py-3 text-[13px] font-medium text-[var(--status-green-text)]"
            >
              <span className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
                <span>{confirmation}</span>
              </span>
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="text-[13px] font-medium underline underline-offset-2 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="tenant-concern-category"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  Category
                </label>
                <select
                  id="tenant-concern-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ConcernCategory)}
                  className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)] cursor-pointer"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]">
                  Priority
                </span>
                <SegmentedControl<ConcernPriority>
                  ariaLabel="Concern priority"
                  value={priority}
                  onChange={setPriority}
                  options={[
                    { value: 'urgent', label: 'Urgent' },
                    { value: 'normal', label: 'Normal' },
                    { value: 'low', label: 'Low' },
                  ]}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="tenant-concern-title"
                className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
              >
                Issue summary
              </label>
              <input
                id="tenant-concern-title"
                type="text"
                required
                placeholder="e.g., Kitchen faucet dripping or corridor noise near stairwell"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleError('');
                }}
                aria-invalid={Boolean(titleError)}
                aria-describedby={titleError ? 'tenant-concern-title-error' : undefined}
                className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
              />
              {titleError && (
                <p
                  id="tenant-concern-title-error"
                  className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                >
                  {titleError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="tenant-concern-details"
                className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
              >
                Details
              </label>
              <textarea
                id="tenant-concern-details"
                rows={3}
                placeholder="Describe the location, when it occurs, and any helpful access instructions..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-[13px] text-[var(--text-primary)]"
              />
            </div>

            {/* Apple HIG Anonymous Toggle */}
            <div className="flex items-start justify-between gap-4 rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <div
                  id="anonymous-switch-label"
                  className="text-[14px] font-medium text-[var(--text-primary)]"
                >
                  Submit anonymously
                </div>
                <p
                  id="anonymous-switch-desc"
                  className="mt-0.5 text-[13px] leading-relaxed text-[var(--text-secondary)]"
                >
                  When enabled, property owners and staff see your building and issue
                  details, while your name and unit number stay hidden.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isAnonymous}
                aria-labelledby="anonymous-switch-label"
                aria-describedby="anonymous-switch-desc"
                onClick={() => setIsAnonymous((prev) => !prev)}
                className={`relative mt-0.5 inline-flex h-[26px] w-[44px] shrink-0 items-center rounded-full p-[2px] transition-colors cursor-pointer ${
                  isAnonymous
                    ? 'bg-[var(--tint-blue)]'
                    : 'bg-[var(--border-control)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-[22px] w-[22px] rounded-full bg-white transition-transform ${
                    isAnonymous ? 'translate-x-[18px]' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="num text-[13px] text-[var(--text-secondary)]">
                {isAnonymous
                  ? `Visible to management as: Anonymous Resident (${tenantMetrics.property.name})`
                  : `Visible to management as: ${tenantMetrics.tenant.fullName} · Unit ${tenantMetrics.unit.code}`}
              </span>
              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
              >
                {isAnonymous ? 'Submit Anonymously' : 'Submit Concern'}
              </button>
            </div>
          </form>
        </div>
      </Card>

      {/* Section B: My Submitted Concerns */}
      <Card>
        <CardHeader
          title="My submitted concerns"
          subtitle={`${tenantMetrics.openConcernsCount} open · ${tenantMetrics.inProgressConcernsCount} in progress · ${tenantMetrics.resolvedConcernsCount} resolved`}
          action={
            <SegmentedControl<StatusFilter>
              size="sm"
              ariaLabel="Filter my concerns by status"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All', count: tenantMetrics.concerns.length },
                { value: 'open', label: 'Open', count: tenantMetrics.openConcernsCount },
                {
                  value: 'in_progress',
                  label: 'In progress',
                  count: tenantMetrics.inProgressConcernsCount,
                },
                {
                  value: 'resolved',
                  label: 'Resolved',
                  count: tenantMetrics.resolvedConcernsCount,
                },
              ]}
            />
          }
        />

        <div className="border-t border-[var(--border-row)] px-5 py-3">
          {filteredConcerns.length === 0 ? (
            <EmptyState
              message={
                filter === 'all'
                  ? "You haven't submitted any concerns or maintenance requests yet."
                  : 'No concerns match this status filter.'
              }
              action={
                filter !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className="h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
                  >
                    Show all concerns
                  </button>
                ) : undefined
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--border-row)]">
              {filteredConcerns.map((item) => {
                const statusMeta = STATUS_META[item.concern.status];
                return (
                  <li key={item.concern.id} className="py-4 first:pt-1 last:pb-1 space-y-2">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-[14px] font-medium text-[var(--text-primary)]">
                            {item.concern.title}
                          </h3>
                          {item.concern.priority === 'urgent' && (
                            <StatusBadge label="Urgent" tone="red" dot />
                          )}
                          <StatusBadge label={item.concern.category} tone="neutral" />
                          {item.concern.isAnonymous && (
                            <StatusBadge label="Anonymous" tone="blue" />
                          )}
                        </div>
                        <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                          {item.concern.description}
                        </p>
                        <div className="num mt-1.5 text-[13px] text-[var(--text-secondary)]">
                          Submitted {formatFullDate(item.concern.createdAt)} ·{' '}
                          {item.property.name}
                          {item.concern.isAnonymous
                            ? ' · Identity hidden from Owner & Staff'
                            : ` · Unit ${item.unit.code}`}
                        </div>
                      </div>

                      <div className="shrink-0">
                        <StatusBadge
                          label={statusMeta.label}
                          tone={statusMeta.tone}
                          dot
                        />
                      </div>
                    </div>

                    {item.concern.ownerNote && (
                      <div className="rounded-[8px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-3.5 py-2.5 text-[13px] text-[var(--text-secondary)]">
                        <span className="font-medium text-[var(--text-primary)]">
                          Technician &amp; property update:{' '}
                        </span>
                        <span>{item.concern.ownerNote}</span>
                      </div>
                    )}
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
