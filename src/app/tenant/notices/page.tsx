'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { formatFullDate, formatTimeStamp } from '@/lib/domain/format';
import type { NotificationType } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type NoticeFilter = 'all' | 'unread';

const TYPE_META: Record<NotificationType, { label: string; tone: BadgeTone }> = {
  overdue_alert: { label: 'Overdue Alert', tone: 'red' },
  rent_reminder: { label: 'Rent Reminder', tone: 'orange' },
  payment_confirmation: { label: 'Payment Confirmation', tone: 'green' },
  announcement: { label: 'Announcement', tone: 'blue' },
};

export default function TenantNoticesPage() {
  const { tenantMetrics, activeTenantId, markNotificationRead } = useDwellio();
  const [filter, setFilter] = useState<NoticeFilter>('all');

  useEffect(() => {
    setFilter('all');
  }, [activeTenantId]);

  const filteredNotices = useMemo(() => {
    if (!tenantMetrics) return [];
    if (filter === 'unread') {
      return tenantMetrics.notices.filter((n) => !n.read);
    }
    return tenantMetrics.notices;
  }, [tenantMetrics, filter]);

  if (!tenantMetrics) {
    return (
      <Card className="p-6">
        <EmptyState message="Select an active resident account to view building notices and reminders." />
      </Card>
    );
  }

  const handleMarkVisibleRead = () => {
    for (const notice of tenantMetrics.notices) {
      if (!notice.read) {
        markNotificationRead(notice.id);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl<NoticeFilter>
          ariaLabel="Filter notices"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: tenantMetrics.notices.length },
            {
              value: 'unread',
              label: 'Unread',
              count: tenantMetrics.unreadNoticesCount,
            },
          ]}
        />

        <button
          type="button"
          disabled={tenantMetrics.unreadNoticesCount === 0}
          onClick={handleMarkVisibleRead}
          className={`inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-3 text-[13px] font-medium transition-colors whitespace-nowrap ${
            tenantMetrics.unreadNoticesCount === 0
              ? 'border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] cursor-not-allowed'
              : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer'
          }`}
        >
          <CheckCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span>Mark All Read</span>
        </button>
      </div>

      <Card>
        <CardHeader
          title="Building notices & reminders"
          subtitle={`${filteredNotices.length} ${
            filteredNotices.length === 1 ? 'notice' : 'notices'
          } · ${tenantMetrics.unreadNoticesCount} unread for ${
            tenantMetrics.property.name
          } Unit ${tenantMetrics.unit.code}`}
        />

        <div className="border-t border-[var(--border-row)] px-5 py-2">
          {filteredNotices.length === 0 ? (
            <div className="py-4">
              <EmptyState
                message={
                  filter === 'unread'
                    ? 'You have no unread building notices or reminders.'
                    : 'No building notices or reminders yet.'
                }
                action={
                  filter === 'unread' ? (
                    <button
                      type="button"
                      onClick={() => setFilter('all')}
                      className="h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
                    >
                      Show all notices
                    </button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-row)]">
              {filteredNotices.map((notice) => {
                const typeMeta = TYPE_META[notice.type];
                return (
                  <li
                    key={notice.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        aria-label={notice.read ? undefined : 'Unread notice'}
                        aria-hidden={notice.read ? 'true' : undefined}
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          notice.read ? 'bg-transparent' : 'bg-[var(--tint-blue)]'
                        }`}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3
                            className={`text-[14px] leading-snug text-[var(--text-primary)] ${
                              notice.read ? 'font-medium' : 'font-semibold'
                            }`}
                          >
                            {notice.title}
                          </h3>
                          <StatusBadge label={typeMeta.label} tone={typeMeta.tone} />
                          <StatusBadge label={notice.channel} tone="neutral" />
                        </div>

                        <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                          {notice.message}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--text-secondary)]">
                          <span>
                            {notice.propertyId === 'all'
                              ? 'All buildings'
                              : tenantMetrics.property.name}
                          </span>
                          <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                            ·
                          </span>
                          <span className="num">
                            {formatFullDate(notice.createdAt)} at{' '}
                            {formatTimeStamp(notice.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {!notice.read && (
                      <div className="pl-5 sm:pl-0 shrink-0">
                        <button
                          type="button"
                          onClick={() => markNotificationRead(notice.id)}
                          className="inline-flex h-8 items-center rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Mark read
                        </button>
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
