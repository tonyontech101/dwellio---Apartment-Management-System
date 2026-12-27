import { createSeedState } from './seed';
import type { DwellioAction, DwellioState, TenantConcern, Transaction } from './types';

function nowIso(): string {
  return new Date().toISOString();
}

export function dwellioReducer(
  state: DwellioState,
  action: DwellioAction
): DwellioState {
  switch (action.type) {
    case 'RECORD_PAYMENT': {
      const { invoiceId, amount, method, paidAt, referenceNo, note } = action.payload;
      const invoice = state.invoices.find((i) => i.id === invoiceId);
      if (!invoice) return state;

      const remaining = Math.max(0, invoice.amountDue - invoice.amountPaid);
      const cleanAmount = Math.round(amount);
      if (!Number.isFinite(cleanAmount) || cleanAmount <= 0 || cleanAmount > remaining) {
        return state;
      }

      const timestamp = paidAt ?? nowIso();
      const nextNum = state.transactions.length + 1001;
      const cleanRef =
        referenceNo?.trim() ||
        `DW-${invoice.billingMonth.replace('-', '')}-${nextNum}`;

      const newTx: Transaction = {
        id: `tx-live-${Date.now()}-${nextNum}`,
        invoiceId: invoice.id,
        propertyId: invoice.propertyId,
        unitId: invoice.unitId,
        tenantId: invoice.tenantId,
        paidAt: timestamp,
        amount: cleanAmount,
        method,
        referenceNo: cleanRef,
        note: note?.trim() || undefined,
      };

      return {
        ...state,
        lastUpdatedAt: nowIso(),
        invoices: state.invoices.map((inv) =>
          inv.id === invoice.id
            ? { ...inv, amountPaid: inv.amountPaid + cleanAmount }
            : inv
        ),
        transactions: [newTx, ...state.transactions],
      };
    }

    case 'UPDATE_CONCERN_STATUS': {
      const { concernId, status, priority, ownerNote } = action.payload;
      const exists = state.concerns.some((c) => c.id === concernId);
      if (!exists) return state;

      const timestamp = nowIso();
      return {
        ...state,
        lastUpdatedAt: timestamp,
        concerns: state.concerns.map((c) =>
          c.id === concernId
            ? {
                ...c,
                status,
                priority: priority ?? c.priority,
                ownerNote: ownerNote !== undefined ? ownerNote : c.ownerNote,
                updatedAt: timestamp,
              }
            : c
        ),
      };
    }

    case 'ADD_CONCERN': {
      const { unitId, title, description, category, priority } = action.payload;
      const cleanTitle = title.trim();
      if (!cleanTitle) return state;
      const unit = state.units.find((u) => u.id === unitId);
      if (!unit) return state;
      const tenant = state.tenants.find((t) => t.unitId === unit.id);
      const timestamp = nowIso();

      const newConcern: TenantConcern = {
        id: `con-live-${Date.now()}`,
        propertyId: unit.propertyId,
        unitId: unit.id,
        tenantId: tenant?.id ?? 'unassigned',
        title: cleanTitle,
        description: description.trim() || 'Logged by property owner.',
        category,
        priority,
        status: 'open',
        createdAt: timestamp,
        updatedAt: timestamp,
        ownerNote: '',
      };

      return {
        ...state,
        lastUpdatedAt: timestamp,
        concerns: [newConcern, ...state.concerns],
      };
    }

    case 'UPDATE_UNIT_STATUS': {
      const { unitId, status } = action.payload;
      const exists = state.units.some((u) => u.id === unitId);
      if (!exists) return state;

      return {
        ...state,
        lastUpdatedAt: nowIso(),
        units: state.units.map((u) => (u.id === unitId ? { ...u, status } : u)),
      };
    }

    case 'TOUCH_SYNC': {
      return {
        ...state,
        lastUpdatedAt: action.payload?.at ?? nowIso(),
      };
    }

    case 'RESET_DEMO_DATA': {
      return createSeedState();
    }

    case 'HYDRATE_STATE': {
      return action.payload;
    }

    default:
      return state;
  }
}

export function parseStoredState(raw: string | null): DwellioState {
  if (!raw) return createSeedState();
  try {
    const parsed = JSON.parse(raw) as Partial<DwellioState>;
    if (
      !parsed ||
      typeof parsed.referenceDate !== 'string' ||
      !Array.isArray(parsed.properties) ||
      !Array.isArray(parsed.units) ||
      !Array.isArray(parsed.tenants) ||
      !Array.isArray(parsed.invoices) ||
      !Array.isArray(parsed.transactions) ||
      !Array.isArray(parsed.concerns) ||
      parsed.properties.length === 0 ||
      parsed.units.length === 0
    ) {
      return createSeedState();
    }
    return parsed as DwellioState;
  } catch {
    return createSeedState();
  }
}
