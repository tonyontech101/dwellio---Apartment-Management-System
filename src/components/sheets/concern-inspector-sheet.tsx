'use client';

import React, { useEffect, useState } from 'react';
import { formatFullDate } from '@/lib/domain/format';
import { maskConcernIdentity } from '@/lib/domain/portal-metrics';
import type {
  ConcernCategory,
  ConcernPriority,
  ConcernStatus,
} from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SlideOverSheet } from '@/components/ui/sheet';

const CATEGORIES: ConcernCategory[] = [
  'Plumbing',
  'Electrical',
  'Aircon',
  'Security',
  'Noise',
  'Lease',
];

interface ConcernInspectorSheetProps {
  mode: 'inspect' | 'create' | null;
  concernId?: string;
  initialUnitId?: string;
  onClose: () => void;
}

export function ConcernInspectorSheet({
  mode,
  concernId,
  initialUnitId,
  onClose,
}: ConcernInspectorSheetProps) {
  const { state, scope, updateConcern, addConcern } = useDwellio();

  const existing =
    mode === 'inspect' && concernId
      ? state.concerns.find((c) => c.id === concernId) ?? null
      : null;

  const existingUnit = existing
    ? state.units.find((u) => u.id === existing.unitId)
    : null;
  const existingProp = existing
    ? state.properties.find((p) => p.id === existing.propertyId)
    : null;
  const existingTenant = existing
    ? state.tenants.find((t) => t.id === existing.tenantId)
    : null;
  const existingIdentity = existing
    ? maskConcernIdentity(
        existing,
        existingTenant ?? undefined,
        existingUnit ?? undefined
      )
    : null;

  // Edit state
  const [status, setStatus] = useState<ConcernStatus>('open');
  const [priority, setPriority] = useState<ConcernPriority>('normal');
  const [ownerNote, setOwnerNote] = useState<string>('');

  // Create state
  const scopedUnits =
    scope === 'all'
      ? state.units
      : state.units.filter((u) => u.propertyId === scope);
  const [unitId, setUnitId] = useState<string>('');
  const [category, setCategory] = useState<ConcernCategory>('Plumbing');
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  useEffect(() => {
    if (mode === 'inspect' && existing) {
      setStatus(existing.status);
      setPriority(existing.priority);
      setOwnerNote(existing.ownerNote);
    } else if (mode === 'create') {
      const preferred =
        (initialUnitId && state.units.find((u) => u.id === initialUnitId)?.id) ||
        scopedUnits[0]?.id ||
        state.units[0]?.id ||
        '';
      setUnitId(preferred);
      setCategory('Plumbing');
      setPriority('normal');
      setTitle('');
      setDescription('');
      setFormError('');
    }
  }, [mode, existing, initialUnitId, scopedUnits, state.units]);

  const handleSaveInspect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!existing) return;
    updateConcern({
      concernId: existing.id,
      status,
      priority,
      ownerNote,
    });
    onClose();
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Enter a short summary of the tenant concern.');
      return;
    }
    addConcern({
      unitId,
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
    });
    onClose();
  };

  const propMap = new Map(state.properties.map((p) => [p.id, p]));

  return (
    <SlideOverSheet
      open={mode !== null}
      onClose={onClose}
      title={mode === 'create' ? 'Log Tenant Concern' : existing?.title ?? 'Tenant Concern'}
      subtitle={
        mode === 'create'
          ? 'Record a maintenance issue or tenant request.'
          : existingProp && existingUnit && existingIdentity
            ? existingIdentity.isAnonymous
              ? `${existingProp.name} · ${existingIdentity.reporterLabel} (unit hidden)`
              : `${existingProp.name} · ${existingIdentity.unitLabel}${existingTenant ? ` · ${existingIdentity.reporterLabel}` : ''}`
            : undefined
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={mode === 'create' ? 'create-concern-form' : 'update-concern-form'}
            className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] cursor-pointer"
          >
            {mode === 'create' ? 'Log Concern' : 'Save Update'}
          </button>
        </div>
      }
    >
      {mode === 'inspect' && existing && (
        <form id="update-concern-form" onSubmit={handleSaveInspect} className="space-y-4">
          <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] p-3.5 space-y-2 text-[13px]">
            <p className="text-[var(--text-primary)] leading-relaxed">
              {existing.description}
            </p>
            {existingIdentity?.isAnonymous && (
              <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                Anonymous report — resident identity and unit number are hidden.
              </p>
            )}
            <div className="num flex items-center justify-between border-t border-[var(--border-separator)] pt-2 text-[13px] text-[var(--text-secondary)]">
              <span>Category: {existing.category}</span>
              <span>Logged {formatFullDate(existing.createdAt)}</span>
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[13px] font-medium text-[var(--text-primary)]">
              Status
            </div>
            <SegmentedControl<ConcernStatus>
              ariaLabel="Concern status"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'open', label: 'Open' },
                { value: 'in_progress', label: 'In progress' },
                { value: 'resolved', label: 'Resolved' },
              ]}
            />
          </div>

          <div>
            <div className="mb-1.5 text-[13px] font-medium text-[var(--text-primary)]">
              Priority
            </div>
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

          <div>
            <label
              htmlFor="concern-owner-note"
              className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5"
            >
              Owner / technician notes
            </label>
            <textarea
              id="concern-owner-note"
              rows={4}
              placeholder="Add repair schedule, vendor details, or resolution summary..."
              value={ownerNote}
              onChange={(e) => setOwnerNote(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-[13px] text-[var(--text-primary)]"
            />
          </div>
        </form>
      )}

      {mode === 'create' && (
        <form id="create-concern-form" onSubmit={handleCreate} className="space-y-4">
          <div>
            <label
              htmlFor="new-concern-unit"
              className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5"
            >
              Building &amp; unit
            </label>
            <select
              id="new-concern-unit"
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            >
              {state.units.map((u) => {
                const p = propMap.get(u.propertyId);
                return (
                  <option key={u.id} value={u.id}>
                    {p?.name} · Unit {u.code} ({u.type})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="new-concern-title"
              className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5"
            >
              Issue summary
            </label>
            <input
              id="new-concern-title"
              type="text"
              placeholder="e.g., Kitchen sink trap leaking"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFormError('');
              }}
              aria-describedby={formError ? 'concern-title-err' : undefined}
              className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            />
            {formError && (
              <p
                id="concern-title-err"
                className="mt-1.5 text-[12px] font-medium text-[var(--status-red-text)]"
              >
                {formError}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-concern-category"
                className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5"
              >
                Category
              </label>
              <select
                id="new-concern-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ConcernCategory)}
                className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5">
                Priority
              </span>
              <SegmentedControl<ConcernPriority>
                size="sm"
                ariaLabel="New concern priority"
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
              htmlFor="new-concern-desc"
              className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5"
            >
              Details
            </label>
            <textarea
              id="new-concern-desc"
              rows={4}
              placeholder="Describe the location, symptoms, and preferred visit window..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-[13px] text-[var(--text-primary)]"
            />
          </div>
        </form>
      )}
    </SlideOverSheet>
  );
}
