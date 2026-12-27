'use client';

import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { StaffMember, StaffPermissions, StaffRole } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type StatusFilter = 'all' | 'active' | 'inactive';

const ROLE_TONE: Record<StaffRole, BadgeTone> = {
  'Property Manager': 'blue',
  'Billing Clerk': 'neutral',
  Caretaker: 'neutral',
  'Maintenance Tech': 'orange',
};

const PERMISSION_META: Array<{ key: keyof StaffPermissions; label: string }> = [
  { key: 'recordPayments', label: 'Payments' },
  { key: 'manageTenants', label: 'Tenants' },
  { key: 'resolveConcerns', label: 'Concerns' },
  { key: 'manageExpenses', label: 'Expenses' },
  { key: 'manageProperties', label: 'Properties' },
  { key: 'sendNotifications', label: 'Notices' },
];

export default function OwnerStaffPage() {
  const { state, metrics, scope, openSheet } = useDwellio();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const propertyById = useMemo(
    () => new Map(state.properties.map((p) => [p.id, p])),
    [state.properties]
  );

  const scopedStaff = useMemo(() => {
    return state.staff
      .filter(
        (member) =>
          scope === 'all' || member.assignedPropertyIds.includes(scope)
      )
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
        return a.fullName.localeCompare(b.fullName);
      });
  }, [state.staff, scope]);

  const activeCount = useMemo(
    () => scopedStaff.filter((s) => s.status === 'active').length,
    [scopedStaff]
  );

  const inactiveCount = scopedStaff.length - activeCount;

  const targetPropertyIds = useMemo(
    () =>
      scope === 'all'
        ? state.properties.map((p) => p.id)
        : [scope],
    [scope, state.properties]
  );

  const coveredPropertiesCount = useMemo(() => {
    const covered = new Set<string>();
    const targetSet = new Set(targetPropertyIds);
    scopedStaff.forEach((member) => {
      if (member.status !== 'active') return;
      member.assignedPropertyIds.forEach((pid) => {
        if (targetSet.has(pid)) covered.add(pid);
      });
    });
    return covered.size;
  }, [scopedStaff, targetPropertyIds]);

  const filteredStaff = useMemo(() => {
    if (statusFilter === 'all') return scopedStaff;
    return scopedStaff.filter((member) => member.status === statusFilter);
  }, [scopedStaff, statusFilter]);

  const formatBuildings = (member: StaffMember): string => {
    const validProps = member.assignedPropertyIds
      .map((id) => propertyById.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    if (validProps.length === 0) return 'Unassigned';
    if (
      state.properties.length > 0 &&
      validProps.length === state.properties.length
    ) {
      return 'All buildings';
    }
    return validProps.map((p) => p.shortName).join(', ');
  };

  const getEnabledPermissions = (permissions: StaffPermissions): string[] => {
    return PERMISSION_META.filter((item) => permissions[item.key]).map(
      (item) => item.label
    );
  };

  const openEditor = (staffId: string) => {
    openSheet({ type: 'staff-form', staffId });
  };

  return (
    <div className="space-y-4">
      {/* 3-Cell Summary Strip */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 divide-y divide-[var(--border-separator)] md:grid-cols-3 md:divide-y-0 md:divide-x">
          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Total staff
            </div>
            <div className="num mt-2 text-[24px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              {scopedStaff.length}
            </div>
            <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
              {inactiveCount === 0
                ? 'All assigned personnel active'
                : `${inactiveCount} inactive on roster`}
            </div>
          </div>

          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Active staff
            </div>
            <div className="num mt-2 text-[24px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              {activeCount}
            </div>
            <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
              {scopedStaff.length > 0
                ? `${Math.round((activeCount / scopedStaff.length) * 100)}% of staff currently active`
                : 'No staff in current scope'}
            </div>
          </div>

          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Properties covered
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="num text-[24px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
                {coveredPropertiesCount} / {targetPropertyIds.length}
              </span>
              <span className="text-[13px] text-[var(--text-secondary)]">
                {targetPropertyIds.length === 1 ? 'building' : 'buildings'}
              </span>
            </div>
            <div className="mt-2 text-[13px] text-[var(--text-secondary)]">
              {coveredPropertiesCount === targetPropertyIds.length
                ? metrics.activeProperty
                  ? `${metrics.activeProperty.shortName} staffed by active personnel`
                  : 'Full portfolio staffing coverage'
                : `${targetPropertyIds.length - coveredPropertiesCount} without active staff`}
            </div>
          </div>
        </div>
      </Card>

      {/* Roster Card */}
      <Card>
        <CardHeader
          title="Staff roster & permissions"
          subtitle="Select a staff member to update assigned buildings, role, or access permissions."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl<StatusFilter>
                size="sm"
                ariaLabel="Filter staff by status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'all', label: 'All', count: scopedStaff.length },
                  { value: 'active', label: 'Active', count: activeCount },
                  { value: 'inactive', label: 'Inactive', count: inactiveCount },
                ]}
              />
              <button
                type="button"
                onClick={() => openSheet({ type: 'staff-form' })}
                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Add Staff</span>
              </button>
            </div>
          }
        />

        <div className="border-t border-[var(--border-row)]">
          {filteredStaff.length === 0 ? (
            <div className="p-5">
              <EmptyState
                message="No staff members match this status filter."
                action={
                  statusFilter !== 'all' ? (
                    <button
                      type="button"
                      onClick={() => setStatusFilter('all')}
                      className="h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                    >
                      Show all staff
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openSheet({ type: 'staff-form' })}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Add Staff</span>
                    </button>
                  )
                }
              />
            </div>
          ) : (
            <>
              {/* Desktop & Tablet Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
                      <th scope="col" className="py-3 pl-5 pr-3">
                        Staff member
                      </th>
                      <th scope="col" className="py-3 px-3">
                        Role
                      </th>
                      <th scope="col" className="py-3 px-3">
                        Assigned buildings
                      </th>
                      <th scope="col" className="py-3 px-3">
                        Permissions
                      </th>
                      <th scope="col" className="py-3 pl-3 pr-5 text-right">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-row)]">
                    {filteredStaff.map((member) => {
                      const enabledPerms = getEnabledPermissions(member.permissions);
                      return (
                        <tr
                          key={member.id}
                          onClick={() => openEditor(member.id)}
                          className="hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 pl-5 pr-3 align-top">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditor(member.id);
                              }}
                              className="text-left text-[14px] font-medium text-[var(--text-primary)] hover:text-[var(--tint-blue-text)] transition-colors cursor-pointer"
                            >
                              {member.fullName}
                            </button>
                            <div className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                              {member.email}
                            </div>
                            {member.phone && (
                              <div className="num text-[13px] text-[var(--text-secondary)]">
                                {member.phone}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-3 align-top">
                            <StatusBadge
                              label={member.role}
                              tone={ROLE_TONE[member.role]}
                            />
                          </td>

                          <td className="py-3.5 px-3 align-top text-[13px] text-[var(--text-primary)]">
                            {formatBuildings(member)}
                          </td>

                          <td className="py-3.5 px-3 align-top">
                            <div className="flex flex-wrap gap-1.5">
                              {enabledPerms.length > 0 ? (
                                enabledPerms.map((label) => (
                                  <span
                                    key={label}
                                    className="inline-flex items-center rounded-full border border-[var(--border-separator)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[12px] font-medium leading-4 text-[var(--text-secondary)]"
                                  >
                                    {label}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[13px] text-[var(--text-secondary)]">
                                  View only
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 pl-3 pr-5 align-top text-right">
                            <StatusBadge
                              label={member.status === 'active' ? 'Active' : 'Inactive'}
                              tone={member.status === 'active' ? 'green' : 'neutral'}
                              dot
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked List */}
              <ul className="divide-y divide-[var(--border-row)] md:hidden">
                {filteredStaff.map((member) => {
                  const enabledPerms = getEnabledPermissions(member.permissions);
                  return (
                    <li key={member.id}>
                      <button
                        type="button"
                        onClick={() => openEditor(member.id)}
                        className="flex w-full flex-col gap-2.5 px-5 py-4 text-left hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[14px] font-medium text-[var(--text-primary)]">
                              {member.fullName}
                            </div>
                            <div className="text-[13px] text-[var(--text-secondary)] truncate">
                              {member.email}
                            </div>
                            {member.phone && (
                              <div className="num text-[13px] text-[var(--text-secondary)]">
                                {member.phone}
                              </div>
                            )}
                          </div>
                          <StatusBadge
                            label={member.status === 'active' ? 'Active' : 'Inactive'}
                            tone={member.status === 'active' ? 'green' : 'neutral'}
                            dot
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--text-secondary)]">
                          <StatusBadge
                            label={member.role}
                            tone={ROLE_TONE[member.role]}
                          />
                          <span>{formatBuildings(member)}</span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {enabledPerms.length > 0 ? (
                            enabledPerms.map((label) => (
                              <span
                                key={label}
                                className="inline-flex items-center rounded-full border border-[var(--border-separator)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[12px] font-medium leading-4 text-[var(--text-secondary)]"
                              >
                                {label}
                              </span>
                            ))
                          ) : (
                            <span className="text-[13px] text-[var(--text-secondary)]">
                              View only
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
