export type PropertyId = string;
export type PropertyScope = 'all' | PropertyId;
export type RevenuePeriod = 'monthly' | 'annual';
export type ThemeMode = 'light' | 'dark' | 'system';

export type UnitStatus = 'occupied' | 'vacant' | 'maintenance';
export type UnitType = 'Studio' | '1BR' | '2BR';
export type InvoiceStatus = 'paid' | 'pending' | 'overdue' | 'upcoming';
export type PaymentMethod =
  | 'GCash'
  | 'Maya'
  | 'BDO Transfer'
  | 'BPI Transfer'
  | 'Cash';

export type ConcernCategory =
  | 'Plumbing'
  | 'Electrical'
  | 'Aircon'
  | 'Security'
  | 'Noise'
  | 'Lease';

export type ConcernPriority = 'urgent' | 'normal' | 'low';
export type ConcernStatus = 'open' | 'in_progress' | 'resolved';

export interface Property {
  id: PropertyId;
  name: string;
  shortName: string;
  address: string;
  city: string;
  floors: number;
}

export interface Unit {
  id: string;
  propertyId: PropertyId;
  code: string;
  floor: number;
  type: UnitType;
  monthlyRent: number;
  status: UnitStatus;
}

export interface Tenant {
  id: string;
  propertyId: PropertyId;
  unitId: string;
  fullName: string;
  phone: string;
  email: string;
  leaseStart: string; // YYYY-MM-DD
  leaseEnd: string;   // YYYY-MM-DD
  rentDueDay: number; // 1..30
}

export interface RentInvoice {
  id: string;
  propertyId: PropertyId;
  unitId: string;
  tenantId: string;
  billingMonth: string; // YYYY-MM
  dueDate: string;      // YYYY-MM-DD
  amountDue: number;
  amountPaid: number;
}

export interface Transaction {
  id: string;
  invoiceId: string;
  propertyId: PropertyId;
  unitId: string;
  tenantId: string;
  paidAt: string; // ISO string
  amount: number;
  method: PaymentMethod;
  referenceNo: string;
  note?: string;
}

export interface TenantConcern {
  id: string;
  propertyId: PropertyId;
  unitId: string;
  tenantId: string;
  title: string;
  description: string;
  category: ConcernCategory;
  priority: ConcernPriority;
  status: ConcernStatus;
  createdAt: string;
  updatedAt: string;
  ownerNote: string;
}

export interface DwellioState {
  referenceDate: string; // YYYY-MM-DD
  lastUpdatedAt: string; // ISO string
  properties: Property[];
  units: Unit[];
  tenants: Tenant[];
  invoices: RentInvoice[];
  transactions: Transaction[];
  concerns: TenantConcern[];
}

export interface RecordPaymentPayload {
  invoiceId: string;
  amount: number;
  method: PaymentMethod;
  paidAt?: string;
  referenceNo?: string;
  note?: string;
}

export interface UpdateConcernPayload {
  concernId: string;
  status: ConcernStatus;
  priority?: ConcernPriority;
  ownerNote?: string;
}

export interface AddConcernPayload {
  unitId: string;
  title: string;
  description: string;
  category: ConcernCategory;
  priority: ConcernPriority;
}

export interface UpdateUnitStatusPayload {
  unitId: string;
  status: UnitStatus;
}

export type DwellioAction =
  | { type: 'RECORD_PAYMENT'; payload: RecordPaymentPayload }
  | { type: 'UPDATE_CONCERN_STATUS'; payload: UpdateConcernPayload }
  | { type: 'ADD_CONCERN'; payload: AddConcernPayload }
  | { type: 'UPDATE_UNIT_STATUS'; payload: UpdateUnitStatusPayload }
  | { type: 'TOUCH_SYNC'; payload?: { at?: string } }
  | { type: 'RESET_DEMO_DATA' }
  | { type: 'HYDRATE_STATE'; payload: DwellioState };
