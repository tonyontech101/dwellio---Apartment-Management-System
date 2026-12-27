'use client';

import React, { useEffect, useState } from 'react';
import type {
  NotificationChannel,
  Property,
  PropertyId,
} from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SlideOverSheet } from '@/components/ui/sheet';

type ManualNoticeType = 'announcement' | 'rent_reminder' | 'overdue_alert';

interface NotificationSheetProps {
  open: boolean;
  onClose: () => void;
}

interface FormErrors {
  recipientLabel?: string;
  title?: string;
  message?: string;
}

function defaultRecipientForScope(
  properties: Property[],
  target: PropertyId | 'all'
): string {
  if (target === 'all') return 'All Tenants · All Properties';
  const prop = properties.find((p) => p.id === target);
  return prop ? `All Tenants · ${prop.name}` : 'All Tenants';
}

export function NotificationSheet({ open, onClose }: NotificationSheetProps) {
  const { state, scope, sendNotification } = useDwellio();

  const [noticeType, setNoticeType] = useState<ManualNoticeType>('announcement');
  const [propertyId, setPropertyId] = useState<PropertyId | 'all'>('all');
  const [channel, setChannel] = useState<NotificationChannel>('In-App');
  const [recipientLabel, setRecipientLabel] = useState('');
  const [recipientEdited, setRecipientEdited] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!open) return;
    setNoticeType('announcement');
    setPropertyId(scope);
    setChannel('In-App');
    setRecipientLabel(defaultRecipientForScope(state.properties, scope));
    setRecipientEdited(false);
    setTitle('');
    setMessage('');
    setErrors({});
  }, [open, scope, state.properties]);

  const clearError = (field: keyof FormErrors) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const handleScopeChange = (nextScope: PropertyId | 'all') => {
    setPropertyId(nextScope);
    if (!recipientEdited) {
      setRecipientLabel(defaultRecipientForScope(state.properties, nextScope));
      clearError('recipientLabel');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    const cleanRecipient = recipientLabel.trim();
    const cleanTitle = title.trim();
    const cleanMessage = message.trim();

    if (!cleanRecipient) {
      nextErrors.recipientLabel = 'Specify the recipient group or tenant.';
    }
    if (!cleanTitle) {
      nextErrors.title = 'Enter a subject title for this notice.';
    }
    if (!cleanMessage) {
      nextErrors.message = 'Enter the message body to send.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    sendNotification({
      propertyId,
      type: noticeType,
      channel,
      recipientLabel: cleanRecipient,
      title: cleanTitle,
      message: cleanMessage,
    });
    onClose();
  };

  return (
    <SlideOverSheet
      open={open}
      onClose={onClose}
      title="Send Notification"
      subtitle="Dispatch a rent reminder, overdue notice, or building announcement."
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
            form="notification-form"
            className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] cursor-pointer"
          >
            Send Notice
          </button>
        </div>
      }
    >
      <form
        id="notification-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        <div>
          <div className="mb-1.5 text-[13px] font-medium text-[var(--text-primary)]">
            Notice type
          </div>
          <SegmentedControl<ManualNoticeType>
            ariaLabel="Notice type"
            value={noticeType}
            onChange={setNoticeType}
            options={[
              { value: 'announcement', label: 'Announcement' },
              { value: 'rent_reminder', label: 'Reminder' },
              { value: 'overdue_alert', label: 'Overdue' },
            ]}
          />
        </div>

        <div>
          <label
            htmlFor="notice-scope"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Building scope
          </label>
          <select
            id="notice-scope"
            value={propertyId}
            onChange={(e) => handleScopeChange(e.target.value)}
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          >
            <option value="all">All Properties</option>
            {state.properties.map((prop) => (
              <option key={prop.id} value={prop.id}>
                {prop.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-1.5 text-[13px] font-medium text-[var(--text-primary)]">
            Delivery channel
          </div>
          <SegmentedControl<NotificationChannel>
            ariaLabel="Delivery channel"
            value={channel}
            onChange={setChannel}
            options={[
              { value: 'In-App', label: 'In-App' },
              { value: 'SMS', label: 'SMS' },
              { value: 'Email', label: 'Email' },
            ]}
          />
        </div>

        <div>
          <label
            htmlFor="notice-recipient"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Recipient
          </label>
          <input
            id="notice-recipient"
            type="text"
            placeholder="e.g., All Tenants · Acacia Residences"
            value={recipientLabel}
            onChange={(e) => {
              setRecipientLabel(e.target.value);
              setRecipientEdited(true);
              clearError('recipientLabel');
            }}
            aria-invalid={Boolean(errors.recipientLabel)}
            aria-describedby={
              errors.recipientLabel ? 'notice-recipient-error' : undefined
            }
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          />
          {errors.recipientLabel && (
            <p
              id="notice-recipient-error"
              className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
            >
              {errors.recipientLabel}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="notice-title"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Title
          </label>
          <input
            id="notice-title"
            type="text"
            placeholder="e.g., Scheduled water tank inspection"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearError('title');
            }}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'notice-title-error' : undefined}
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          />
          {errors.title && (
            <p
              id="notice-title-error"
              className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
            >
              {errors.title}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="notice-message"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Message
          </label>
          <textarea
            id="notice-message"
            rows={4}
            placeholder="Write a clear message with dates, payment instructions, or building reminders..."
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              clearError('message');
            }}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={
              errors.message ? 'notice-message-error' : undefined
            }
            className="w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-[13px] text-[var(--text-primary)]"
          />
          {errors.message && (
            <p
              id="notice-message-error"
              className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
            >
              {errors.message}
            </p>
          )}
        </div>
      </form>
    </SlideOverSheet>
  );
}
