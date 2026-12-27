'use client';

import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { ROLE_DEFAULT_PERMISSIONS } from '@/lib/domain/plans';
import type {
  PropertyId,
  StaffPermissions,
  StaffRole,
} from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SlideOverSheet } from '@/components/ui/sheet';

const STAFF_ROLES: StaffRole[] = [
  'Property Manager',
  'Billing Clerk',
  'Caretaker',
  'Maintenance Tech',
];

const PERMISSION_ITEMS: { key: keyof StaffPermissions; label: string }[] = [
  { key: 'manageProperties', label: 'Manage properties & rooms' },
  { key: 'manageTenants', label: 'Manage tenants & leases' },
  { key: 'recordPayments', label: 'Record rent payments' },
  { key: 'manageExpenses', label: 'Manage operating expenses' },
  { key: 'resolveConcerns', label: 'Resolve tenant concerns' },
  { key: 'sendNotifications', label: 'Send notifications & alerts' },
];

interface StaffSheetProps {
  open: boolean;
  staffId?: string;
  onClose: () => void;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  assignedPropertyIds?: string;
}

export function StaffSheet({ open, staffId, onClose }: StaffSheetProps) {
  const { state, addStaff, updateStaff } = useDwellio();

  const existing = staffId
    ? state.staff.find((s) => s.id === staffId) ?? null
    : null;
  const isEdit = Boolean(existing);

  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<StaffRole>('Property Manager');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [assignedPropertyIds, setAssignedPropertyIds] = useState<PropertyId[]>(
    []
  );
  const [permissions, setPermissions] = useState<StaffPermissions>({
    ...ROLE_DEFAULT_PERMISSIONS['Property Manager'],
  });
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setFullName(existing.fullName);
      setRole(existing.role);
      setEmail(existing.email);
      setPhone(existing.phone);
      setStatus(existing.status);
      setAssignedPropertyIds([...existing.assignedPropertyIds]);
      setPermissions({ ...existing.permissions });
    } else {
      setFullName('');
      setRole('Caretaker');
      setEmail('');
      setPhone('');
      setStatus('active');
      setAssignedPropertyIds(state.properties.map((p) => p.id));
      setPermissions({ ...ROLE_DEFAULT_PERMISSIONS.Caretaker });
    }
    setErrors({});
  }, [open, existing, state.properties]);

  const clearError = (field: keyof FormErrors) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const handleRoleChange = (nextRole: StaffRole) => {
    setRole(nextRole);
    if (!isEdit) {
      setPermissions({ ...ROLE_DEFAULT_PERMISSIONS[nextRole] });
    }
  };

  const toggleProperty = (propId: PropertyId) => {
    clearError('assignedPropertyIds');
    setAssignedPropertyIds((prev) =>
      prev.includes(propId)
        ? prev.filter((id) => id !== propId)
        : [...prev, propId]
    );
  };

  const togglePermission = (key: keyof StaffPermissions) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      nextErrors.fullName = 'Enter the staff member’s full name.';
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!cleanPhone) {
      nextErrors.phone = 'Enter a contact phone number.';
    }
    if (state.properties.length > 0 && assignedPropertyIds.length === 0) {
      nextErrors.assignedPropertyIds = 'Assign at least one building.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (existing) {
      updateStaff({
        staffId: existing.id,
        fullName: cleanName,
        role,
        email: cleanEmail,
        phone: cleanPhone,
        assignedPropertyIds,
        status,
        permissions,
      });
    } else {
      addStaff({
        fullName: cleanName,
        role,
        email: cleanEmail,
        phone: cleanPhone,
        assignedPropertyIds,
        permissions,
      });
    }

    onClose();
  };

  return (
    <SlideOverSheet
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Staff Member' : 'Add Staff Member'}
      subtitle={
        isEdit && existing
          ? `Manage buildings and role permissions for ${existing.fullName}.`
          : 'Create a team account and configure building permissions.'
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
            form="staff-form"
            className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] cursor-pointer"
          >
            {isEdit ? 'Save Staff' : 'Add Staff'}
          </button>
        </div>
      }
    >
      <form id="staff-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="staff-full-name"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Full name
          </label>
          <input
            id="staff-full-name"
            type="text"
            placeholder="e.g., Marco Bautista"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              clearError('fullName');
            }}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? 'staff-name-error' : undefined}
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          />
          {errors.fullName && (
            <p
              id="staff-name-error"
              className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
            >
              {errors.fullName}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="staff-role"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Role
          </label>
          <select
            id="staff-role"
            value={role}
            onChange={(e) => handleRoleChange(e.target.value as StaffRole)}
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          >
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="staff-email"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Email
            </label>
            <input
              id="staff-email"
              type="email"
              placeholder="marco@dwellio.ph"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError('email');
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'staff-email-error' : undefined}
              className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            />
            {errors.email && (
              <p
                id="staff-email-error"
                className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
              >
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="staff-phone"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Phone
            </label>
            <input
              id="staff-phone"
              type="tel"
              placeholder="+63 917 555 0199"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                clearError('phone');
              }}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'staff-phone-error' : undefined}
              className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            />
            {errors.phone && (
              <p
                id="staff-phone-error"
                className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
              >
                {errors.phone}
              </p>
            )}
          </div>
        </div>

        {isEdit && (
          <div>
            <div className="mb-1.5 text-[13px] font-medium text-[var(--text-primary)]">
              Account status
            </div>
            <SegmentedControl<'active' | 'inactive'>
              ariaLabel="Staff account status"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </div>
        )}

        {/* Assigned Properties */}
        <div>
          <div className="mb-1.5 text-[13px] font-medium text-[var(--text-primary)]">
            Assigned properties
          </div>
          <div
            role="group"
            aria-label="Assigned properties"
            aria-describedby={
              errors.assignedPropertyIds ? 'staff-properties-error' : undefined
            }
            className="divide-y divide-[var(--border-row)] rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)]"
          >
            {state.properties.map((prop) => {
              const checked = assignedPropertyIds.includes(prop.id);
              return (
                <button
                  key={prop.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleProperty(prop.id)}
                  className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-[13px] hover:bg-[var(--bg-surface-secondary)] cursor-pointer first:rounded-t-[10px] last:rounded-b-[10px]"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--text-primary)]">
                      {prop.name}
                    </div>
                    <div className="text-[13px] text-[var(--text-secondary)]">
                      {prop.city}
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors ${
                      checked
                        ? 'border-[var(--tint-blue)] bg-[var(--tint-blue)] text-white'
                        : 'border-[var(--border-control)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                  </span>
                </button>
              );
            })}
          </div>
          {errors.assignedPropertyIds && (
            <p
              id="staff-properties-error"
              className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
            >
              {errors.assignedPropertyIds}
            </p>
          )}
        </div>

        {/* Permissions Switch List */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[var(--text-primary)]">
              Role permissions
            </span>
            <button
              type="button"
              onClick={() =>
                setPermissions({ ...ROLE_DEFAULT_PERMISSIONS[role] })
              }
              className="text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline cursor-pointer"
            >
              Reset to {role} defaults
            </button>
          </div>
          <div className="divide-y divide-[var(--border-row)] rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)]">
            {PERMISSION_ITEMS.map(({ key, label }) => {
              const enabled = permissions[key];
              const switchId = `perm-${key}`;
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <label
                    htmlFor={switchId}
                    className="cursor-pointer text-[13px] text-[var(--text-primary)]"
                  >
                    {label}
                  </label>
                  <button
                    id={switchId}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => togglePermission(key)}
                    className={`relative inline-flex h-[24px] w-[42px] shrink-0 items-center rounded-full p-[2px] transition-colors cursor-pointer ${
                      enabled
                        ? 'bg-[var(--tint-green)]'
                        : 'bg-[var(--border-control)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-[20px] w-[20px] rounded-full bg-white transition-transform ${
                        enabled ? 'translate-x-[18px]' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </SlideOverSheet>
  );
}
