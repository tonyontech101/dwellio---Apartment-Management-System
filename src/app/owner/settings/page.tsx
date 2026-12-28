'use client';

import { Download } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/card';
import { ThemePicker } from '@/components/ui/theme-picker';
import { useDwellio } from '@/lib/store/dwellio-provider';

export default function OwnerSettingsPage() {
  const { session, exportBackupJson } = useDwellio();

  return (
    <div className="max-w-2xl space-y-4">
      <Card>
        <CardHeader title="Owner profile" />
        <dl className="border-t border-[var(--border-row)] px-5 py-4">
          <dt className="text-[13px] text-[var(--text-secondary)]">Owner name</dt>
          <dd className="mt-1 font-semibold">{session?.displayName}</dd>
        </dl>
      </Card>
      <Card>
        <CardHeader title="Appearance" subtitle="Auto follows your device theme." />
        <div className="border-t border-[var(--border-row)] px-5 py-4">
          <div className="max-w-xs">
            <ThemePicker />
          </div>
        </div>
      </Card>
      <Card>
        <CardHeader title="Data export" subtitle="Download a JSON backup of your workspace." />
        <div className="border-t border-[var(--border-row)] px-5 py-4">
          <button type="button" onClick={exportBackupJson}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--tint-blue)] px-3 py-2 font-medium text-white hover:opacity-85">
            <Download aria-hidden="true" className="size-4" />
            Export backup
          </button>
        </div>
      </Card>
    </div>
  );
}
