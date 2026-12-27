import React from 'react';

export type BadgeTone = 'neutral' | 'blue' | 'green' | 'orange' | 'red';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)]',
  blue: 'bg-[var(--tint-blue-soft)] text-[var(--tint-blue-text)]',
  green: 'bg-[var(--status-green-bg)] text-[var(--status-green-text)]',
  orange: 'bg-[var(--status-orange-bg)] text-[var(--status-orange-text)]',
  red: 'bg-[var(--status-red-bg)] text-[var(--status-red-text)]',
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--text-tertiary)]',
  blue: 'bg-[var(--tint-blue)]',
  green: 'bg-[var(--tint-green)]',
  orange: 'bg-[var(--tint-orange)]',
  red: 'bg-[var(--tint-red)]',
};

export function StatusBadge({ label, tone = 'neutral', dot = false }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[tone]}`}
        />
      )}
      <span>{label}</span>
    </span>
  );
}
