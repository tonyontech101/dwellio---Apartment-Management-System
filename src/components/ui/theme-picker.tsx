'use client';

import type { ComponentType } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';

const THEME_OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Auto', icon: Monitor },
];

export function ThemePicker() {
  const { theme, setTheme } = useDwellio();

  return (
    <div
      role="group"
      aria-label="Appearance"
      className="grid grid-cols-3 gap-1 rounded-[8px] bg-[var(--bg-surface-secondary)] p-[2px] border border-[var(--border-separator)]"
    >
      {THEME_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setTheme(opt.value)}
            aria-pressed={active}
            className={`flex h-7 items-center justify-center gap-1 rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer ${
              active
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-separator)]'
                : 'border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
