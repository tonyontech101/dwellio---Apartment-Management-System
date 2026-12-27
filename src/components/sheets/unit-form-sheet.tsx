'use client';

import React, { useEffect, useState } from 'react';
import type { UnitStatus, UnitType } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SlideOverSheet } from '@/components/ui/sheet';

interface UnitFormSheetProps {
  open: boolean;
  unitId?: string;
  initialPropertyId?: string;
  onClose: () => void;
}

interface FormErrors {
  propertyId?: string;
  code?: string;
  floor?: string;
  monthlyRent?: string;
}

export function UnitFormSheet({
  open,
  unitId,
  initialPropertyId,
  onClose,
}: UnitFormSheetProps) {
  const { state, scope, addUnit, updateUnit } = useDwellio();

  const existing = unitId
    ? state.units.find((u) => u.id === unitId) ?? null
    : null;
  const isEdit = Boolean(existing);

  const [propertyId, setPropertyId] = useState('');
  const [code, setCode] = useState('');
  const [floorInput, setFloorInput] = useState('1');
  const [type, setType] = useState<UnitType>('1BR');
  const [rentInput, setRentInput] = useState('15000');
  const [status, setStatus] = useState<UnitStatus>('vacant');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setPropertyId(existing.propertyId);
      setCode(existing.code);
      setFloorInput(String(existing.floor));
      setType(existing.type);
      setRentInput(String(existing.monthlyRent));
      setStatus(existing.status);
    } else {
      const preferredProp =
        (initialPropertyId &&
          state.properties.find((p) => p.id === initialPropertyId)?.id) ||
        (scope !== 'all' &&
          state.properties.find((p) => p.id === scope)?.id) ||
        state.properties[0]?.id ||
        '';
      setPropertyId(preferredProp);
      setCode('');
      setFloorInput('1');
      setType('1BR');
      setRentInput('15000');
      setStatus('vacant');
    }
    setErrors({});
  }, [open, existing, initialPropertyId, scope, state.properties]);

  const selectedProperty =
    state.properties.find((p) => p.id === propertyId) ?? null;

  const clearError = (field: keyof FormErrors) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    const cleanCode = code.trim();
    const parsedFloor = Number(floorInput.trim());
    const parsedRent = Number(rentInput.replace(/,/g, '').trim());

    if (!propertyId) {
      nextErrors.propertyId = 'Select a building for this room.';
    }
    if (!cleanCode) {
      nextErrors.code = 'Enter a unit code (e.g., 305).';
    } else {
      const duplicate = state.units.some(
        (u) =>
          u.propertyId === propertyId &&
          u.id !== existing?.id &&
          u.code.toLowerCase() === cleanCode.toLowerCase()
      );
      if (duplicate) {
        nextErrors.code = `Unit ${cleanCode} already exists in ${selectedProperty?.shortName ?? 'this building'}.`;
      }
    }

    if (
      !Number.isInteger(parsedFloor) ||
      parsedFloor < 1 ||
      parsedFloor > 20
    ) {
      nextErrors.floor = 'Enter a whole floor number between 1 and 20.';
    }

    if (!Number.isInteger(parsedRent) || parsedRent <= 0) {
      nextErrors.monthlyRent = 'Enter a positive whole peso amount for monthly rent.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (existing) {
      updateUnit({
        unitId: existing.id,
        code: cleanCode,
        floor: parsedFloor,
        type,
        monthlyRent: parsedRent,
        status,
      });
    } else {
      addUnit({
        propertyId,
        code: cleanCode,
        floor: parsedFloor,
        type,
        monthlyRent: parsedRent,
        status,
      });
    }

    onClose();
  };

  return (
    <SlideOverSheet
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Unit ${existing?.code ?? ''}` : 'Add Room / Unit'}
      subtitle={
        isEdit && selectedProperty
          ? `${selectedProperty.name} · Update room configuration and rate.`
          : 'Create a rentable room and configure its monthly rate.'
      }
      footer={
        state.properties.length > 0 ? (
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
              form="unit-form"
              className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] cursor-pointer"
            >
              {isEdit ? 'Save Unit' : 'Add Unit'}
            </button>
          </div>
        ) : undefined
      }
    >
      {state.properties.length === 0 ? (
        <EmptyState message="Add a property first before creating rooms or units." />
      ) : (
        <form id="unit-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="unit-property"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Building
            </label>
            <select
              id="unit-property"
              value={propertyId}
              disabled={isEdit}
              onChange={(e) => {
                setPropertyId(e.target.value);
                clearError('propertyId');
                clearError('code');
              }}
              aria-invalid={Boolean(errors.propertyId)}
              aria-describedby={
                errors.propertyId
                  ? 'unit-property-error'
                  : isEdit
                    ? 'unit-property-locked'
                    : undefined
              }
              className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)] disabled:bg-[var(--bg-surface-secondary)] disabled:text-[var(--text-secondary)] disabled:cursor-not-allowed"
            >
              {state.properties.map((prop) => (
                <option key={prop.id} value={prop.id}>
                  {prop.name} ({prop.city})
                </option>
              ))}
            </select>
            {errors.propertyId ? (
              <p
                id="unit-property-error"
                className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
              >
                {errors.propertyId}
              </p>
            ) : isEdit ? (
              <p
                id="unit-property-locked"
                className="mt-1.5 text-[13px] text-[var(--text-secondary)]"
              >
                Building assignment is locked for existing units.
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="unit-code"
                className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
              >
                Unit code
              </label>
              <input
                id="unit-code"
                type="text"
                placeholder="e.g., 305"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  clearError('code');
                }}
                aria-invalid={Boolean(errors.code)}
                aria-describedby={errors.code ? 'unit-code-error' : undefined}
                className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[14px] text-[var(--text-primary)]"
              />
              {errors.code && (
                <p
                  id="unit-code-error"
                  className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                >
                  {errors.code}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="unit-floor"
                className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
              >
                Floor
              </label>
              <input
                id="unit-floor"
                type="number"
                inputMode="numeric"
                min={1}
                max={20}
                step={1}
                value={floorInput}
                onChange={(e) => {
                  setFloorInput(e.target.value);
                  clearError('floor');
                }}
                aria-invalid={Boolean(errors.floor)}
                aria-describedby={
                  errors.floor ? 'unit-floor-error' : 'unit-floor-help'
                }
                className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[14px] text-[var(--text-primary)]"
              />
              {errors.floor ? (
                <p
                  id="unit-floor-error"
                  className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                >
                  {errors.floor}
                </p>
              ) : selectedProperty ? (
                <p
                  id="unit-floor-help"
                  className="num mt-1.5 text-[13px] text-[var(--text-secondary)]"
                >
                  Building has {selectedProperty.floors}{' '}
                  {selectedProperty.floors === 1 ? 'floor' : 'floors'}.
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[13px] font-medium text-[var(--text-primary)]">
              Room type
            </div>
            <SegmentedControl<UnitType>
              ariaLabel="Room type"
              value={type}
              onChange={setType}
              options={[
                { value: 'Studio', label: 'Studio' },
                { value: '1BR', label: '1BR' },
                { value: '2BR', label: '2BR' },
              ]}
            />
          </div>

          <div>
            <label
              htmlFor="unit-monthly-rent"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Monthly rent (₱)
            </label>
            <input
              id="unit-monthly-rent"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              placeholder="e.g., 15000"
              value={rentInput}
              onChange={(e) => {
                setRentInput(e.target.value);
                clearError('monthlyRent');
              }}
              aria-invalid={Boolean(errors.monthlyRent)}
              aria-describedby={
                errors.monthlyRent ? 'unit-rent-error' : 'unit-rent-help'
              }
              className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[14px] text-[var(--text-primary)]"
            />
            {errors.monthlyRent ? (
              <p
                id="unit-rent-error"
                className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
              >
                {errors.monthlyRent}
              </p>
            ) : (
              <p
                id="unit-rent-help"
                className="mt-1.5 text-[13px] text-[var(--text-secondary)]"
              >
                Used automatically when generating monthly rent invoices.
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 text-[13px] font-medium text-[var(--text-primary)]">
              Occupancy status
            </div>
            <SegmentedControl<UnitStatus>
              ariaLabel="Room occupancy status"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'occupied', label: 'Occupied' },
                { value: 'vacant', label: 'Vacant' },
                { value: 'maintenance', label: 'Maintenance' },
              ]}
            />
          </div>
        </form>
      )}
    </SlideOverSheet>
  );
}
