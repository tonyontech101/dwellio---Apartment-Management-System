import { validateDeposit } from './deposits';
import { previewMonthlyBills } from './financial-metrics';
import { formatPHP } from './format';
import { getInvoiceLineItems, getInvoiceNumber, sumLineItems } from './invoices';
import { getLeaseRecipients } from './lease-documents';
import { deriveInvoiceStatus } from './metrics';
import { getPlanById, SUBSCRIPTION_PLANS } from './plans';
import { createSeedState } from './seed';
import type {
  ActivityCategory,
  ActivityLogEntry,
  ClientAccountStatus,
  DwellioAction,
  DwellioState,
  Expense,
  InvoiceLineItem,
  NotificationItem,
  PaymentSubmission,
  Property,
  PropertyId,
  RentInvoice,
  SaaSClient,
  StaffMember,
  SubscriptionPlanId,
  Tenant,
  TenantConcern,
  Transaction,
  Unit,
} from './types';

let idSequence = 1;

function nextId(prefix: string): string {
  const seq = idSequence++;
  return `${prefix}-${Date.now()}-${seq}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function createLog(
  category: ActivityCategory,
  action: string,
  detail: string,
  propertyId: PropertyId | 'all' = 'all',
  timestamp: string = nowIso(),
  actor: string = 'Owner'
): ActivityLogEntry {
  return {
    id: nextId('log'),
    timestamp,
    actor,
    category,
    action,
    detail,
    propertyId,
  };
}

function countActiveTenants(state: DwellioState): number {
  return state.tenants.filter((t) => t.status === 'active').length;
}

const VALID_PLAN_IDS = new Set<SubscriptionPlanId>(
  SUBSCRIPTION_PLANS.map((p) => p.id)
);

const VALID_CLIENT_STATUSES = new Set<ClientAccountStatus>([
  'active',
  'trial',
  'past_due',
  'suspended',
]);

function nextRenewalDate(referenceDate: string): string {
  const [yearStr, monthStr, dayStr] = referenceDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!year || !month || !day) return '2027-01-27';
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const maxDay = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate();
  const clampedDay = Math.min(day, maxDay);
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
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
      const updatedAt = nowIso();
      const nextNum = state.transactions.length + 1001;
      const cleanRef =
        referenceNo?.trim() ||
        `DW-${invoice.billingMonth.replace('-', '')}-${nextNum}`;

      const property = state.properties.find((p) => p.id === invoice.propertyId);
      const unit = state.units.find((u) => u.id === invoice.unitId);
      const tenant = state.tenants.find((t) => t.id === invoice.tenantId);

      const newTx: Transaction = {
        id: nextId('tx-live'),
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

      const unitLabel = unit ? `Unit ${unit.code}` : invoice.unitId;
      const propLabel = property?.shortName ?? invoice.propertyId;
      const tenantName = tenant?.fullName ?? 'Tenant';

      const confirmation: NotificationItem = {
        id: nextId('not'),
        propertyId: invoice.propertyId,
        type: 'payment_confirmation',
        title: `Payment confirmed · ${propLabel} ${unitLabel}`,
        message: `Received ${formatPHP(cleanAmount)} from ${tenantName} via ${method} (${cleanRef}) for ${invoice.billingMonth} rent.`,
        recipientLabel: `${tenantName} (${unitLabel})`,
        channel: 'In-App',
        createdAt: timestamp,
        read: false,
      };

      const log = createLog(
        'Payment',
        'Recorded rent payment',
        `${formatPHP(cleanAmount)} from ${tenantName} (${propLabel} ${unitLabel}) via ${method}`,
        invoice.propertyId,
        updatedAt
      );

      return {
        ...state,
        lastUpdatedAt: updatedAt,
        invoices: state.invoices.map((inv) =>
          inv.id === invoice.id
            ? { ...inv, amountPaid: inv.amountPaid + cleanAmount }
            : inv
        ),
        transactions: [newTx, ...state.transactions],
        notifications: [confirmation, ...state.notifications],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'UPDATE_CONCERN_STATUS': {
      const { concernId, status, priority, ownerNote } = action.payload;
      const concern = state.concerns.find((c) => c.id === concernId);
      if (!concern) return state;

      const timestamp = nowIso();
      const property = state.properties.find((p) => p.id === concern.propertyId);
      const unit = state.units.find((u) => u.id === concern.unitId);

      const log = createLog(
        'Concern',
        `Updated concern to ${status.replace('_', ' ')}`,
        `${concern.title} (${property?.shortName ?? concern.propertyId} Unit ${unit?.code ?? concern.unitId})`,
        concern.propertyId,
        timestamp
      );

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
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'ADD_CONCERN': {
      const { unitId, title, description, category, priority, isAnonymous } =
        action.payload;
      const cleanTitle = title.trim();
      if (!cleanTitle) return state;
      const unit = state.units.find((u) => u.id === unitId);
      if (!unit) return state;

      const tenant =
        state.tenants.find((t) => t.unitId === unit.id && t.status === 'active') ??
        state.tenants.find((t) => t.unitId === unit.id);
      const property = state.properties.find((p) => p.id === unit.propertyId);
      const timestamp = nowIso();
      const anonymousFlag = Boolean(isAnonymous);

      const newConcern: TenantConcern = {
        id: nextId('con-live'),
        propertyId: unit.propertyId,
        unitId: unit.id,
        tenantId: tenant?.id ?? 'unassigned',
        title: cleanTitle,
        description:
          description.trim() ||
          (anonymousFlag ? 'Submitted anonymously by resident.' : 'Logged by property owner.'),
        category,
        priority,
        status: 'open',
        createdAt: timestamp,
        updatedAt: timestamp,
        ownerNote: '',
        isAnonymous: anonymousFlag,
      };

      const propLabel = property?.shortName ?? unit.propertyId;
      const log = createLog(
        'Concern',
        anonymousFlag ? 'Logged anonymous resident concern' : 'Logged tenant concern',
        anonymousFlag
          ? `${cleanTitle} (${propLabel} · Anonymous Resident)`
          : `${cleanTitle} (${propLabel} Unit ${unit.code})`,
        unit.propertyId,
        timestamp,
        anonymousFlag ? 'Anonymous Resident' : 'Owner'
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        concerns: [newConcern, ...state.concerns],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'UPDATE_UNIT_STATUS': {
      const { unitId, status } = action.payload;
      const unit = state.units.find((u) => u.id === unitId);
      if (!unit) return state;

      const timestamp = nowIso();
      const property = state.properties.find((p) => p.id === unit.propertyId);
      const log = createLog(
        'Property',
        `Updated unit status to ${status}`,
        `${property?.shortName ?? unit.propertyId} Unit ${unit.code}`,
        unit.propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        units: state.units.map((u) => (u.id === unitId ? { ...u, status } : u)),
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'ADD_PROPERTY': {
      const name = action.payload.name.trim();
      const shortName = action.payload.shortName.trim() || name.split(' ')[0] || name;
      const address = action.payload.address.trim();
      const city = action.payload.city.trim();
      const floors = Math.max(1, Math.round(action.payload.floors));
      if (!name || !Number.isFinite(floors)) return state;

      const timestamp = nowIso();
      const slug = shortName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'building';
      const newProperty: Property = {
        id: nextId(`prop-${slug}`),
        name,
        shortName,
        address: address || 'Metro Manila',
        city: city || 'Metro Manila',
        floors,
      };

      const log = createLog(
        'Property',
        'Added property',
        `${newProperty.name} (${newProperty.city}, ${newProperty.floors} ${newProperty.floors === 1 ? 'floor' : 'floors'})`,
        newProperty.id,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        properties: [...state.properties, newProperty],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'UPDATE_PROPERTY': {
      const { propertyId } = action.payload;
      const existing = state.properties.find((p) => p.id === propertyId);
      if (!existing) return state;

      const name = action.payload.name.trim();
      if (!name) return state;
      const shortName = action.payload.shortName.trim() || existing.shortName;
      const address = action.payload.address.trim() || existing.address;
      const city = action.payload.city.trim() || existing.city;
      const floors = Math.max(1, Math.round(action.payload.floors));
      if (!Number.isFinite(floors)) return state;

      const timestamp = nowIso();
      const log = createLog(
        'Property',
        'Updated property details',
        `${name} (${city}, ${floors} ${floors === 1 ? 'floor' : 'floors'})`,
        propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        properties: state.properties.map((p) =>
          p.id === propertyId
            ? { ...p, name, shortName, address, city, floors }
            : p
        ),
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'ADD_UNIT': {
      const { propertyId, type } = action.payload;
      const property = state.properties.find((p) => p.id === propertyId);
      if (!property) return state;

      const code = action.payload.code.trim();
      const floor = Math.max(1, Math.round(action.payload.floor));
      const monthlyRent = Math.round(action.payload.monthlyRent);
      if (!code || !Number.isFinite(floor) || !Number.isFinite(monthlyRent) || monthlyRent <= 0) {
        return state;
      }

      const duplicate = state.units.some(
        (u) =>
          u.propertyId === propertyId &&
          u.code.toLowerCase() === code.toLowerCase()
      );
      if (duplicate) return state;

      const timestamp = nowIso();
      const newUnit: Unit = {
        id: nextId('unit'),
        propertyId,
        code,
        floor,
        type,
        monthlyRent,
        status: action.payload.status ?? 'vacant',
      };

      const log = createLog(
        'Property',
        'Added unit',
        `${property.shortName} Unit ${newUnit.code} (${newUnit.type} · ${formatPHP(newUnit.monthlyRent)}/mo)`,
        propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        units: [...state.units, newUnit],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'UPDATE_UNIT': {
      const { unitId, type, status } = action.payload;
      const existing = state.units.find((u) => u.id === unitId);
      if (!existing) return state;

      const code = action.payload.code.trim();
      const floor = Math.max(1, Math.round(action.payload.floor));
      const monthlyRent = Math.round(action.payload.monthlyRent);
      if (!code || !Number.isFinite(floor) || !Number.isFinite(monthlyRent) || monthlyRent <= 0) {
        return state;
      }

      const duplicate = state.units.some(
        (u) =>
          u.id !== unitId &&
          u.propertyId === existing.propertyId &&
          u.code.toLowerCase() === code.toLowerCase()
      );
      if (duplicate) return state;

      const property = state.properties.find((p) => p.id === existing.propertyId);
      const timestamp = nowIso();
      const log = createLog(
        'Property',
        'Updated unit details',
        `${property?.shortName ?? existing.propertyId} Unit ${code} (${type} · ${formatPHP(monthlyRent)}/mo · ${status})`,
        existing.propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        units: state.units.map((u) =>
          u.id === unitId
            ? { ...u, code, floor, type, monthlyRent, status }
            : u
        ),
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'ADD_TENANT': {
      const { unitId, leaseStart, leaseEnd } = action.payload;
      const fullName = action.payload.fullName.trim();
      if (!fullName) return state;

      const unit = state.units.find((u) => u.id === unitId);
      if (!unit || unit.status !== 'vacant') return state;

      const activePlan = getPlanById(state.subscription.planId);
      if (countActiveTenants(state) >= activePlan.maxTenants) {
        return state;
      }

      const rentDueDay = Math.min(30, Math.max(1, Math.round(action.payload.rentDueDay)));
      const depositAmount = Math.max(0, Math.round(action.payload.depositAmount));
      if (!Number.isFinite(rentDueDay) || !Number.isFinite(depositAmount)) {
        return state;
      }

      const property = state.properties.find((p) => p.id === unit.propertyId);
      const timestamp = nowIso();
      const newTenant: Tenant = {
        id: nextId('ten'),
        propertyId: unit.propertyId,
        unitId: unit.id,
        fullName,
        phone: action.payload.phone.trim(),
        email: action.payload.email.trim(),
        leaseStart,
        leaseEnd,
        rentDueDay,
        depositAmount,
        agreementNotes: action.payload.agreementNotes?.trim() || undefined,
        status: 'active',
      };

      const log = createLog(
        'Tenant',
        'Added tenant & lease',
        `${newTenant.fullName} assigned to ${property?.shortName ?? unit.propertyId} Unit ${unit.code}`,
        unit.propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        tenants: [...state.tenants, newTenant],
        units: state.units.map((u) =>
          u.id === unit.id ? { ...u, status: 'occupied' } : u
        ),
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'END_LEASE': {
      const { tenantId } = action.payload;
      const tenant = state.tenants.find((t) => t.id === tenantId);
      if (!tenant || tenant.status !== 'active') return state;

      const property = state.properties.find((p) => p.id === tenant.propertyId);
      const unit = state.units.find((u) => u.id === tenant.unitId);
      const timestamp = nowIso();

      const log = createLog(
        'Tenant',
        'Ended lease & moved out',
        `${tenant.fullName} vacated ${property?.shortName ?? tenant.propertyId} Unit ${unit?.code ?? tenant.unitId}`,
        tenant.propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        tenants: state.tenants.map((t) =>
          t.id === tenantId
            ? { ...t, status: 'past', movedOutAt: state.referenceDate }
            : t
        ),
        units: state.units.map((u) =>
          u.id === tenant.unitId ? { ...u, status: 'vacant' } : u
        ),
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'GENERATE_BILLS': {
      const { billingMonth, scope } = action.payload;
      const preview = previewMonthlyBills(state, billingMonth, scope);
      if (preview.toCreateCount === 0) return state;

      const existingIds = new Set(state.invoices.map((i) => i.id));
      const newInvoices: RentInvoice[] = preview.items.map((item) => {
        const preferredId = `inv-${billingMonth}-${item.unit.id}`;
        const id = existingIds.has(preferredId) ? nextId('inv') : preferredId;
        return {
          id,
          propertyId: item.property.id,
          unitId: item.unit.id,
          tenantId: item.tenant.id,
          billingMonth,
          dueDate: item.dueDate,
          amountDue: item.amountDue,
          amountPaid: 0,
          invoiceNumber: `INV-${billingMonth.replace(/[^0-9]/g, '')}-${item.unit.code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()}`,
          lineItems: [
            {
              id: `${id}-rent`,
              type: 'rent',
              label: 'Monthly Rent',
              amount: item.amountDue,
            },
          ],
        };
      });

      const scopeProp =
        scope === 'all'
          ? null
          : state.properties.find((p) => p.id === scope) ?? null;
      const scopeLabel = scopeProp ? scopeProp.name : 'All Properties';
      const timestamp = nowIso();

      const log = createLog(
        'Billing',
        `Generated ${newInvoices.length} rent ${newInvoices.length === 1 ? 'bill' : 'bills'} for ${billingMonth}`,
        `${scopeLabel} · Total billed ${formatPHP(preview.totalAmount)}`,
        scope === 'all' ? 'all' : scope,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        invoices: [...state.invoices, ...newInvoices],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'ADD_INVOICE_LINE_ITEM': {
      const { invoiceId, type } = action.payload;
      const invoice = state.invoices.find((i) => i.id === invoiceId);
      if (!invoice) return state;

      const label = action.payload.label.trim();
      const amount = Math.round(action.payload.amount);
      if (!label || !Number.isFinite(amount) || amount === 0) return state;
      if (type !== 'adjustment' && amount < 0) return state;

      const currentItems = getInvoiceLineItems(invoice);
      const newItem: InvoiceLineItem = {
        id: nextId('li'),
        type,
        label,
        amount,
        detail: action.payload.detail?.trim() || undefined,
      };
      const nextItems = [...currentItems, newItem];
      const nextAmountDue = sumLineItems(nextItems);
      if (nextAmountDue <= 0 || nextAmountDue < invoice.amountPaid) {
        return state;
      }

      const property = state.properties.find((p) => p.id === invoice.propertyId);
      const unit = state.units.find((u) => u.id === invoice.unitId);
      const invNumber = getInvoiceNumber(invoice, unit?.code);
      const timestamp = nowIso();
      const signedLabel =
        amount < 0 ? `-${formatPHP(Math.abs(amount))}` : `+${formatPHP(amount)}`;

      const log = createLog(
        'Billing',
        amount < 0 ? 'Applied invoice credit adjustment' : 'Added invoice line item',
        `${invNumber} (${property?.shortName ?? invoice.propertyId} Unit ${unit?.code ?? invoice.unitId}) · ${label} (${signedLabel})`,
        invoice.propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        invoices: state.invoices.map((inv) =>
          inv.id === invoice.id
            ? {
                ...inv,
                invoiceNumber: inv.invoiceNumber ?? invNumber,
                lineItems: nextItems,
                amountDue: nextAmountDue,
              }
            : inv
        ),
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'REMOVE_INVOICE_LINE_ITEM': {
      const { invoiceId, lineItemId } = action.payload;
      const invoice = state.invoices.find((i) => i.id === invoiceId);
      if (!invoice) return state;

      const currentItems = getInvoiceLineItems(invoice);
      if (currentItems.length <= 1) return state;

      const targetItem = currentItems.find((item) => item.id === lineItemId);
      if (!targetItem) return state;

      const nextItems = currentItems.filter((item) => item.id !== lineItemId);
      const nextAmountDue = sumLineItems(nextItems);
      if (nextAmountDue <= 0 || nextAmountDue < invoice.amountPaid) {
        return state;
      }

      const property = state.properties.find((p) => p.id === invoice.propertyId);
      const unit = state.units.find((u) => u.id === invoice.unitId);
      const invNumber = getInvoiceNumber(invoice, unit?.code);
      const timestamp = nowIso();

      const log = createLog(
        'Billing',
        'Removed invoice line item',
        `${invNumber} (${property?.shortName ?? invoice.propertyId} Unit ${unit?.code ?? invoice.unitId}) · Removed ${targetItem.label}`,
        invoice.propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        invoices: state.invoices.map((inv) =>
          inv.id === invoice.id
            ? {
                ...inv,
                invoiceNumber: inv.invoiceNumber ?? invNumber,
                lineItems: nextItems,
                amountDue: nextAmountDue,
              }
            : inv
        ),
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'CREATE_CUSTOM_INVOICE': {
      const { tenantId } = action.payload;
      const billingMonth = action.payload.billingMonth.trim();
      const dueDate = action.payload.dueDate.trim();
      if (!/^\d{4}-\d{2}$/.test(billingMonth) || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
        return state;
      }

      const tenant = state.tenants.find(
        (t) => t.id === tenantId && t.status === 'active'
      );
      if (!tenant) return state;

      const unit = state.units.find((u) => u.id === tenant.unitId);
      const property = state.properties.find((p) => p.id === tenant.propertyId);
      if (!unit || !property) return state;

      if (!Array.isArray(action.payload.lineItems) || action.payload.lineItems.length === 0) {
        return state;
      }

      const cleanItems: InvoiceLineItem[] = [];
      for (const raw of action.payload.lineItems) {
        const label = raw.label.trim();
        const amount = Math.round(raw.amount);
        if (!label || !Number.isFinite(amount) || amount === 0) return state;
        if (raw.type !== 'adjustment' && amount < 0) return state;
        cleanItems.push({
          id: nextId('li'),
          type: raw.type,
          label,
          amount,
          detail: raw.detail?.trim() || undefined,
        });
      }

      const amountDue = sumLineItems(cleanItems);
      if (amountDue <= 0) return state;

      const existingSameCycle = state.invoices.filter(
        (inv) => inv.unitId === unit.id && inv.billingMonth === billingMonth
      ).length;
      const monthDigits = billingMonth.replace(/[^0-9]/g, '');
      const cleanUnitCode = unit.code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      const invoiceNumber =
        existingSameCycle === 0
          ? `INV-${monthDigits}-${cleanUnitCode}`
          : `INV-${monthDigits}-${cleanUnitCode}-C${existingSameCycle + 1}`;

      const newInvoice: RentInvoice = {
        id: nextId('inv-custom'),
        propertyId: property.id,
        unitId: unit.id,
        tenantId: tenant.id,
        billingMonth,
        dueDate,
        amountDue,
        amountPaid: 0,
        invoiceNumber,
        lineItems: cleanItems,
      };

      const timestamp = nowIso();
      const log = createLog(
        'Billing',
        'Created custom invoice',
        `${invoiceNumber} for ${tenant.fullName} (${property.shortName} Unit ${unit.code}) · ${cleanItems.length} ${cleanItems.length === 1 ? 'item' : 'items'} · ${formatPHP(amountDue)}`,
        property.id,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        invoices: [...state.invoices, newInvoice],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'SEND_INVOICE_REMINDER': {
      const { invoiceId } = action.payload;
      const invoice = state.invoices.find((i) => i.id === invoiceId);
      if (!invoice) return state;

      const remaining = Math.max(0, invoice.amountDue - invoice.amountPaid);
      if (remaining <= 0) return state;

      const property = state.properties.find((p) => p.id === invoice.propertyId);
      const unit = state.units.find((u) => u.id === invoice.unitId);
      const tenant = state.tenants.find((t) => t.id === invoice.tenantId);

      const propLabel = property?.shortName ?? invoice.propertyId;
      const unitLabel = unit ? `Unit ${unit.code}` : invoice.unitId;
      const tenantName = tenant?.fullName ?? 'Tenant';
      const invNumber = getInvoiceNumber(invoice, unit?.code);
      const status = deriveInvoiceStatus(invoice, state.referenceDate);
      const channel = action.payload.channel ?? 'SMS';
      const timestamp = nowIso();

      const notice: NotificationItem = {
        id: nextId('not'),
        propertyId: invoice.propertyId,
        type: status === 'overdue' ? 'overdue_alert' : 'rent_reminder',
        title:
          status === 'overdue'
            ? `Overdue balance reminder · ${propLabel} ${unitLabel}`
            : `Statement of Account reminder · ${propLabel} ${unitLabel}`,
        message: `${tenantName} (${invNumber}) has an unpaid balance of ${formatPHP(remaining)} for ${invoice.billingMonth} (due ${invoice.dueDate}).`,
        recipientLabel: `${tenantName} (${unitLabel})`,
        channel,
        createdAt: timestamp,
        read: false,
      };

      const log = createLog(
        'Notification',
        'Sent invoice payment reminder',
        `${invNumber} to ${tenantName} (${propLabel} ${unitLabel}) via ${channel} · Balance ${formatPHP(remaining)}`,
        invoice.propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        notifications: [notice, ...state.notifications],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'SAVE_LEASE_DOCUMENT': {
      const document = action.payload;
      const { tenantId } = document;
      if (tenantId === null) {
        const eligible = new Set(getLeaseRecipients(state, null).map((recipient) => recipient.id));
        const recipientIds = [...new Set(document.recipientIds)].filter((id) => eligible.has(id));
        if (document.published && recipientIds.length === 0) return state;
        return {
          ...state,
          generalLeaseDocument: { ...document, tenantId: null, recipientIds: document.published ? recipientIds : [] },
          lastUpdatedAt: document.updatedAt,
        };
      }
      if (!state.tenants.some((tenant) => tenant.id === tenantId)) return state;
      return {
        ...state,
        leaseDocuments: [
          { ...document, tenantId },
          ...state.leaseDocuments.filter((item) => item.tenantId !== tenantId),
        ],
        lastUpdatedAt: document.updatedAt,
      };
    }

    case 'RECORD_DEPOSIT': {
      if (validateDeposit(state, action.payload)) return state;
      return {
        ...state,
        depositEntries: [{ ...action.payload, id: nextId('deposit') }, ...state.depositEntries],
        lastUpdatedAt: nowIso(),
      };
    }

    case 'ADD_EXPENSE': {
      const { propertyId, category, date } = action.payload;
      const title = action.payload.title.trim();
      const vendor = action.payload.vendor.trim();
      const amount = Math.round(action.payload.amount);

      if (!title || !date.trim() || !Number.isFinite(amount) || amount <= 0) {
        return state;
      }
      if (
        propertyId !== 'portfolio' &&
        !state.properties.some((p) => p.id === propertyId)
      ) {
        return state;
      }

      const property =
        propertyId === 'portfolio'
          ? null
          : state.properties.find((p) => p.id === propertyId) ?? null;
      const timestamp = nowIso();

      const newExpense: Expense = {
        id: nextId('exp'),
        propertyId,
        category,
        title,
        amount,
        date: date.trim(),
        vendor: vendor || 'General Vendor',
        note: action.payload.note?.trim() || undefined,
        paymentStatus: action.payload.paymentStatus === 'unpaid' ? 'unpaid' : 'paid',
        receiptReference: action.payload.receiptReference?.trim() || undefined,
        dueDate: action.payload.dueDate || undefined,
        paidOn: action.payload.paymentStatus === 'unpaid' ? undefined : date.trim(),
      };

      const log = createLog(
        'Expense',
        'Recorded operating expense',
        `${newExpense.title} (${newExpense.category} · ${formatPHP(newExpense.amount)}) · ${property?.shortName ?? 'Portfolio'}`,
        propertyId === 'portfolio' ? 'all' : propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        expenses: [newExpense, ...state.expenses],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'MARK_EXPENSE_PAID': {
      const expense = state.expenses.find((item) => item.id === action.payload.expenseId);
      if (expense?.paymentStatus !== 'unpaid') return state;
      return {
        ...state,
        lastUpdatedAt: nowIso(),
        expenses: state.expenses.map((item) =>
          item.id === expense.id
            ? { ...item, paymentStatus: 'paid', paidOn: state.referenceDate >= item.date ? state.referenceDate : item.date }
            : item
        ),
      };
    }

    case 'DELETE_EXPENSE': {
      const { expenseId } = action.payload;
      const expense = state.expenses.find((e) => e.id === expenseId);
      if (!expense) return state;

      const timestamp = nowIso();
      const log = createLog(
        'Expense',
        'Deleted operating expense',
        `${expense.title} (${expense.category} · ${formatPHP(expense.amount)})`,
        expense.propertyId === 'portfolio' ? 'all' : expense.propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        expenses: state.expenses.filter((e) => e.id !== expenseId),
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'SEND_NOTIFICATION': {
      const { propertyId, type, channel } = action.payload;
      const title = action.payload.title.trim();
      const message = action.payload.message.trim();
      const recipientLabel = action.payload.recipientLabel.trim() || 'Tenants';
      if (!title || !message) return state;

      const timestamp = nowIso();
      const newNotice: NotificationItem = {
        id: nextId('not'),
        propertyId,
        type,
        title,
        message,
        recipientLabel,
        channel,
        createdAt: timestamp,
        read: false,
      };

      const log = createLog(
        'Notification',
        'Sent notification',
        `${title} to ${recipientLabel} via ${channel}`,
        propertyId,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        notifications: [newNotice, ...state.notifications],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'SEND_OVERDUE_ALERTS': {
      const { scope } = action.payload;
      const overdueInvoices = state.invoices.filter(
        (inv) =>
          (scope === 'all' || inv.propertyId === scope) &&
          deriveInvoiceStatus(inv, state.referenceDate) === 'overdue'
      );
      if (overdueInvoices.length === 0) return state;

      const propertyById = new Map(state.properties.map((p) => [p.id, p]));
      const unitById = new Map(state.units.map((u) => [u.id, u]));
      const tenantById = new Map(state.tenants.map((t) => [t.id, t]));
      const timestamp = nowIso();

      let totalOverdue = 0;
      const alerts: NotificationItem[] = overdueInvoices.map((inv) => {
        const remaining = Math.max(0, inv.amountDue - inv.amountPaid);
        totalOverdue += remaining;
        const prop = propertyById.get(inv.propertyId);
        const unit = unitById.get(inv.unitId);
        const tenant = tenantById.get(inv.tenantId);
        const unitLabel = unit ? `Unit ${unit.code}` : inv.unitId;
        const propLabel = prop?.shortName ?? inv.propertyId;
        const tenantName = tenant?.fullName ?? 'Tenant';

        return {
          id: nextId('not'),
          propertyId: inv.propertyId,
          type: 'overdue_alert',
          title: `Overdue rent alert · ${propLabel} ${unitLabel}`,
          message: `${tenantName} has an overdue balance of ${formatPHP(remaining)} for ${inv.billingMonth} (due ${inv.dueDate}).`,
          recipientLabel: `${tenantName} (${unitLabel})`,
          channel: 'SMS',
          createdAt: timestamp,
          read: false,
        };
      });

      const scopeProp = scope === 'all' ? null : propertyById.get(scope) ?? null;
      const log = createLog(
        'Notification',
        `Dispatched ${alerts.length} overdue rent ${alerts.length === 1 ? 'alert' : 'alerts'}`,
        `${scopeProp?.name ?? 'All Properties'} · Total overdue ${formatPHP(totalOverdue)}`,
        scope === 'all' ? 'all' : scope,
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        notifications: [...alerts, ...state.notifications],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'MARK_NOTIFICATION_READ': {
      const { notificationId } = action.payload;
      const target = state.notifications.find((n) => n.id === notificationId);
      if (!target || target.read) return state;

      return {
        ...state,
        lastUpdatedAt: nowIso(),
        notifications: state.notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
      };
    }

    case 'MARK_ALL_NOTIFICATIONS_READ': {
      if (state.notifications.every((n) => n.read)) return state;

      return {
        ...state,
        lastUpdatedAt: nowIso(),
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
      };
    }

    case 'ADD_STAFF': {
      const fullName = action.payload.fullName.trim();
      const email = action.payload.email.trim();
      if (!fullName || !email) return state;

      const validPropertyIds = action.payload.assignedPropertyIds.filter((id) =>
        state.properties.some((p) => p.id === id)
      );
      const timestamp = nowIso();
      const newStaff: StaffMember = {
        id: nextId('staff'),
        fullName,
        role: action.payload.role,
        email,
        phone: action.payload.phone.trim(),
        assignedPropertyIds: validPropertyIds,
        status: 'active',
        permissions: { ...action.payload.permissions },
        joinedAt: state.referenceDate,
      };

      const log = createLog(
        'Staff',
        'Added staff member',
        `${newStaff.fullName} (${newStaff.role})`,
        'all',
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        staff: [...state.staff, newStaff],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'UPDATE_STAFF': {
      const { staffId, role, status } = action.payload;
      const existing = state.staff.find((s) => s.id === staffId);
      if (!existing) return state;

      const fullName = action.payload.fullName.trim();
      const email = action.payload.email.trim();
      if (!fullName || !email) return state;

      const validPropertyIds = action.payload.assignedPropertyIds.filter((id) =>
        state.properties.some((p) => p.id === id)
      );
      const timestamp = nowIso();

      const log = createLog(
        'Staff',
        'Updated staff member',
        `${fullName} (${role} · ${status})`,
        'all',
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        staff: state.staff.map((s) =>
          s.id === staffId
            ? {
                ...s,
                fullName,
                role,
                email,
                phone: action.payload.phone.trim(),
                assignedPropertyIds: validPropertyIds,
                status,
                permissions: { ...action.payload.permissions },
              }
            : s
        ),
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'CHANGE_PLAN': {
      const { planId } = action.payload;
      if (!VALID_PLAN_IDS.has(planId)) return state;
      if (planId === state.subscription.planId) return state;

      const targetPlan = getPlanById(planId);
      const activeTenants = countActiveTenants(state);
      if (targetPlan.maxTenants < activeTenants) {
        return state;
      }

      const timestamp = nowIso();
      const renewedAt = nextRenewalDate(state.referenceDate);
      const log = createLog(
        'Subscription',
        `Switched plan to ${targetPlan.name}`,
        `${formatPHP(targetPlan.monthlyPrice)}/mo · Capacity up to ${targetPlan.maxTenants} active tenants`,
        'all',
        timestamp
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        subscription: {
          ...state.subscription,
          planId,
          status: 'active',
          renewsAt: renewedAt,
        },
        saasClients: state.saasClients.map((client) =>
          client.isPrimaryWorkspace
            ? { ...client, planId, status: 'active', renewsAt: renewedAt }
            : client
        ),
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'SUBMIT_TENANT_PAYMENT': {
      const { invoiceId, amount, method, referenceNo, note } = action.payload;
      const invoice = state.invoices.find((i) => i.id === invoiceId);
      if (!invoice) return state;

      const remaining = Math.max(0, invoice.amountDue - invoice.amountPaid);
      const cleanAmount = Math.round(amount);
      const cleanRef = referenceNo.trim();
      if (
        !Number.isFinite(cleanAmount) ||
        cleanAmount <= 0 ||
        cleanAmount > remaining ||
        !cleanRef
      ) {
        return state;
      }

      const timestamp = nowIso();
      const property = state.properties.find((p) => p.id === invoice.propertyId);
      const unit = state.units.find((u) => u.id === invoice.unitId);
      const tenant = state.tenants.find((t) => t.id === invoice.tenantId);

      const propLabel = property?.shortName ?? invoice.propertyId;
      const unitLabel = unit ? `Unit ${unit.code}` : invoice.unitId;
      const tenantName = tenant?.fullName ?? 'Tenant';

      const submission: PaymentSubmission = {
        id: nextId('sub'),
        invoiceId: invoice.id,
        propertyId: invoice.propertyId,
        unitId: invoice.unitId,
        tenantId: invoice.tenantId,
        amount: cleanAmount,
        method,
        referenceNo: cleanRef,
        submittedAt: timestamp,
        note: note?.trim() || undefined,
        status: 'pending_verification',
      };

      const notice: NotificationItem = {
        id: nextId('not'),
        propertyId: invoice.propertyId,
        type: 'rent_reminder',
        title: `Payment pending verification · ${propLabel} ${unitLabel}`,
        message: `${tenantName} submitted ${formatPHP(cleanAmount)} via ${method} (Ref ${cleanRef}) for ${invoice.billingMonth} rent.`,
        recipientLabel: 'Owner & Billing Staff',
        channel: 'In-App',
        createdAt: timestamp,
        read: false,
      };

      const log = createLog(
        'Payment',
        'Submitted online rent payment',
        `${formatPHP(cleanAmount)} from ${tenantName} (${propLabel} ${unitLabel}) via ${method} · Ref ${cleanRef}`,
        invoice.propertyId,
        timestamp,
        tenantName
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        paymentSubmissions: [submission, ...state.paymentSubmissions],
        notifications: [notice, ...state.notifications],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'VERIFY_PAYMENT_SUBMISSION': {
      const { submissionId, reviewedBy, reviewNote } = action.payload;
      const submission = state.paymentSubmissions.find(
        (s) => s.id === submissionId
      );
      if (!submission || submission.status !== 'pending_verification') {
        return state;
      }

      const invoice = state.invoices.find((i) => i.id === submission.invoiceId);
      if (!invoice) return state;

      const remaining = Math.max(0, invoice.amountDue - invoice.amountPaid);
      const appliedAmount = Math.min(submission.amount, remaining);
      if (appliedAmount <= 0) return state;

      const timestamp = nowIso();
      const reviewer = reviewedBy.trim() || 'Owner';
      const cleanReviewNote = reviewNote?.trim() || undefined;
      const property = state.properties.find((p) => p.id === invoice.propertyId);
      const unit = state.units.find((u) => u.id === invoice.unitId);
      const tenant = state.tenants.find((t) => t.id === invoice.tenantId);

      const propLabel = property?.shortName ?? invoice.propertyId;
      const unitLabel = unit ? `Unit ${unit.code}` : invoice.unitId;
      const tenantName = tenant?.fullName ?? 'Tenant';

      const newTx: Transaction = {
        id: nextId('tx-ver'),
        invoiceId: invoice.id,
        propertyId: invoice.propertyId,
        unitId: invoice.unitId,
        tenantId: invoice.tenantId,
        paidAt: timestamp,
        amount: appliedAmount,
        method: submission.method,
        referenceNo: submission.referenceNo,
        note: cleanReviewNote ?? submission.note ?? `Verified by ${reviewer}`,
      };

      const confirmation: NotificationItem = {
        id: nextId('not'),
        propertyId: invoice.propertyId,
        type: 'payment_confirmation',
        title: `Payment verified · ${propLabel} ${unitLabel}`,
        message: `Verified ${formatPHP(appliedAmount)} from ${tenantName} via ${submission.method} (${submission.referenceNo}) for ${invoice.billingMonth} rent.`,
        recipientLabel: `${tenantName} (${unitLabel})`,
        channel: 'In-App',
        createdAt: timestamp,
        read: false,
      };

      const log = createLog(
        'Payment',
        'Verified tenant payment',
        `${formatPHP(appliedAmount)} from ${tenantName} (${propLabel} ${unitLabel}) via ${submission.method} · Ref ${submission.referenceNo}`,
        invoice.propertyId,
        timestamp,
        reviewer
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        paymentSubmissions: state.paymentSubmissions.map((s) =>
          s.id === submissionId
            ? {
                ...s,
                status: 'verified',
                reviewedBy: reviewer,
                reviewedAt: timestamp,
                reviewNote: cleanReviewNote,
              }
            : s
        ),
        invoices: state.invoices.map((inv) =>
          inv.id === invoice.id
            ? { ...inv, amountPaid: inv.amountPaid + appliedAmount }
            : inv
        ),
        transactions: [newTx, ...state.transactions],
        notifications: [confirmation, ...state.notifications],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'REJECT_PAYMENT_SUBMISSION': {
      const { submissionId, reviewedBy, reviewNote } = action.payload;
      const submission = state.paymentSubmissions.find(
        (s) => s.id === submissionId
      );
      const cleanReviewNote = reviewNote.trim();
      if (
        !submission ||
        submission.status !== 'pending_verification' ||
        !cleanReviewNote
      ) {
        return state;
      }

      const timestamp = nowIso();
      const reviewer = reviewedBy.trim() || 'Owner';
      const property = state.properties.find(
        (p) => p.id === submission.propertyId
      );
      const unit = state.units.find((u) => u.id === submission.unitId);
      const tenant = state.tenants.find((t) => t.id === submission.tenantId);

      const propLabel = property?.shortName ?? submission.propertyId;
      const unitLabel = unit ? `Unit ${unit.code}` : submission.unitId;
      const tenantName = tenant?.fullName ?? 'Tenant';

      const notice: NotificationItem = {
        id: nextId('not'),
        propertyId: submission.propertyId,
        type: 'rent_reminder',
        title: `Payment submission not verified · ${propLabel} ${unitLabel}`,
        message: `Your ${submission.method} payment (${formatPHP(submission.amount)}, Ref ${submission.referenceNo}) could not be verified: ${cleanReviewNote}`,
        recipientLabel: `${tenantName} (${unitLabel})`,
        channel: 'In-App',
        createdAt: timestamp,
        read: false,
      };

      const log = createLog(
        'Payment',
        'Rejected tenant payment submission',
        `${tenantName} (${propLabel} ${unitLabel}) · ${formatPHP(submission.amount)} (${submission.referenceNo}) — ${cleanReviewNote}`,
        submission.propertyId,
        timestamp,
        reviewer
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        paymentSubmissions: state.paymentSubmissions.map((s) =>
          s.id === submissionId
            ? {
                ...s,
                status: 'rejected',
                reviewedBy: reviewer,
                reviewedAt: timestamp,
                reviewNote: cleanReviewNote,
              }
            : s
        ),
        notifications: [notice, ...state.notifications],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'ADMIN_ADD_CLIENT': {
      const organizationName = action.payload.organizationName.trim();
      const ownerName = action.payload.ownerName.trim();
      const ownerEmail = action.payload.ownerEmail.trim();
      const city = action.payload.city.trim() || 'Metro Manila';
      const { planId } = action.payload;

      if (!organizationName || !ownerName || !ownerEmail || !VALID_PLAN_IDS.has(planId)) {
        return state;
      }

      const propertyCount = Math.max(1, Math.round(action.payload.propertyCount));
      const unitCount = Math.max(1, Math.round(action.payload.unitCount));
      const activeTenants = Math.max(0, Math.round(action.payload.activeTenants));
      if (
        !Number.isFinite(propertyCount) ||
        !Number.isFinite(unitCount) ||
        !Number.isFinite(activeTenants)
      ) {
        return state;
      }

      const status: ClientAccountStatus =
        action.payload.status && VALID_CLIENT_STATUSES.has(action.payload.status)
          ? action.payload.status
          : planId === 'free'
            ? 'trial'
            : 'active';

      const timestamp = nowIso();
      const plan = getPlanById(planId);
      const newClient: SaaSClient = {
        id: nextId('client'),
        organizationName,
        ownerName,
        ownerEmail,
        city,
        planId,
        status,
        propertyCount,
        unitCount,
        activeTenants,
        joinedAt: state.referenceDate,
        renewsAt: nextRenewalDate(state.referenceDate),
      };

      const log = createLog(
        'Subscription',
        'Onboarded SaaS client',
        `${organizationName} (${plan.name} · ${city} · ${activeTenants} tenants)`,
        'all',
        timestamp,
        'Super Admin'
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        saasClients: [...state.saasClients, newClient],
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'ADMIN_UPDATE_CLIENT_PLAN': {
      const { clientId, planId } = action.payload;
      if (!VALID_PLAN_IDS.has(planId)) return state;

      const client = state.saasClients.find((c) => c.id === clientId);
      if (!client) return state;

      const currentPlanId = client.isPrimaryWorkspace
        ? state.subscription.planId
        : client.planId;
      if (currentPlanId === planId) return state;

      const plan = getPlanById(planId);
      const timestamp = nowIso();
      const renewedAt = nextRenewalDate(state.referenceDate);

      const log = createLog(
        'Subscription',
        `Updated client plan to ${plan.name}`,
        `${client.organizationName} · ${formatPHP(plan.monthlyPrice)}/mo`,
        'all',
        timestamp,
        'Super Admin'
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        saasClients: state.saasClients.map((c) =>
          c.id === clientId ? { ...c, planId, renewsAt: renewedAt } : c
        ),
        subscription: client.isPrimaryWorkspace
          ? {
              ...state.subscription,
              planId,
              renewsAt: renewedAt,
            }
          : state.subscription,
        activityLogs: [log, ...state.activityLogs],
      };
    }

    case 'ADMIN_UPDATE_CLIENT_STATUS': {
      const { clientId, status } = action.payload;
      if (!VALID_CLIENT_STATUSES.has(status)) return state;

      const client = state.saasClients.find((c) => c.id === clientId);
      if (!client || client.status === status) return state;

      const timestamp = nowIso();
      const log = createLog(
        'Subscription',
        `Updated client status to ${status.replace('_', ' ')}`,
        `${client.organizationName} (${client.ownerName})`,
        'all',
        timestamp,
        'Super Admin'
      );

      return {
        ...state,
        lastUpdatedAt: timestamp,
        saasClients: state.saasClients.map((c) =>
          c.id === clientId ? { ...c, status } : c
        ),
        subscription:
          client.isPrimaryWorkspace &&
          (status === 'active' || status === 'past_due')
            ? { ...state.subscription, status }
            : state.subscription,
        activityLogs: [log, ...state.activityLogs],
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
      !Array.isArray(parsed.expenses) ||
      !Array.isArray(parsed.notifications) ||
      !Array.isArray(parsed.staff) ||
      !Array.isArray(parsed.activityLogs) ||
      !Array.isArray(parsed.paymentSubmissions) ||
      !Array.isArray(parsed.saasClients) ||
      parsed.properties.length === 0 ||
      parsed.units.length === 0 ||
      parsed.saasClients.length === 0
    ) {
      return createSeedState();
    }

    const sub = parsed.subscription;
    if (
      !sub ||
      typeof sub !== 'object' ||
      !VALID_PLAN_IDS.has(sub.planId) ||
      (sub.status !== 'active' && sub.status !== 'past_due') ||
      typeof sub.startedAt !== 'string' ||
      typeof sub.renewsAt !== 'string' ||
      sub.billingCycle !== 'monthly'
    ) {
      return createSeedState();
    }

    const tenantsValid = parsed.tenants.every(
      (t) =>
        t &&
        typeof t === 'object' &&
        (t.status === 'active' || t.status === 'past') &&
        typeof t.depositAmount === 'number'
    );
    if (!tenantsValid) {
      return createSeedState();
    }

    return {
      ...parsed,
      depositEntries: Array.isArray(parsed.depositEntries) ? parsed.depositEntries : [],
      leaseDocuments: Array.isArray(parsed.leaseDocuments) ? parsed.leaseDocuments : [],
      generalLeaseDocument: parsed.generalLeaseDocument?.tenantId === null ? parsed.generalLeaseDocument : null,
    } as DwellioState;
  } catch {
    return createSeedState();
  }
}
