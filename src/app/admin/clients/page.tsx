'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { formatFullDate, formatPercent, formatPHP } from '@/lib/domain/format';
import { getPlanById, SUBSCRIPTION_PLANS } from '@/lib/domain/plans';
import type {
  ClientAccountStatus,
  SaaSClient,
  SubscriptionPlanId,
} from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type StatusFilter = 'all' | ClientAccountStatus;
type PlanFilter = 'all' | SubscriptionPlanId;

const CLIENT_STATUS_META: Record<
  ClientAccountStatus,
  { label: string; tone: BadgeTone }
> = {
  active: { label: 'Active', tone: 'green' },
  trial: { label: 'Trial', tone: 'blue' },
  past_due: { label: 'Past due', tone: 'red' },
  suspended: { label: 'Suspended', tone: 'neutral' },
};

const STATUS_OPTIONS: Array<{ value: ClientAccountStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'trial', label: 'Trial' },
  { value: 'past_due', label: 'Past Due' },
  { value: 'suspended', label: 'Suspended' },
];

interface OnboardFormState {
  organizationName: string;
  ownerName: string;
  ownerEmail: string;
  city: string;
  planId: SubscriptionPlanId;
  propertyCount: string;
  unitCount: string;
  activeTenants: string;
  status: ClientAccountStatus;
}

const INITIAL_FORM: OnboardFormState = {
  organizationName: '',
  ownerName: '',
  ownerEmail: '',
  city: '',
  planId: 'starter',
  propertyCount: '1',
  unitCount: '8',
  activeTenants: '6',
  status: 'active',
};

export default function AdminClientsPage() {
  const {
    adminMetrics,
    adminAddClient,
    adminUpdateClientPlan,
    adminUpdateClientStatus,
  } = useDwellio();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [planFilter, setPlanFilter] = useState<PlanFilter>('all');
  const [showOnboardForm, setShowOnboardForm] = useState(false);
  const [form, setForm] = useState<OnboardFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('new') === '1') {
      setShowOnboardForm(true);
    }

    const onOpenOnboard = () => {
      setShowOnboardForm(true);
      setFormError(null);
    };
    window.addEventListener('dwellio:admin-open-onboard', onOpenOnboard);
    return () => {
      window.removeEventListener('dwellio:admin-open-onboard', onOpenOnboard);
    };
  }, []);

  const selectedFormPlan = getPlanById(form.planId);

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    return adminMetrics.clients.filter((client) => {
      if (statusFilter !== 'all' && client.status !== statusFilter) {
        return false;
      }
      if (planFilter !== 'all' && client.planId !== planFilter) {
        return false;
      }
      if (!q) return true;
      return (
        client.organizationName.toLowerCase().includes(q) ||
        client.ownerName.toLowerCase().includes(q) ||
        client.ownerEmail.toLowerCase().includes(q) ||
        client.city.toLowerCase().includes(q)
      );
    });
  }, [adminMetrics.clients, query, statusFilter, planFilter]);

  const handlePlanSelect = (client: SaaSClient, nextPlanId: SubscriptionPlanId) => {
    if (client.planId === nextPlanId) return;
    const nextPlan = getPlanById(nextPlanId);
    adminUpdateClientPlan({ clientId: client.id, planId: nextPlanId });
    setFeedback(
      client.isPrimaryWorkspace
        ? `Updated ${client.organizationName} to ${nextPlan.name} (${formatPHP(nextPlan.monthlyPrice)}/mo) and synced the live Owner workspace.`
        : `Updated ${client.organizationName} to ${nextPlan.name} (${formatPHP(nextPlan.monthlyPrice)}/mo).`
    );
  };

  const handleStatusSelect = (
    client: SaaSClient,
    nextStatus: ClientAccountStatus
  ) => {
    if (client.status === nextStatus) return;
    adminUpdateClientStatus({ clientId: client.id, status: nextStatus });
    setFeedback(
      `Updated ${client.organizationName} status to ${CLIENT_STATUS_META[nextStatus].label}.`
    );
  };

  const handleOnboardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const organizationName = form.organizationName.trim();
    const ownerName = form.ownerName.trim();
    const ownerEmail = form.ownerEmail.trim();
    const city = form.city.trim();
    const propertyCount = Number(form.propertyCount);
    const unitCount = Number(form.unitCount);
    const activeTenants = Number(form.activeTenants);

    if (!organizationName) {
      setFormError('Organization name is required.');
      return;
    }
    if (!ownerName) {
      setFormError('Owner full name is required.');
      return;
    }
    if (!ownerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
      setFormError('Enter a valid owner email address (e.g. owner@verandasuites.ph).');
      return;
    }
    if (!city) {
      setFormError('City is required.');
      return;
    }
    if (!Number.isInteger(propertyCount) || propertyCount < 1) {
      setFormError('Properties must be a whole number of at least 1.');
      return;
    }
    if (!Number.isInteger(unitCount) || unitCount < 1) {
      setFormError('Units must be a whole number of at least 1.');
      return;
    }
    if (!Number.isInteger(activeTenants) || activeTenants < 0) {
      setFormError('Active tenants must be 0 or greater.');
      return;
    }
    if (activeTenants > unitCount) {
      setFormError('Active tenants cannot exceed total units.');
      return;
    }
    if (activeTenants > selectedFormPlan.maxTenants) {
      setFormError(
        `${selectedFormPlan.name} supports up to ${selectedFormPlan.maxTenants} active tenants. Choose a higher plan or adjust active tenants.`
      );
      return;
    }

    adminAddClient({
      organizationName,
      ownerName,
      ownerEmail,
      city,
      planId: form.planId,
      propertyCount,
      unitCount,
      activeTenants,
      status: form.status,
    });

    setForm(INITIAL_FORM);
    setFormError(null);
    setShowOnboardForm(false);
    setFeedback(
      `Onboarded ${organizationName} on the ${selectedFormPlan.name} plan (${formatPHP(selectedFormPlan.monthlyPrice)}/mo).`
    );
  };

  const hasActiveFilters =
    query.trim() !== '' || statusFilter !== 'all' || planFilter !== 'all';

  return (
    <div className="space-y-4">
      {/* Live Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border-separator)] bg-[var(--status-green-bg)] px-4 py-2.5 text-[13px] font-medium text-[var(--status-green-text)]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span>{feedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[13px] font-medium underline underline-offset-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Collapsible Onboard New Client Organization Panel */}
      {showOnboardForm && (
        <Card>
          <CardHeader
            title="Onboard new client organization"
            subtitle="Create a subscribed apartment operator account with an initial SaaS plan tier."
            action={
              <button
                type="button"
                onClick={() => {
                  setShowOnboardForm(false);
                  setFormError(null);
                }}
                aria-label="Close onboarding form"
                className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Cancel</span>
              </button>
            }
          />

          <form
            onSubmit={handleOnboardSubmit}
            noValidate
            className="border-t border-[var(--border-row)] px-5 py-4 space-y-4"
          >
            {formError && (
              <div
                role="alert"
                className="rounded-[8px] border border-[var(--border-separator)] bg-[var(--status-red-bg)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--status-red-text)]"
              >
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block space-y-1">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Organization name
                </span>
                <input
                  type="text"
                  required
                  value={form.organizationName}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      organizationName: e.target.value,
                    }))
                  }
                  placeholder="Veranda Suites Residences"
                  className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Owner full name
                </span>
                <input
                  type="text"
                  required
                  value={form.ownerName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, ownerName: e.target.value }))
                  }
                  placeholder="Marisol Bautista"
                  className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Owner email
                </span>
                <input
                  type="email"
                  required
                  value={form.ownerEmail}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, ownerEmail: e.target.value }))
                  }
                  placeholder="owner@verandasuites.ph"
                  className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  City
                </span>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, city: e.target.value }))
                  }
                  placeholder="Taguig"
                  className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Subscription plan
                </span>
                <select
                  value={form.planId}
                  onChange={(e) => {
                    const nextPlanId = e.target.value as SubscriptionPlanId;
                    setForm((prev) => ({
                      ...prev,
                      planId: nextPlanId,
                      status:
                        nextPlanId === 'free' && prev.status === 'active'
                          ? 'trial'
                          : prev.status,
                    }));
                  }}
                  className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)] cursor-pointer"
                >
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} · {formatPHP(plan.monthlyPrice)}/mo (up to{' '}
                      {plan.maxTenants})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Account status
                </span>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      status: e.target.value as ClientAccountStatus,
                    }))
                  }
                  className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)] cursor-pointer"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Properties
                </span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={form.propertyCount}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      propertyCount: e.target.value,
                    }))
                  }
                  className="num h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Units
                </span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={form.unitCount}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, unitCount: e.target.value }))
                  }
                  className="num h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Active tenants{' '}
                  <span className="num font-normal text-[var(--text-secondary)]">
                    (max {selectedFormPlan.maxTenants})
                  </span>
                </span>
                <input
                  type="number"
                  min={0}
                  max={selectedFormPlan.maxTenants}
                  step={1}
                  required
                  value={form.activeTenants}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      activeTenants: e.target.value,
                    }))
                  }
                  className="num h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-row)] pt-3.5">
              <p className="num text-[13px] text-[var(--text-secondary)]">
                Selected tier:{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {selectedFormPlan.name}
                </strong>{' '}
                ({formatPHP(selectedFormPlan.monthlyPrice)}/mo · up to{' '}
                {selectedFormPlan.maxTenants} tenants)
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setForm(INITIAL_FORM);
                    setFormError(null);
                  }}
                  className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
                >
                  Reset fields
                </button>
                <button
                  type="submit"
                  className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" strokeWidth={2} />
                  <span>Create Client Organization</span>
                </button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {/* Main Directory Card */}
      <Card>
        <CardHeader
          title="Client organizations directory"
          subtitle={`${filteredClients.length} of ${adminMetrics.totalClientsCount} organizations · changing plan or status updates platform MRR immediately`}
          action={
            <button
              type="button"
              onClick={() => {
                setShowOnboardForm((prev) => !prev);
                setFormError(null);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>
                {showOnboardForm ? 'Hide Onboarding Form' : 'Onboard New Client'}
              </span>
            </button>
          }
        />

        {/* Filter & Search Toolbar */}
        <div className="border-t border-[var(--border-row)] px-5 py-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-full overflow-x-auto">
            <SegmentedControl<StatusFilter>
              size="sm"
              ariaLabel="Filter clients by status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                {
                  value: 'all',
                  label: 'All',
                  count: adminMetrics.totalClientsCount,
                },
                {
                  value: 'active',
                  label: 'Active',
                  count: adminMetrics.activeClientsCount,
                },
                {
                  value: 'trial',
                  label: 'Trial',
                  count: adminMetrics.trialClientsCount,
                },
                {
                  value: 'past_due',
                  label: 'Past Due',
                  count: adminMetrics.pastDueClientsCount,
                },
                {
                  value: 'suspended',
                  label: 'Suspended',
                  count: adminMetrics.suspendedClientsCount,
                },
              ]}
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value as PlanFilter)}
              aria-label="Filter clients by plan"
              className="h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
            >
              <option value="all">All plans</option>
              {SUBSCRIPTION_PLANS.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name} ({formatPHP(plan.monthlyPrice)})
                </option>
              ))}
            </select>

            <div className="relative flex-1 sm:flex-initial">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-tertiary)]"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search org, owner, or city..."
                aria-label="Search client organizations"
                className="h-8 w-full sm:w-56 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] pl-8 pr-3 text-[13px] text-[var(--text-primary)]"
              />
            </div>
          </div>
        </div>

        {/* Client List / Table */}
        <div className="border-t border-[var(--border-row)]">
          {filteredClients.length === 0 ? (
            <div className="p-5">
              <EmptyState
                message="No client organizations match the current search and filters."
                action={
                  hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setStatusFilter('all');
                        setPlanFilter('all');
                      }}
                      className="h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
                    >
                      Clear filters
                    </button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
                      <th scope="col" className="py-3 pl-5 pr-3">
                        Organization &amp; owner
                      </th>
                      <th scope="col" className="py-3 px-3">
                        Footprint &amp; usage
                      </th>
                      <th scope="col" className="py-3 px-3">
                        Subscription plan
                      </th>
                      <th scope="col" className="py-3 px-3 text-right">
                        Monthly fee
                      </th>
                      <th scope="col" className="py-3 pl-3 pr-5 text-right">
                        Account status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-row)]">
                    {filteredClients.map((client) => {
                      const plan = getPlanById(client.planId);
                      const statusMeta = CLIENT_STATUS_META[client.status];
                      const usagePct =
                        plan.maxTenants > 0
                          ? (client.activeTenants / plan.maxTenants) * 100
                          : 0;
                      const barClass =
                        usagePct >= 100
                          ? 'bg-[var(--tint-red)]'
                          : usagePct >= 85
                            ? 'bg-[var(--tint-orange)]'
                            : 'bg-[var(--tint-blue)]';

                      return (
                        <tr
                          key={client.id}
                          className="hover:bg-[var(--bg-surface-secondary)] transition-colors"
                        >
                          <td className="py-3.5 pl-5 pr-3 align-top">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                                {client.organizationName}
                              </span>
                              {client.isPrimaryWorkspace && (
                                <StatusBadge label="Live workspace" tone="blue" />
                              )}
                            </div>
                            <div className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                              {client.ownerName} · {client.city}
                            </div>
                            <div className="text-[13px] text-[var(--text-secondary)]">
                              {client.ownerEmail}
                            </div>
                          </td>

                          <td className="py-3.5 px-3 align-top min-w-[180px]">
                            <div className="num flex items-baseline justify-between gap-2 text-[13px]">
                              <span className="font-medium text-[var(--text-primary)]">
                                {client.activeTenants} / {plan.maxTenants} tenants
                              </span>
                              <span
                                className={
                                  usagePct >= 100
                                    ? 'font-medium text-[var(--status-red-text)]'
                                    : usagePct >= 85
                                      ? 'font-medium text-[var(--status-orange-text)]'
                                      : 'text-[var(--text-secondary)]'
                                }
                              >
                                {formatPercent(usagePct)}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-secondary)]">
                              <div
                                className={`h-full rounded-full transition-[width] duration-300 ${barClass}`}
                                style={{
                                  width: `${Math.min(100, Math.max(0, usagePct))}%`,
                                }}
                              />
                            </div>
                            <div className="num mt-1.5 text-[13px] text-[var(--text-secondary)]">
                              {client.propertyCount}{' '}
                              {client.propertyCount === 1
                                ? 'building'
                                : 'buildings'}{' '}
                              · {client.unitCount} units
                            </div>
                          </td>

                          <td className="py-3.5 px-3 align-top">
                            <select
                              value={client.planId}
                              onChange={(e) =>
                                handlePlanSelect(
                                  client,
                                  e.target.value as SubscriptionPlanId
                                )
                              }
                              aria-label={`Subscription plan for ${client.organizationName}`}
                              className="h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
                            >
                              {SUBSCRIPTION_PLANS.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({formatPHP(p.monthlyPrice)})
                                </option>
                              ))}
                            </select>
                            <div className="num mt-1 text-[13px] text-[var(--text-secondary)]">
                              Renews {formatFullDate(client.renewsAt)}
                            </div>
                          </td>

                          <td className="num py-3.5 px-3 align-top text-right">
                            <div className="text-[14px] font-semibold text-[var(--text-primary)]">
                              {formatPHP(plan.monthlyPrice)}
                            </div>
                            <div className="text-[13px] text-[var(--text-secondary)]">
                              {client.status === 'active'
                                ? 'Billed monthly'
                                : client.status === 'past_due'
                                  ? 'At-risk MRR'
                                  : client.status === 'trial'
                                    ? 'Trial account'
                                    : 'Paused'}
                            </div>
                          </td>

                          <td className="py-3.5 pl-3 pr-5 align-top text-right">
                            <div className="inline-flex flex-col items-end gap-1.5">
                              <StatusBadge
                                label={statusMeta.label}
                                tone={statusMeta.tone}
                                dot
                              />
                              <select
                                value={client.status}
                                onChange={(e) =>
                                  handleStatusSelect(
                                    client,
                                    e.target.value as ClientAccountStatus
                                  )
                                }
                                aria-label={`Account status for ${client.organizationName}`}
                                className="h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
                              >
                                {STATUS_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile & Tablet Stacked Cards */}
              <ul className="divide-y divide-[var(--border-row)] lg:hidden">
                {filteredClients.map((client) => {
                  const plan = getPlanById(client.planId);
                  const statusMeta = CLIENT_STATUS_META[client.status];
                  const usagePct =
                    plan.maxTenants > 0
                      ? (client.activeTenants / plan.maxTenants) * 100
                      : 0;
                  const barClass =
                    usagePct >= 100
                      ? 'bg-[var(--tint-red)]'
                      : usagePct >= 85
                        ? 'bg-[var(--tint-orange)]'
                        : 'bg-[var(--tint-blue)]';

                  return (
                    <li key={client.id} className="px-5 py-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                              {client.organizationName}
                            </span>
                            {client.isPrimaryWorkspace && (
                              <StatusBadge label="Live workspace" tone="blue" />
                            )}
                          </div>
                          <div className="text-[13px] text-[var(--text-secondary)]">
                            {client.ownerName} · {client.city}
                          </div>
                          <div className="text-[13px] text-[var(--text-secondary)] truncate">
                            {client.ownerEmail}
                          </div>
                        </div>
                        <StatusBadge
                          label={statusMeta.label}
                          tone={statusMeta.tone}
                          dot
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="num flex items-center justify-between text-[13px]">
                          <span className="font-medium text-[var(--text-primary)]">
                            {client.activeTenants} / {plan.maxTenants} tenants
                          </span>
                          <span className="text-[var(--text-secondary)]">
                            {client.propertyCount} bldg · {client.unitCount}{' '}
                            units · {formatPHP(plan.monthlyPrice)}/mo
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-secondary)]">
                          <div
                            className={`h-full rounded-full transition-[width] duration-300 ${barClass}`}
                            style={{
                              width: `${Math.min(100, Math.max(0, usagePct))}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <label className="block space-y-1">
                          <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                            Plan
                          </span>
                          <select
                            value={client.planId}
                            onChange={(e) =>
                              handlePlanSelect(
                                client,
                                e.target.value as SubscriptionPlanId
                              )
                            }
                            aria-label={`Subscription plan for ${client.organizationName}`}
                            className="h-8 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
                          >
                            {SUBSCRIPTION_PLANS.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({formatPHP(p.monthlyPrice)})
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="block space-y-1">
                          <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                            Status
                          </span>
                          <select
                            value={client.status}
                            onChange={(e) =>
                              handleStatusSelect(
                                client,
                                e.target.value as ClientAccountStatus
                              )
                            }
                            aria-label={`Account status for ${client.organizationName}`}
                            className="h-8 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
