'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCheck, Lock, Send } from 'lucide-react';
import { formatFullDate, formatTimeStamp } from '@/lib/domain/format';
import type { NotificationType } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type NoticeFilter = 'all' | 'unread' | NotificationType;

const TYPE_META: Record<NotificationType, { label: string; tone: BadgeTone }> = {
  overdue_alert: { label: 'Overdue Alert', tone: 'red' },
  rent_reminder: { label: 'Rent Reminder', tone: 'orange' },
  payment_confirmation: { label: 'Payment Confirmation', tone: 'green' },
  announcement: { label: 'Announcement', tone: 'blue' },
};

export default function StaffNoticesPage() {
  const { state, staffMetrics, openSheet, markNotificationRead } = useDwellio();
  const [filter, setFilter] = useState<NoticeFilter>('all');

  const propertyById = useMemo(
    () => new Map(state.properties.map((p) => [p.id, p])),
    [state.properties]
  );

  const filteredNotices = useMemo(() => {
    if (!staffMetrics) return [];
    if (filter === 'all') return staffMetrics.notifications;
    if (filter === 'unread') {
      return staffMetrics.notifications.filter((n) => !n.read);
    }
    return staffMetrics.notifications.filter((n) => n.type === filter);
  }, [staffMetrics, filter]);

  if (!staffMetrics) {
    return (
      <Card className="p-6">
        <EmptyState message="No active staff profile found." />
      </Card>
    );
  }

  const {
    staff,
    permissions,
    assignedProperties,
    notifications,
    unreadNotificationsCount,
  } = staffMetrics;

  if (!permissions.sendNotifications) {
    return (
      <Card className="p-6">
        <div className="max-w-[540px] space-y-3">
          <div className="flex items-center gap-2 text-[16px] font-semibold text-[var(--text-primary)]">
            <Lock
              className="h-5 w-5 shrink-0 text-[var(--text-secondary)]"
              strokeWidth={1.75}
            />
            <h2>Access Restricted</h2>
          </div>
          <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
            Your role ({staff.role}) does not have Send Notifications
            permission. Sign out to log in with an authorized account or ask the
            Property Owner to grant access.
          </p>
          <div className="pt-1">
            <Link
              href="/staff-portal"
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Return to Operations Overview</span>
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  const buildingNames = assignedProperties.map((p) => p.shortName).join(', ');

  const handleMarkScopedRead = () => {
    notifications
      .filter((n) => !n.read)
      .forEach((n) => markNotificationRead(n.id));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="max-w-full overflow-x-auto pb-0.5">
          <SegmentedControl<NoticeFilter>
            ariaLabel="Filter building notices"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All', count: notifications.length },
              {
                value: 'unread',
                label: 'Unread',
                count: unreadNotificationsCount,
              },
              { value: 'announcement', label: 'Announcements' },
              { value: 'rent_reminder', label: 'Reminders' },
              { value: 'overdue_alert', label: 'Overdue' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={unreadNotificationsCount === 0}
            onClick={handleMarkScopedRead}
            className={`inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-3 text-[13px] font-medium transition-colors whitespace-nowrap ${
              unreadNotificationsCount === 0
                ? 'border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] cursor-not-allowed'
                : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer'
            }`}
          >
            <CheckCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>Mark All Read</span>
          </button>

          <button
            type="button"
            onClick={() => openSheet({ type: 'send-notification' })}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>Send Notice</span>
          </button>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Building notices & reminders"
          subtitle={`${filteredNotices.length} ${
            filteredNotices.length === 1 ? 'notice' : 'notices'
          } · ${unreadNotificationsCount} unread across ${buildingNames}`}
        />

        <div className="border-t border-[var(--border-row)] px-5 py-2">
          {filteredNotices.length === 0 ? (
            <div className="py-4">
              <EmptyState
                message="No building notices match this filter."
                action={
                  filter !== 'all' ? (
                    <button
                      type="button"
                      onClick={() => setFilter('all')}
                      className="h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                    >
                      Show all notices
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openSheet({ type: 'send-notification' })}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Send Notice</span>
                    </button>
                  )
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-row)]">
              {filteredNotices.map((notice) => {
                const typeMeta = TYPE_META[notice.type];
                const property =
                  notice.propertyId === 'all'
                    ? null
                    : propertyById.get(notice.propertyId) ?? null;

                return (
                  <li
                    key={notice.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        aria-label={
                          notice.read ? undefined : 'Unread notification'
                        }
                        aria-hidden={notice.read ? 'true' : undefined}
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          notice.read
                            ? 'bg-transparent'
                            : 'bg-[var(--tint-blue)]'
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
                          <StatusBadge
                            label={typeMeta.label}
                            tone={typeMeta.tone}
                          />
                          <StatusBadge label={notice.channel} tone="neutral" />
                        </div>

                        <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                          {notice.message}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--text-secondary)]">
                          <span>To: {notice.recipientLabel}</span>
                          <span
                            aria-hidden="true"
                            className="text-[var(--text-tertiary)]"
                          >
                            ·
                          </span>
                          <span>
                            {property ? property.name : 'All Properties'}
                          </span>
                          <span
                            aria-hidden="true"
                            className="text-[var(--text-tertiary)]"
                          >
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
                          className="inline-flex h-8 items-center rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer whitespace-nowrap"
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
