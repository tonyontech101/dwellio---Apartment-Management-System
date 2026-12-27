'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { BellRing, Check, CheckCheck, Send } from 'lucide-react';
import { formatFullDate, formatTimeStamp } from '@/lib/domain/format';
import type { NotificationType } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type NotificationFilter = 'all' | 'unread' | NotificationType;

const TYPE_META: Record<NotificationType, { label: string; tone: BadgeTone }> = {
  overdue_alert: { label: 'Overdue Alert', tone: 'red' },
  rent_reminder: { label: 'Rent Reminder', tone: 'orange' },
  payment_confirmation: { label: 'Payment Confirmation', tone: 'green' },
  announcement: { label: 'Announcement', tone: 'blue' },
};

export default function OwnerNotificationsPage() {
  const {
    state,
    metrics,
    scope,
    unreadNotificationsCount,
    openSheet,
    sendOverdueAlerts,
    markNotificationRead,
    markAllNotificationsRead,
  } = useDwellio();

  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [dispatchConfirmation, setDispatchConfirmation] = useState<string | null>(null);

  useEffect(() => {
    setDispatchConfirmation(null);
  }, [scope]);

  const propertyById = useMemo(
    () => new Map(state.properties.map((p) => [p.id, p])),
    [state.properties]
  );

  const scopedNotifications = useMemo(() => {
    return state.notifications
      .filter(
        (n) => scope === 'all' || n.propertyId === 'all' || n.propertyId === scope
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state.notifications, scope]);

  const filteredNotifications = useMemo(() => {
    if (filter === 'all') return scopedNotifications;
    if (filter === 'unread') return scopedNotifications.filter((n) => !n.read);
    return scopedNotifications.filter((n) => n.type === filter);
  }, [scopedNotifications, filter]);

  const handleSendOverdueAlerts = () => {
    if (metrics.overdueCount === 0) return;
    const count = metrics.overdueCount;
    sendOverdueAlerts({ scope });
    setDispatchConfirmation(
      `Dispatched ${count} overdue rent ${count === 1 ? 'alert' : 'alerts'} for ${
        metrics.activeProperty ? metrics.activeProperty.name : 'all properties'
      }.`
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Control Row */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="max-w-full overflow-x-auto pb-0.5">
          <SegmentedControl<NotificationFilter>
            ariaLabel="Filter notifications"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'unread', label: 'Unread', count: unreadNotificationsCount },
              { value: 'overdue_alert', label: 'Overdue' },
              { value: 'rent_reminder', label: 'Reminders' },
              { value: 'payment_confirmation', label: 'Confirmations' },
              { value: 'announcement', label: 'Announcements' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={metrics.overdueCount === 0}
            onClick={handleSendOverdueAlerts}
            className={`inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-3 text-[13px] font-medium transition-colors whitespace-nowrap ${
              metrics.overdueCount === 0
                ? 'border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] cursor-not-allowed'
                : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer'
            }`}
          >
            <BellRing className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span className="num">Send Overdue Alerts ({metrics.overdueCount})</span>
          </button>

          <button
            type="button"
            disabled={unreadNotificationsCount === 0}
            onClick={markAllNotificationsRead}
            className={`inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-3 text-[13px] font-medium transition-colors whitespace-nowrap ${
              unreadNotificationsCount === 0
                ? 'border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] cursor-not-allowed'
                : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer'
            }`}
          >
            <CheckCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      {dispatchConfirmation && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border-separator)] bg-[var(--status-green-bg)] px-4 py-2.5 text-[13px] font-medium text-[var(--status-green-text)]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>{dispatchConfirmation}</span>
          </span>
          <button
            type="button"
            onClick={() => setDispatchConfirmation(null)}
            className="text-[13px] font-medium underline underline-offset-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Notification List */}
      <Card>
        <CardHeader
          title="Notification feed"
          subtitle={`${filteredNotifications.length} ${
            filteredNotifications.length === 1 ? 'notice' : 'notices'
          } · ${unreadNotificationsCount} unread in current scope`}
        />

        <div className="border-t border-[var(--border-row)] px-5 py-2">
          {filteredNotifications.length === 0 ? (
            <div className="py-4">
              <EmptyState
                message="No notifications match this filter."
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
              {filteredNotifications.map((notice) => {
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
                        aria-label={notice.read ? undefined : 'Unread notification'}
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
                          <span>To: {notice.recipientLabel}</span>
                          <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                            ·
                          </span>
                          <span>{property ? property.name : 'All Properties'}</span>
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
