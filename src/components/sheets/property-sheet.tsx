'use client';

import React, { useEffect, useState } from 'react';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { SlideOverSheet } from '@/components/ui/sheet';

interface PropertySheetProps {
  open: boolean;
  propertyId?: string;
  onClose: () => void;
}

interface FormErrors {
  name?: string;
  shortName?: string;
  address?: string;
  city?: string;
  floors?: string;
}

export function PropertySheet({
  open,
  propertyId,
  onClose,
}: PropertySheetProps) {
  const { state, addProperty, updateProperty } = useDwellio();

  const existing = propertyId
    ? state.properties.find((p) => p.id === propertyId) ?? null
    : null;
  const isEdit = Boolean(existing);

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [floorsInput, setFloorsInput] = useState('3');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setName(existing.name);
      setShortName(existing.shortName);
      setAddress(existing.address);
      setCity(existing.city);
      setFloorsInput(String(existing.floors));
    } else {
      setName('');
      setShortName('');
      setAddress('');
      setCity('');
      setFloorsInput('3');
    }
    setErrors({});
  }, [open, existing]);

  const clearError = (field: keyof FormErrors) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    const cleanName = name.trim();
    const cleanShortName = shortName.trim();
    const cleanAddress = address.trim();
    const cleanCity = city.trim();
    const parsedFloors = Number(floorsInput.trim());

    if (!cleanName) {
      nextErrors.name = 'Enter a building name.';
    }
    if (!cleanShortName) {
      nextErrors.shortName = 'Enter a short name for badges and tables.';
    }
    if (!cleanAddress) {
      nextErrors.address = 'Enter the street address.';
    }
    if (!cleanCity) {
      nextErrors.city = 'Enter the city or municipality.';
    }
    if (
      !Number.isInteger(parsedFloors) ||
      parsedFloors < 1 ||
      parsedFloors > 20
    ) {
      nextErrors.floors = 'Enter a whole number of floors from 1 to 20.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (existing) {
      updateProperty({
        propertyId: existing.id,
        name: cleanName,
        shortName: cleanShortName,
        address: cleanAddress,
        city: cleanCity,
        floors: parsedFloors,
      });
    } else {
      addProperty({
        name: cleanName,
        shortName: cleanShortName,
        address: cleanAddress,
        city: cleanCity,
        floors: parsedFloors,
      });
    }

    onClose();
  };

  return (
    <SlideOverSheet
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Property' : 'Add Property'}
      subtitle={
        isEdit && existing
          ? `Update building details for ${existing.name}.`
          : 'Register a new apartment building in your portfolio.'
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
            form="property-form"
            className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] cursor-pointer"
          >
            {isEdit ? 'Save Changes' : 'Add Property'}
          </button>
        </div>
      }
    >
      <form id="property-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="property-name"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Building name
          </label>
          <input
            id="property-name"
            type="text"
            placeholder="e.g., Acacia Residences"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearError('name');
            }}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'property-name-error' : undefined}
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          />
          {errors.name && (
            <p
              id="property-name-error"
              className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
            >
              {errors.name}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="property-short-name"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Short name
            </label>
            <input
              id="property-short-name"
              type="text"
              placeholder="e.g., Acacia"
              value={shortName}
              onChange={(e) => {
                setShortName(e.target.value);
                clearError('shortName');
              }}
              aria-invalid={Boolean(errors.shortName)}
              aria-describedby={
                errors.shortName
                  ? 'property-short-name-error'
                  : 'property-short-name-help'
              }
              className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            />
            {errors.shortName ? (
              <p
                id="property-short-name-error"
                className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
              >
                {errors.shortName}
              </p>
            ) : (
              <p
                id="property-short-name-help"
                className="mt-1.5 text-[13px] text-[var(--text-secondary)]"
              >
                Used in compact tags.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="property-floors"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Floors
            </label>
            <input
              id="property-floors"
              type="number"
              inputMode="numeric"
              min={1}
              max={20}
              step={1}
              value={floorsInput}
              onChange={(e) => {
                setFloorsInput(e.target.value);
                clearError('floors');
              }}
              aria-invalid={Boolean(errors.floors)}
              aria-describedby={
                errors.floors ? 'property-floors-error' : 'property-floors-help'
              }
              className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[14px] text-[var(--text-primary)]"
            />
            {errors.floors ? (
              <p
                id="property-floors-error"
                className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
              >
                {errors.floors}
              </p>
            ) : (
              <p
                id="property-floors-help"
                className="mt-1.5 text-[13px] text-[var(--text-secondary)]"
              >
                1 to 20 floors.
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="property-address"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Street address
          </label>
          <input
            id="property-address"
            type="text"
            placeholder="e.g., 148 Katipunan Ave., Brgy. Loyola Heights"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              clearError('address');
            }}
            aria-invalid={Boolean(errors.address)}
            aria-describedby={
              errors.address ? 'property-address-error' : undefined
            }
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          />
          {errors.address && (
            <p
              id="property-address-error"
              className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
            >
              {errors.address}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="property-city"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            City
          </label>
          <input
            id="property-city"
            type="text"
            placeholder="e.g., Quezon City"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              clearError('city');
            }}
            aria-invalid={Boolean(errors.city)}
            aria-describedby={errors.city ? 'property-city-error' : undefined}
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          />
          {errors.city && (
            <p
              id="property-city-error"
              className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
            >
              {errors.city}
            </p>
          )}
        </div>
      </form>
    </SlideOverSheet>
  );
}
