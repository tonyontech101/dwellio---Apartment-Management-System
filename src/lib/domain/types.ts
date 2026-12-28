export type PropertyId = string;
export type PropertyScope = 'all' | PropertyId;
export type RevenuePeriod = 'monthly' | 'annual';
export type ThemeMode = 'light' | 'dark' | 'system';

export type UnitStatus = 'occupied' | 'vacant' | 'maintenance';
export type UnitType = 'Studio' | '1BR' | '2BR';
export type InvoiceStatus = 'paid' | 'pending' | 'overdue' | 'upcoming';
export type InvoiceLineItemType =
  | 'rent'
  | 'electricity'
  | 'water'
  | 'dues'
  | 'late_fee'
  | 'adjustment'
  | 'other';

export interface InvoiceLineItem {
  id: string;
  type: InvoiceLineItemType;
  label: string;
  amount: number; // Positive for charges; negative allowed for adjustment credits
  detail?: string;
}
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

export type TenantStatus = 'active' | 'past';

export type ExpenseCategory =
  | 'Utilities'
  | 'Maintenance'
  | 'Staff Payroll'
  | 'Property Tax'
  | 'Insurance'
  | 'Supplies'
  | 'Other';

export type NotificationType =
  | 'rent_reminder'
  | 'overdue_alert'
  | 'payment_confirmation'
  | 'announcement';

export type NotificationChannel = 'In-App' | 'SMS' | 'Email';

export type StaffRole =
  | 'Property Manager'
  | 'Billing Clerk'
  | 'Caretaker'
  | 'Maintenance Tech';

export type SubscriptionPlanId = 'free' | 'starter' | 'professional' | 'business';

export type PaymentSubmissionStatus =
  | 'pending_verification'
  | 'verified'
  | 'rejected';

export type ClientAccountStatus = 'active' | 'trial' | 'past_due' | 'suspended';

export type ActivityCategory =
  | 'Payment'
  | 'Billing'
  | 'Property'
  | 'Tenant'
  | 'Expense'
  | 'Concern'
  | 'Notification'
  | 'Staff'
  | 'Subscription';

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
  depositAmount: number;
  agreementNotes?: string;
  status: TenantStatus;
  movedOutAt?: string;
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
  invoiceNumber?: string;
  lineItems?: InvoiceLineItem[];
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
  isAnonymous?: boolean;
}

export interface PaymentSubmission {
  id: string;
  invoiceId: string;
  propertyId: PropertyId;
  unitId: string;
  tenantId: string;
  amount: number;
  method: PaymentMethod;
  referenceNo: string;
  submittedAt: string; // ISO string
  note?: string;
  status: PaymentSubmissionStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface SaaSClient {
  id: string;
  organizationName: string;
  ownerName: string;
  ownerEmail: string;
  city: string;
  planId: SubscriptionPlanId;
  status: ClientAccountStatus;
  propertyCount: number;
  unitCount: number;
  activeTenants: number;
  joinedAt: string; // YYYY-MM-DD
  renewsAt: string; // YYYY-MM-DD
  isPrimaryWorkspace?: boolean;
}

export interface Expense {
  id: string;
  propertyId: PropertyId | 'portfolio';
  category: ExpenseCategory;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD
  vendor: string;
  note?: string;
  paymentStatus?: 'paid' | 'unpaid';
  receiptReference?: string;
  dueDate?: string;
  paidOn?: string;
}

export interface NotificationItem {
  id: string;
  propertyId: PropertyId | 'all';
  type: NotificationType;
  title: string;
  message: string;
  recipientLabel: string;
  channel: NotificationChannel;
  createdAt: string;
  read: boolean;
}

export interface StaffPermissions {
  manageProperties: boolean;
  manageTenants: boolean;
  recordPayments: boolean;
  manageExpenses: boolean;
  resolveConcerns: boolean;
  sendNotifications: boolean;
}

export interface StaffMember {
  id: string;
  fullName: string;
  role: StaffRole;
  email: string;
  phone: string;
  assignedPropertyIds: PropertyId[];
  status: 'active' | 'inactive';
  permissions: StaffPermissions;
  joinedAt: string; // YYYY-MM-DD
}

export interface SubscriptionPlan {
  id: SubscriptionPlanId;
  name: string;
  monthlyPrice: number;
  maxTenants: number;
  tagline: string;
  features: string[];
}

export interface SubscriptionState {
  planId: SubscriptionPlanId;
  status: 'active' | 'past_due';
  startedAt: string;
  renewsAt: string;
  billingCycle: 'monthly';
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  category: ActivityCategory;
  action: string;
  detail: string;
  propertyId?: PropertyId | 'all';
}

export interface DepositEntry {
  id: string;
  tenantId: string;
  kind: 'receipt' | 'refund' | 'deduction';
  amount: number;
  date: string;
  reference: string;
  note: string;
}

export interface LeaseContract {
  agreementDate?: string;
  lessorName: string;
  lessorAddress: string;
  lesseeName: string;
  lesseeAddress: string;
  premises: string;
  start: string;
  end: string;
  monthlyRent: number | null;
  dueDay: number | null;
  deposit: number | null;
  advance: number | null;
  utilities: string;
  paymentInstructions?: string;
  additionalTerms: string;
}

export type LeaseDocument<TenantId extends string | null = string> = {
  tenantId: TenantId;
  updatedAt: string;
  published: boolean;
  recipientIds?: string[];
} & (
  | { kind: 'pdf'; fileName: string; dataUrl: string }
  | { kind: 'contract'; terms: LeaseContract }
);

export interface DwellioState {
  referenceDate: string; // YYYY-MM-DD
  lastUpdatedAt: string; // ISO string
  properties: Property[];
  units: Unit[];
  tenants: Tenant[];
  invoices: RentInvoice[];
  transactions: Transaction[];
  concerns: TenantConcern[];
  expenses: Expense[];
  depositEntries: DepositEntry[];
  leaseDocuments: LeaseDocument[];
  generalLeaseDocument: LeaseDocument<null> | null;
  notifications: NotificationItem[];
  staff: StaffMember[];
  subscription: SubscriptionState;
  activityLogs: ActivityLogEntry[];
  paymentSubmissions: PaymentSubmission[];
  saasClients: SaaSClient[];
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
  isAnonymous?: boolean;
}

export interface UpdateUnitStatusPayload {
  unitId: string;
  status: UnitStatus;
}

export interface AddPropertyPayload {
  name: string;
  shortName: string;
  address: string;
  city: string;
  floors: number;
}

export interface UpdatePropertyPayload {
  propertyId: PropertyId;
  name: string;
  shortName: string;
  address: string;
  city: string;
  floors: number;
}

export interface AddUnitPayload {
  propertyId: PropertyId;
  code: string;
  floor: number;
  type: UnitType;
  monthlyRent: number;
  status?: UnitStatus;
}

export interface UpdateUnitPayload {
  unitId: string;
  code: string;
  floor: number;
  type: UnitType;
  monthlyRent: number;
  status: UnitStatus;
}

export interface AddTenantPayload {
  unitId: string;
  fullName: string;
  phone: string;
  email: string;
  leaseStart: string;
  leaseEnd: string;
  rentDueDay: number;
  depositAmount: number;
  agreementNotes?: string;
}

export interface EndLeasePayload {
  tenantId: string;
}

export interface GenerateBillsPayload {
  billingMonth: string; // YYYY-MM
  scope: PropertyScope;
}

export interface AddInvoiceLineItemPayload {
  invoiceId: string;
  type: InvoiceLineItemType;
  label: string;
  amount: number;
  detail?: string;
}

export interface RemoveInvoiceLineItemPayload {
  invoiceId: string;
  lineItemId: string;
}

export interface CreateCustomInvoicePayload {
  tenantId: string;
  billingMonth: string; // YYYY-MM
  dueDate: string;      // YYYY-MM-DD
  lineItems: Array<{
    type: InvoiceLineItemType;
    label: string;
    amount: number;
    detail?: string;
  }>;
}

export interface SendInvoiceReminderPayload {
  invoiceId: string;
  channel?: NotificationChannel;
}

export interface AddExpensePayload {
  propertyId: PropertyId | 'portfolio';
  category: ExpenseCategory;
  title: string;
  amount: number;
  date: string;
  vendor: string;
  note?: string;
  paymentStatus?: 'paid' | 'unpaid';
  receiptReference?: string;
  dueDate?: string;
}

export interface DeleteExpensePayload {
  expenseId: string;
}

export interface SendNotificationPayload {
  propertyId: PropertyId | 'all';
  type: NotificationType;
  title: string;
  message: string;
  recipientLabel: string;
  channel: NotificationChannel;
}

export interface SendOverdueAlertsPayload {
  scope: PropertyScope;
}

export interface AddStaffPayload {
  fullName: string;
  role: StaffRole;
  email: string;
  phone: string;
  assignedPropertyIds: PropertyId[];
  permissions: StaffPermissions;
}

export interface UpdateStaffPayload {
  staffId: string;
  fullName: string;
  role: StaffRole;
  email: string;
  phone: string;
  assignedPropertyIds: PropertyId[];
  status: 'active' | 'inactive';
  permissions: StaffPermissions;
}

export interface ChangePlanPayload {
  planId: SubscriptionPlanId;
}

export interface SubmitTenantPaymentPayload {
  invoiceId: string;
  amount: number;
  method: PaymentMethod;
  referenceNo: string;
  note?: string;
}

export interface VerifyPaymentSubmissionPayload {
  submissionId: string;
  reviewedBy: string;
  reviewNote?: string;
}

export interface RejectPaymentSubmissionPayload {
  submissionId: string;
  reviewedBy: string;
  reviewNote: string;
}

export interface AdminAddClientPayload {
  organizationName: string;
  ownerName: string;
  ownerEmail: string;
  city: string;
  planId: SubscriptionPlanId;
  propertyCount: number;
  unitCount: number;
  activeTenants: number;
  status?: ClientAccountStatus;
}

export interface AdminUpdateClientPlanPayload {
  clientId: string;
  planId: SubscriptionPlanId;
}

export interface AdminUpdateClientStatusPayload {
  clientId: string;
  status: ClientAccountStatus;
}

export type DwellioAction =
  | { type: 'RECORD_PAYMENT'; payload: RecordPaymentPayload }
  | { type: 'UPDATE_CONCERN_STATUS'; payload: UpdateConcernPayload }
  | { type: 'ADD_CONCERN'; payload: AddConcernPayload }
  | { type: 'UPDATE_UNIT_STATUS'; payload: UpdateUnitStatusPayload }
  | { type: 'ADD_PROPERTY'; payload: AddPropertyPayload }
  | { type: 'UPDATE_PROPERTY'; payload: UpdatePropertyPayload }
  | { type: 'ADD_UNIT'; payload: AddUnitPayload }
  | { type: 'UPDATE_UNIT'; payload: UpdateUnitPayload }
  | { type: 'ADD_TENANT'; payload: AddTenantPayload }
  | { type: 'END_LEASE'; payload: EndLeasePayload }
  | { type: 'GENERATE_BILLS'; payload: GenerateBillsPayload }
  | { type: 'ADD_INVOICE_LINE_ITEM'; payload: AddInvoiceLineItemPayload }
  | { type: 'REMOVE_INVOICE_LINE_ITEM'; payload: RemoveInvoiceLineItemPayload }
  | { type: 'CREATE_CUSTOM_INVOICE'; payload: CreateCustomInvoicePayload }
  | { type: 'SEND_INVOICE_REMINDER'; payload: SendInvoiceReminderPayload }
  | { type: 'RECORD_DEPOSIT'; payload: Omit<DepositEntry, 'id'> }
  | { type: 'SAVE_LEASE_DOCUMENT'; payload: LeaseDocument<string | null> }
  | { type: 'ADD_EXPENSE'; payload: AddExpensePayload }
  | { type: 'MARK_EXPENSE_PAID'; payload: { expenseId: string } }
  | { type: 'DELETE_EXPENSE'; payload: DeleteExpensePayload }
  | { type: 'SEND_NOTIFICATION'; payload: SendNotificationPayload }
  | { type: 'SEND_OVERDUE_ALERTS'; payload: SendOverdueAlertsPayload }
  | { type: 'MARK_NOTIFICATION_READ'; payload: { notificationId: string } }
  | { type: 'MARK_ALL_NOTIFICATIONS_READ' }
  | { type: 'ADD_STAFF'; payload: AddStaffPayload }
  | { type: 'UPDATE_STAFF'; payload: UpdateStaffPayload }
  | { type: 'CHANGE_PLAN'; payload: ChangePlanPayload }
  | { type: 'SUBMIT_TENANT_PAYMENT'; payload: SubmitTenantPaymentPayload }
  | { type: 'VERIFY_PAYMENT_SUBMISSION'; payload: VerifyPaymentSubmissionPayload }
  | { type: 'REJECT_PAYMENT_SUBMISSION'; payload: RejectPaymentSubmissionPayload }
  | { type: 'ADMIN_ADD_CLIENT'; payload: AdminAddClientPayload }
  | { type: 'ADMIN_UPDATE_CLIENT_PLAN'; payload: AdminUpdateClientPlanPayload }
  | { type: 'ADMIN_UPDATE_CLIENT_STATUS'; payload: AdminUpdateClientStatusPayload }
  | { type: 'TOUCH_SYNC'; payload?: { at?: string } }
  | { type: 'RESET_DEMO_DATA' }
  | { type: 'HYDRATE_STATE'; payload: DwellioState };
