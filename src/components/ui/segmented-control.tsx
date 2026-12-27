'use client';

import React from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  ariaLabel: string;
  size?: 'sm' | 'md';
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  size = 'md',
}: SegmentedControlProps<T>) {
  const heightClass = size === 'sm' ? 'h-7 text-[12px] px-2.5' : 'h-8 text-[13px] px-3';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex items-center rounded-[8px] bg-[var(--bg-surface-secondary)] p-[2px] border border-[var(--border-separator)]"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`${heightClass} inline-flex items-center gap-1.5 rounded-[6px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              active
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-separator)]'
                : 'border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className="num text-[11px] text-[var(--text-tertiary)]">
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
