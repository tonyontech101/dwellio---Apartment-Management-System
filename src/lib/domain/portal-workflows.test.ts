import { describe, expect, it } from 'vitest';
import { createSeedState } from './seed';
import { selectDashboardMetrics } from './metrics';
import { dwellioReducer, parseStoredState } from './reducer';
import {
  maskConcernIdentity,
  selectStaffMetrics,
  selectTenantMetrics,
} from './portal-metrics';
import { selectAdminMetrics } from './admin-metrics';

describe('tenant online payment submission and staff/owner verification workflows', () => {
  it('SUBMIT_TENANT_PAYMENT creates a pending_verification submission, logs activity, notifies owner/staff, and does not mark invoice paid yet', () => {
    const initial = createSeedState();
    // Marco Villanueva (ten-09, unit-ac-204) has ₱14,000 remaining on inv-2026-12-unit-ac-204
    const targetInvoice = initial.invoices.find(
      (i) => i.id === 'inv-2026-12-unit-ac-204'
    )!;
    const remainingBefore = targetInvoice.amountDue - targetInvoice.amountPaid;
    expect(remainingBefore).toBe(14000);

    const afterSubmit = dwellioReducer(initial, {
      type: 'SUBMIT_TENANT_PAYMENT',
      payload: {
        invoiceId: targetInvoice.id,
        amount: 14000,
        method: 'Maya',
        referenceNo: 'MY-77401298',
        note: 'Settling remaining December balance',
      },
    });

    expect(afterSubmit.paymentSubmissions).toHaveLength(
      initial.paymentSubmissions.length + 1
    );
    const created = afterSubmit.paymentSubmissions[0];
    expect(created.status).toBe('pending_verification');
    expect(created.invoiceId).toBe(targetInvoice.id);
    expect(created.amount).toBe(14000);
    expect(created.method).toBe('Maya');
    expect(created.referenceNo).toBe('MY-77401298');

    // Invoice must remain unchanged until verified
    const invAfter = afterSubmit.invoices.find((i) => i.id === targetInvoice.id)!;
    expect(invAfter.amountPaid).toBe(targetInvoice.amountPaid);
    expect(afterSubmit.transactions).toHaveLength(initial.transactions.length);

    // Owner/staff notification and activity log created
    expect(afterSubmit.notifications).toHaveLength(
      initial.notifications.length + 1
    );
    expect(afterSubmit.notifications[0].propertyId).toBe('prop-acacia');
    expect(afterSubmit.activityLogs).toHaveLength(initial.activityLogs.length + 1);
    expect(afterSubmit.activityLogs[0].category).toBe('Payment');

    // Rejects invalid submissions (empty ref, <= 0, > remaining)
    expect(
      dwellioReducer(initial, {
        type: 'SUBMIT_TENANT_PAYMENT',
        payload: {
          invoiceId: targetInvoice.id,
          amount: 14000,
          method: 'GCash',
          referenceNo: '   ',
        },
      })
    ).toBe(initial);

    expect(
      dwellioReducer(initial, {
        type: 'SUBMIT_TENANT_PAYMENT',
        payload: {
          invoiceId: targetInvoice.id,
          amount: remainingBefore + 1,
          method: 'GCash',
          referenceNo: 'GC-999999',
        },
      })
    ).toBe(initial);
  });

  it('VERIFY_PAYMENT_SUBMISSION verifies submission, updates invoice.amountPaid, appends settled Transaction, raises Owner collected revenue, notifies tenant, and logs activity', () => {
    const initial = createSeedState();
    const beforeOwner = selectDashboardMetrics(initial, 'all');
    const pendingSub = initial.paymentSubmissions.find((s) => s.id === 'sub-01')!;
    expect(pendingSub.status).toBe('pending_verification');
    expect(pendingSub.amount).toBe(18000);

    const afterVerify = dwellioReducer(initial, {
      type: 'VERIFY_PAYMENT_SUBMISSION',
      payload: {
        submissionId: 'sub-01',
        reviewedBy: 'Grace Tolentino',
        reviewNote: 'Matched GCash settlement batch #44',
      },
    });

    const verifiedSub = afterVerify.paymentSubmissions.find(
      (s) => s.id === 'sub-01'
    )!;
    expect(verifiedSub.status).toBe('verified');
    expect(verifiedSub.reviewedBy).toBe('Grace Tolentino');
    expect(verifiedSub.reviewNote).toBe('Matched GCash settlement batch #44');
    expect(verifiedSub.reviewedAt).toBeTruthy();

    // Invoice paid amount incremented
    const inv = afterVerify.invoices.find(
      (i) => i.id === pendingSub.invoiceId
    )!;
    expect(inv.amountPaid).toBe(18000);

    // Settled transaction appended
    expect(afterVerify.transactions).toHaveLength(
      initial.transactions.length + 1
    );
    const tx = afterVerify.transactions[0];
    expect(tx.invoiceId).toBe(pendingSub.invoiceId);
    expect(tx.amount).toBe(18000);
    expect(tx.method).toBe('GCash');
    expect(tx.referenceNo).toBe('GC-88492011');

    // Owner collected revenue rises and overdue count drops
    const afterOwner = selectDashboardMetrics(afterVerify, 'all');
    expect(afterOwner.monthlyCollectedIncome).toBe(
      beforeOwner.monthlyCollectedIncome + 18000
    );
    expect(afterOwner.annualCollectedIncome).toBe(
      beforeOwner.annualCollectedIncome + 18000
    );
    expect(afterOwner.overdueCount).toBe(beforeOwner.overdueCount - 1);

    // Emits payment_confirmation notification & activity log with reviewer actor
    expect(afterVerify.notifications[0].type).toBe('payment_confirmation');
    expect(afterVerify.notifications[0].recipientLabel).toContain(
      'Clarisse Mendoza'
    );
    expect(afterVerify.activityLogs[0].category).toBe('Payment');
    expect(afterVerify.activityLogs[0].actor).toBe('Grace Tolentino');

    // Verifying an already-verified submission is a no-op
    expect(
      dwellioReducer(afterVerify, {
        type: 'VERIFY_PAYMENT_SUBMISSION',
        payload: { submissionId: 'sub-01', reviewedBy: 'Owner' },
      })
    ).toBe(afterVerify);
  });

  it('REJECT_PAYMENT_SUBMISSION marks submission rejected with reviewNote, leaves invoice unpaid, emits tenant notice, and logs activity', () => {
    const initial = createSeedState();
    const pendingSub = initial.paymentSubmissions.find((s) => s.id === 'sub-02')!;
    const invBefore = initial.invoices.find(
      (i) => i.id === pendingSub.invoiceId
    )!;

    const afterReject = dwellioReducer(initial, {
      type: 'REJECT_PAYMENT_SUBMISSION',
      payload: {
        submissionId: 'sub-02',
        reviewedBy: 'Elena Domingo',
        reviewNote: 'Reference number not found in BPI corporate ledger',
      },
    });

    const rejectedSub = afterReject.paymentSubmissions.find(
      (s) => s.id === 'sub-02'
    )!;
    expect(rejectedSub.status).toBe('rejected');
    expect(rejectedSub.reviewedBy).toBe('Elena Domingo');
    expect(rejectedSub.reviewNote).toBe(
      'Reference number not found in BPI corporate ledger'
    );
    expect(rejectedSub.reviewedAt).toBeTruthy();

    // Invoice stays unpaid and no transaction added
    const invAfter = afterReject.invoices.find(
      (i) => i.id === pendingSub.invoiceId
    )!;
    expect(invAfter.amountPaid).toBe(invBefore.amountPaid);
    expect(afterReject.transactions).toHaveLength(initial.transactions.length);

    // Tenant notice and activity log emitted
    expect(afterReject.notifications).toHaveLength(
      initial.notifications.length + 1
    );
    expect(afterReject.notifications[0].recipientLabel).toContain(
      'Rafael Pascual'
    );
    expect(afterReject.notifications[0].message).toContain(
      'Reference number not found in BPI corporate ledger'
    );
    expect(afterReject.activityLogs[0].actor).toBe('Elena Domingo');
    expect(afterReject.activityLogs[0].category).toBe('Payment');

    // Blank reviewNote is rejected as a no-op
    expect(
      dwellioReducer(initial, {
        type: 'REJECT_PAYMENT_SUBMISSION',
        payload: {
          submissionId: 'sub-02',
          reviewedBy: 'Elena Domingo',
          reviewNote: '   ',
        },
      })
    ).toBe(initial);
  });
});

describe('anonymous concerns and identity masking', () => {
  it('masks resident name and unit when isAnonymous is true and exposes full details when false', () => {
    const state = createSeedState();
    const anonConcern = state.concerns.find((c) => c.id === 'con-08')!;
    expect(anonConcern.isAnonymous).toBe(true);

    const anonTenant = state.tenants.find((t) => t.id === anonConcern.tenantId);
    const anonUnit = state.units.find((u) => u.id === anonConcern.unitId);
    const masked = maskConcernIdentity(anonConcern, anonTenant, anonUnit);
    expect(masked).toEqual({
      reporterLabel: 'Anonymous Resident',
      unitLabel: 'Unit hidden',
      isAnonymous: true,
    });

    const regularConcern = state.concerns.find((c) => c.id === 'con-01')!;
    const regTenant = state.tenants.find((t) => t.id === regularConcern.tenantId)!;
    const regUnit = state.units.find((u) => u.id === regularConcern.unitId)!;
    const exposed = maskConcernIdentity(regularConcern, regTenant, regUnit);
    expect(exposed).toEqual({
      reporterLabel: regTenant.fullName,
      unitLabel: `Unit ${regUnit.code}`,
      isAnonymous: false,
    });

    // ADD_CONCERN preserves isAnonymous flag and masks identity in activity log
    const afterAnonAdd = dwellioReducer(state, {
      type: 'ADD_CONCERN',
      payload: {
        unitId: 'unit-ac-204',
        title: 'Trash chute odor on 2nd floor',
        description: 'Needs disinfecting near service closet.',
        category: 'Noise',
        priority: 'normal',
        isAnonymous: true,
      },
    });
    expect(afterAnonAdd.concerns[0].isAnonymous).toBe(true);
    expect(afterAnonAdd.activityLogs[0].detail).not.toContain('204');
    expect(afterAnonAdd.activityLogs[0].detail).toContain('Anonymous Resident');
  });
});

describe('staff RBAC scoping selector', () => {
  it('restricts buildings, units, submissions, concerns, and notices strictly to assignedPropertyIds and reflects staff permissions', () => {
    const state = createSeedState();
    // Ramon Flores (staff-02): Caretaker assigned ONLY to prop-acacia & prop-solana (NOT prop-mabini)
    const ramon = selectStaffMetrics(state, 'staff-02')!;
    expect(ramon).not.toBeNull();
    expect(ramon.assignedPropertyIds).toEqual(['prop-acacia', 'prop-solana']);
    expect(ramon.assignedProperties.map((p) => p.id)).toEqual([
      'prop-acacia',
      'prop-solana',
    ]);

    // Zero Mabini Lofts leakage
    expect(ramon.units.every((u) => u.propertyId !== 'prop-mabini')).toBe(true);
    expect(ramon.units).toHaveLength(26); // 14 Acacia + 12 Solana
    expect(
      ramon.pendingSubmissions.every(
        (s) => s.submission.propertyId !== 'prop-mabini'
      )
    ).toBe(true);
    expect(ramon.pendingSubmissions).toHaveLength(2);
    expect(
      ramon.concerns.every((c) => c.concern.propertyId !== 'prop-mabini')
    ).toBe(true);
    expect(
      ramon.notifications.every(
        (n) =>
          n.propertyId === 'all' ||
          n.propertyId === 'prop-acacia' ||
          n.propertyId === 'prop-solana'
      )
    ).toBe(true);
    // Mabini-specific notification not-05 must NOT appear
    expect(ramon.notifications.some((n) => n.id === 'not-05')).toBe(false);

    // Permissions reflect Caretaker defaults
    expect(ramon.permissions.recordPayments).toBe(false);
    expect(ramon.permissions.resolveConcerns).toBe(true);
    expect(ramon.permissions.sendNotifications).toBe(true);

    // Billing Clerk (staff-04) has recordPayments enabled and resolveConcerns disabled
    const grace = selectStaffMetrics(state, 'staff-04')!;
    expect(grace.permissions.recordPayments).toBe(true);
    expect(grace.permissions.resolveConcerns).toBe(false);

    // Unknown staff returns null
    expect(selectStaffMetrics(state, 'staff-unknown')).toBeNull();
  });
});

describe('tenant strict isolation selector', () => {
  it('returns only the single tenant data including their own anonymous concern with zero cross-tenant leakage', () => {
    const state = createSeedState();
    // Sofia Aquino (unit-ac-201, ten-06) authored anonymous concern con-08
    const sofia = state.tenants.find((t) => t.unitId === 'unit-ac-201')!;
    const sofiaMetrics = selectTenantMetrics(state, sofia.id)!;
    expect(sofiaMetrics).not.toBeNull();
    expect(sofiaMetrics.unit.id).toBe('unit-ac-201');
    expect(sofiaMetrics.property.id).toBe('prop-acacia');

    // Only Sofia's invoices, submissions, transactions, and concerns
    expect(
      sofiaMetrics.invoices.every((i) => i.invoice.tenantId === sofia.id)
    ).toBe(true);
    expect(
      sofiaMetrics.transactions.every(
        (t) => t.transaction.tenantId === sofia.id
      )
    ).toBe(true);
    expect(
      sofiaMetrics.submissions.every(
        (s) => s.submission.tenantId === sofia.id
      )
    ).toBe(true);
    expect(
      sofiaMetrics.concerns.every((c) => c.concern.tenantId === sofia.id)
    ).toBe(true);
    // Sofia can still see her own anonymous concern con-08
    expect(sofiaMetrics.concerns.some((c) => c.concern.id === 'con-08')).toBe(
      true
    );

    // Sofia must NOT see Marco's overdue alert (not-01), Clarisse's overdue alert (not-02),
    // Patricia's confirmation (not-04), or Lianne's confirmation (not-05)
    expect(sofiaMetrics.notices.some((n) => n.id === 'not-01')).toBe(false);
    expect(sofiaMetrics.notices.some((n) => n.id === 'not-02')).toBe(false);
    expect(sofiaMetrics.notices.some((n) => n.id === 'not-04')).toBe(false);
    expect(sofiaMetrics.notices.some((n) => n.id === 'not-05')).toBe(false);
    // Sofia DOES see global announcement not-06
    expect(sofiaMetrics.notices.some((n) => n.id === 'not-06')).toBe(true);

    // Marco Villanueva (ten-09, unit-ac-204) sees his own overdue alert (not-01) and ₱14,000 balance
    const marcoMetrics = selectTenantMetrics(state, 'ten-09')!;
    expect(marcoMetrics.currentBalanceDue).toBe(14000);
    expect(marcoMetrics.notices.some((n) => n.id === 'not-01')).toBe(true);
    expect(marcoMetrics.notices.some((n) => n.id === 'not-02')).toBe(false);
    // Marco does NOT see Clarisse's payment submission sub-01
    expect(marcoMetrics.submissions).toHaveLength(0);

    // Clarisse Mendoza (unit-ac-301) sees her own pending submission sub-01
    const clarisse = state.tenants.find((t) => t.unitId === 'unit-ac-301')!;
    const clarisseMetrics = selectTenantMetrics(state, clarisse.id)!;
    expect(clarisseMetrics.pendingSubmissions).toHaveLength(1);
    expect(clarisseMetrics.pendingSubmissions[0].submission.id).toBe('sub-01');

    expect(selectTenantMetrics(state, 'ten-does-not-exist')).toBeNull();
  });
});

describe('Super Admin SaaS metrics and client lifecycle actions', () => {
  it('computes exact activeMRR, atRiskMRR, projectedARR, planBreakdown, and live-syncs primary workspace', () => {
    const initial = createSeedState();
    const admin = selectAdminMetrics(initial);

    // 6 seeded clients: 2 active Business (1499*2), 1 active Pro (699), 1 active Starter (299) = 3996
    expect(admin.clients).toHaveLength(6);
    expect(admin.activeClientsCount).toBe(4);
    expect(admin.trialClientsCount).toBe(1);
    expect(admin.pastDueClientsCount).toBe(1);
    expect(admin.suspendedClientsCount).toBe(0);
    expect(admin.activeMRR).toBe(3996);
    expect(admin.atRiskMRR).toBe(699);
    expect(admin.projectedARR).toBe(3996 * 12);

    // Sum of planBreakdown MRR equals activeMRR
    const breakdownSum = admin.planBreakdown.reduce((sum, b) => sum + b.mrr, 0);
    expect(breakdownSum).toBe(admin.activeMRR);

    // Primary workspace live-syncs with state.tenants & state.properties
    const primaryBefore = admin.clients.find((c) => c.isPrimaryWorkspace)!;
    expect(primaryBefore.activeTenants).toBe(32);
    expect(primaryBefore.propertyCount).toBe(3);
    expect(primaryBefore.unitCount).toBe(36);

    const afterLeaseEnd = dwellioReducer(initial, {
      type: 'END_LEASE',
      payload: { tenantId: initial.tenants[0].id },
    });
    const adminAfterLeaseEnd = selectAdminMetrics(afterLeaseEnd);
    const primaryAfterEnd = adminAfterLeaseEnd.clients.find(
      (c) => c.isPrimaryWorkspace
    )!;
    expect(primaryAfterEnd.activeTenants).toBe(31);

    // ADMIN_UPDATE_CLIENT_PLAN on primary client updates state.subscription.planId too
    const afterPlanChange = dwellioReducer(afterLeaseEnd, {
      type: 'ADMIN_UPDATE_CLIENT_PLAN',
      payload: { clientId: primaryBefore.id, planId: 'professional' },
    });
    expect(afterPlanChange.subscription.planId).toBe('professional');
    const adminAfterPlan = selectAdminMetrics(afterPlanChange);
    expect(
      adminAfterPlan.clients.find((c) => c.isPrimaryWorkspace)?.planId
    ).toBe('professional');
    expect(adminAfterPlan.activeMRR).toBe(3996 - 1499 + 699);
  });

  it('supports ADMIN_ADD_CLIENT, ADMIN_UPDATE_CLIENT_STATUS, and parseStoredState v3 fallback', () => {
    const initial = createSeedState();

    const afterAdd = dwellioReducer(initial, {
      type: 'ADMIN_ADD_CLIENT',
      payload: {
        organizationName: 'Davao Palm Residences',
        ownerName: 'Marisol Duterte-Go',
        ownerEmail: 'marisol@davaopalm.ph',
        city: 'Davao City',
        planId: 'starter',
        propertyCount: 1,
        unitCount: 12,
        activeTenants: 8,
        status: 'active',
      },
    });
    expect(afterAdd.saasClients).toHaveLength(7);
    const added = afterAdd.saasClients[afterAdd.saasClients.length - 1];
    expect(added.organizationName).toBe('Davao Palm Residences');
    expect(selectAdminMetrics(afterAdd).activeMRR).toBe(3996 + 299);
    expect(afterAdd.activityLogs[0].actor).toBe('Super Admin');

    // Suspending the added client removes its MRR from activeMRR
    const afterSuspend = dwellioReducer(afterAdd, {
      type: 'ADMIN_UPDATE_CLIENT_STATUS',
      payload: { clientId: added.id, status: 'suspended' },
    });
    expect(
      afterSuspend.saasClients.find((c) => c.id === added.id)?.status
    ).toBe('suspended');
    expect(selectAdminMetrics(afterSuspend).activeMRR).toBe(3996);
    expect(selectAdminMetrics(afterSuspend).suspendedClientsCount).toBe(1);

    // parseStoredState v3 fallback: v2 payload without paymentSubmissions & saasClients falls back to fresh v3 seed
    const v2Shape = {
      ...initial,
      paymentSubmissions: undefined,
      saasClients: undefined,
    };
    const recovered = parseStoredState(JSON.stringify(v2Shape));
    expect(recovered.paymentSubmissions).toHaveLength(2);
    expect(recovered.saasClients).toHaveLength(6);

    // Valid v3 payload round-trips cleanly
    const roundTripped = parseStoredState(JSON.stringify(afterSuspend));
    expect(roundTripped.saasClients).toHaveLength(7);
  });
});
