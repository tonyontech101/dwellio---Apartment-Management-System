import { ROLE_DEFAULT_PERMISSIONS } from './plans';
import type {
  ActivityLogEntry,
  DwellioState,
  Expense,
  NotificationItem,
  PaymentMethod,
  PaymentSubmission,
  Property,
  RentInvoice,
  SaaSClient,
  StaffMember,
  SubscriptionState,
  Tenant,
  TenantConcern,
  Transaction,
  Unit,
} from './types';

export const REFERENCE_DATE = '2026-12-27';
export const CURRENT_BILLING_MONTH = '2026-12';
export const CURRENT_YEAR = '2026';

const PAYMENT_METHODS: PaymentMethod[] = [
  'GCash',
  'BDO Transfer',
  'BPI Transfer',
  'Maya',
  'Cash',
];

const PROPERTIES: Property[] = [
  {
    id: 'prop-acacia',
    name: 'Acacia Residences',
    shortName: 'Acacia',
    address: '142 Leviste St., Salcedo Village',
    city: 'Makati',
    floors: 3,
  },
  {
    id: 'prop-solana',
    name: 'Solana Heights',
    shortName: 'Solana',
    address: '88 Shaw Blvd., Ortigas Center',
    city: 'Mandaluyong',
    floors: 3,
  },
  {
    id: 'prop-mabini',
    name: 'Mabini Lofts',
    shortName: 'Mabini',
    address: '214 Scout Rallos St., Tomas Morato',
    city: 'Quezon City',
    floors: 2,
  },
];

const UNITS: Unit[] = [
  // Acacia Residences — 14 units (13 occupied, 1 vacant)
  { id: 'unit-ac-101', propertyId: 'prop-acacia', code: '101', floor: 1, type: 'Studio', monthlyRent: 16500, status: 'occupied' },
  { id: 'unit-ac-102', propertyId: 'prop-acacia', code: '102', floor: 1, type: 'Studio', monthlyRent: 17000, status: 'occupied' },
  { id: 'unit-ac-103', propertyId: 'prop-acacia', code: '103', floor: 1, type: '1BR', monthlyRent: 21500, status: 'occupied' },
  { id: 'unit-ac-104', propertyId: 'prop-acacia', code: '104', floor: 1, type: '1BR', monthlyRent: 22000, status: 'occupied' },
  { id: 'unit-ac-105', propertyId: 'prop-acacia', code: '105', floor: 1, type: '2BR', monthlyRent: 27500, status: 'occupied' },
  { id: 'unit-ac-201', propertyId: 'prop-acacia', code: '201', floor: 2, type: 'Studio', monthlyRent: 17500, status: 'occupied' },
  { id: 'unit-ac-202', propertyId: 'prop-acacia', code: '202', floor: 2, type: '1BR', monthlyRent: 22500, status: 'occupied' },
  { id: 'unit-ac-203', propertyId: 'prop-acacia', code: '203', floor: 2, type: '1BR', monthlyRent: 23000, status: 'occupied' },
  { id: 'unit-ac-204', propertyId: 'prop-acacia', code: '204', floor: 2, type: '2BR', monthlyRent: 28000, status: 'occupied' },
  { id: 'unit-ac-205', propertyId: 'prop-acacia', code: '205', floor: 2, type: '1BR', monthlyRent: 22000, status: 'occupied' },
  { id: 'unit-ac-301', propertyId: 'prop-acacia', code: '301', floor: 3, type: 'Studio', monthlyRent: 18000, status: 'occupied' },
  { id: 'unit-ac-302', propertyId: 'prop-acacia', code: '302', floor: 3, type: '1BR', monthlyRent: 23500, status: 'occupied' },
  { id: 'unit-ac-303', propertyId: 'prop-acacia', code: '303', floor: 3, type: '2BR', monthlyRent: 28000, status: 'occupied' },
  { id: 'unit-ac-304', propertyId: 'prop-acacia', code: '304', floor: 3, type: '1BR', monthlyRent: 22500, status: 'vacant' },

  // Solana Heights — 12 units (10 occupied, 1 vacant, 1 maintenance)
  { id: 'unit-so-101', propertyId: 'prop-solana', code: '101', floor: 1, type: 'Studio', monthlyRent: 14000, status: 'occupied' },
  { id: 'unit-so-102', propertyId: 'prop-solana', code: '102', floor: 1, type: 'Studio', monthlyRent: 14500, status: 'occupied' },
  { id: 'unit-so-103', propertyId: 'prop-solana', code: '103', floor: 1, type: '1BR', monthlyRent: 18500, status: 'occupied' },
  { id: 'unit-so-104', propertyId: 'prop-solana', code: '104', floor: 1, type: '1BR', monthlyRent: 19000, status: 'occupied' },
  { id: 'unit-so-201', propertyId: 'prop-solana', code: '201', floor: 2, type: 'Studio', monthlyRent: 15000, status: 'occupied' },
  { id: 'unit-so-202', propertyId: 'prop-solana', code: '202', floor: 2, type: '1BR', monthlyRent: 19500, status: 'occupied' },
  { id: 'unit-so-203', propertyId: 'prop-solana', code: '203', floor: 2, type: '1BR', monthlyRent: 19000, status: 'vacant' },
  { id: 'unit-so-204', propertyId: 'prop-solana', code: '204', floor: 2, type: '2BR', monthlyRent: 24000, status: 'occupied' },
  { id: 'unit-so-301', propertyId: 'prop-solana', code: '301', floor: 3, type: 'Studio', monthlyRent: 15500, status: 'occupied' },
  { id: 'unit-so-302', propertyId: 'prop-solana', code: '302', floor: 3, type: '1BR', monthlyRent: 19500, status: 'maintenance' },
  { id: 'unit-so-303', propertyId: 'prop-solana', code: '303', floor: 3, type: '2BR', monthlyRent: 23500, status: 'occupied' },
  { id: 'unit-so-304', propertyId: 'prop-solana', code: '304', floor: 3, type: '1BR', monthlyRent: 20000, status: 'occupied' },

  // Mabini Lofts — 10 units (9 occupied, 1 vacant)
  { id: 'unit-ma-101', propertyId: 'prop-mabini', code: '101', floor: 1, type: 'Studio', monthlyRent: 12000, status: 'occupied' },
  { id: 'unit-ma-102', propertyId: 'prop-mabini', code: '102', floor: 1, type: 'Studio', monthlyRent: 12500, status: 'occupied' },
  { id: 'unit-ma-103', propertyId: 'prop-mabini', code: '103', floor: 1, type: '1BR', monthlyRent: 15500, status: 'occupied' },
  { id: 'unit-ma-104', propertyId: 'prop-mabini', code: '104', floor: 1, type: '1BR', monthlyRent: 16000, status: 'occupied' },
  { id: 'unit-ma-105', propertyId: 'prop-mabini', code: '105', floor: 1, type: '2BR', monthlyRent: 19500, status: 'occupied' },
  { id: 'unit-ma-201', propertyId: 'prop-mabini', code: '201', floor: 2, type: 'Studio', monthlyRent: 12500, status: 'occupied' },
  { id: 'unit-ma-202', propertyId: 'prop-mabini', code: '202', floor: 2, type: '1BR', monthlyRent: 16000, status: 'occupied' },
  { id: 'unit-ma-203', propertyId: 'prop-mabini', code: '203', floor: 2, type: '1BR', monthlyRent: 16500, status: 'occupied' },
  { id: 'unit-ma-204', propertyId: 'prop-mabini', code: '204', floor: 2, type: '2BR', monthlyRent: 19000, status: 'occupied' },
  { id: 'unit-ma-205', propertyId: 'prop-mabini', code: '205', floor: 2, type: 'Studio', monthlyRent: 12500, status: 'vacant' },
];

interface TenantSeedSpec {
  unitId: string;
  fullName: string;
  phone: string;
  email: string;
  leaseStart: string;
  leaseEnd: string;
  rentDueDay: number;
  startMonthIndex: number; // 1..12 in 2026 when active billing began
}

const TENANT_SPECS: TenantSeedSpec[] = [
  // Acacia (13)
  { unitId: 'unit-ac-101', fullName: 'Camille Santos', phone: '+63 917 412 8801', email: 'camille.santos@mail.ph', leaseStart: '2025-07-01', leaseEnd: '2027-06-30', rentDueDay: 1, startMonthIndex: 1 },
  { unitId: 'unit-ac-102', fullName: 'Miguel Reyes', phone: '+63 917 503 1142', email: 'miguel.reyes@mail.ph', leaseStart: '2025-09-01', leaseEnd: '2027-08-31', rentDueDay: 5, startMonthIndex: 1 },
  { unitId: 'unit-ac-103', fullName: 'Paolo Bautista', phone: '+63 918 620 4419', email: 'paolo.bautista@mail.ph', leaseStart: '2025-11-28', leaseEnd: '2027-11-27', rentDueDay: 28, startMonthIndex: 1 },
  { unitId: 'unit-ac-104', fullName: 'Andrea Mercado', phone: '+63 917 781 3025', email: 'andrea.mercado@mail.ph', leaseStart: '2025-05-10', leaseEnd: '2027-05-09', rentDueDay: 10, startMonthIndex: 1 },
  { unitId: 'unit-ac-105', fullName: 'Gabriel Lim', phone: '+63 917 892 7734', email: 'gabriel.lim@mail.ph', leaseStart: '2025-08-02', leaseEnd: '2027-08-01', rentDueDay: 2, startMonthIndex: 1 },
  { unitId: 'unit-ac-201', fullName: 'Sofia Aquino', phone: '+63 995 314 6620', email: 'sofia.aquino@mail.ph', leaseStart: '2025-10-08', leaseEnd: '2027-10-07', rentDueDay: 8, startMonthIndex: 1 },
  { unitId: 'unit-ac-202', fullName: 'Nathaniel Cruz', phone: '+63 917 245 9910', email: 'nathaniel.cruz@mail.ph', leaseStart: '2025-06-12', leaseEnd: '2027-06-11', rentDueDay: 12, startMonthIndex: 1 },
  { unitId: 'unit-ac-203', fullName: 'Isabella Navarro', phone: '+63 918 410 5523', email: 'isabella.navarro@mail.ph', leaseStart: '2025-04-15', leaseEnd: '2027-04-14', rentDueDay: 15, startMonthIndex: 1 },
  { unitId: 'unit-ac-204', fullName: 'Marco Villanueva', phone: '+63 917 618 2204', email: 'marco.villanueva@mail.ph', leaseStart: '2025-09-15', leaseEnd: '2027-09-14', rentDueDay: 15, startMonthIndex: 1 },
  { unitId: 'unit-ac-205', fullName: 'Denise Tan', phone: '+63 917 309 8145', email: 'denise.tan@mail.ph', leaseStart: '2026-03-01', leaseEnd: '2027-02-28', rentDueDay: 14, startMonthIndex: 3 },
  { unitId: 'unit-ac-301', fullName: 'Clarisse Mendoza', phone: '+63 995 724 1189', email: 'clarisse.mendoza@mail.ph', leaseStart: '2025-12-18', leaseEnd: '2027-12-17', rentDueDay: 18, startMonthIndex: 1 },
  { unitId: 'unit-ac-302', fullName: 'Lorenzo Ramos', phone: '+63 917 552 4098', email: 'lorenzo.ramos@mail.ph', leaseStart: '2025-10-20', leaseEnd: '2027-10-19', rentDueDay: 20, startMonthIndex: 1 },
  { unitId: 'unit-ac-303', fullName: 'Patricia Uy', phone: '+63 917 834 6120', email: 'patricia.uy@mail.ph', leaseStart: '2026-06-01', leaseEnd: '2027-05-31', rentDueDay: 10, startMonthIndex: 6 },

  // Solana (10)
  { unitId: 'unit-so-101', fullName: 'Carlo Dizon', phone: '+63 917 440 2318', email: 'carlo.dizon@mail.ph', leaseStart: '2025-08-03', leaseEnd: '2027-08-02', rentDueDay: 3, startMonthIndex: 1 },
  { unitId: 'unit-so-102', fullName: 'Hannah Salazar', phone: '+63 918 712 9044', email: 'hannah.salazar@mail.ph', leaseStart: '2025-09-07', leaseEnd: '2027-09-06', rentDueDay: 7, startMonthIndex: 1 },
  { unitId: 'unit-so-103', fullName: 'Adrian Velasco', phone: '+63 917 690 3311', email: 'adrian.velasco@mail.ph', leaseStart: '2025-11-11', leaseEnd: '2027-11-10', rentDueDay: 11, startMonthIndex: 1 },
  { unitId: 'unit-so-104', fullName: 'Bianca Ocampo', phone: '+63 995 812 4507', email: 'bianca.ocampo@mail.ph', leaseStart: '2025-06-29', leaseEnd: '2027-06-28', rentDueDay: 29, startMonthIndex: 1 },
  { unitId: 'unit-so-201', fullName: 'Kenneth Chua', phone: '+63 917 204 7761', email: 'kenneth.chua@mail.ph', leaseStart: '2025-07-16', leaseEnd: '2027-07-15', rentDueDay: 16, startMonthIndex: 1 },
  { unitId: 'unit-so-202', fullName: 'Mikaela Flores', phone: '+63 917 918 5320', email: 'mikaela.flores@mail.ph', leaseStart: '2026-04-01', leaseEnd: '2027-03-31', rentDueDay: 12, startMonthIndex: 4 },
  { unitId: 'unit-so-204', fullName: 'Rafael Pascual', phone: '+63 918 334 6890', email: 'rafael.pascual@mail.ph', leaseStart: '2025-10-20', leaseEnd: '2027-10-19', rentDueDay: 20, startMonthIndex: 1 },
  { unitId: 'unit-so-301', fullName: 'Jessa De Leon', phone: '+63 917 511 0823', email: 'jessa.deleon@mail.ph', leaseStart: '2025-08-19', leaseEnd: '2027-08-18', rentDueDay: 19, startMonthIndex: 1 },
  { unitId: 'unit-so-303', fullName: 'Enrique Castillo', phone: '+63 917 773 1904', email: 'enrique.castillo@mail.ph', leaseStart: '2025-05-05', leaseEnd: '2027-05-04', rentDueDay: 5, startMonthIndex: 1 },
  { unitId: 'unit-so-304', fullName: 'Bea Alcantara', phone: '+63 995 604 2817', email: 'bea.alcantara@mail.ph', leaseStart: '2026-08-01', leaseEnd: '2027-07-31', rentDueDay: 18, startMonthIndex: 8 },

  // Mabini (9)
  { unitId: 'unit-ma-101', fullName: 'Daniel Tolentino', phone: '+63 917 325 6012', email: 'daniel.tolentino@mail.ph', leaseStart: '2025-07-04', leaseEnd: '2027-07-03', rentDueDay: 4, startMonthIndex: 1 },
  { unitId: 'unit-ma-102', fullName: 'Katrina Gomez', phone: '+63 918 549 1726', email: 'katrina.gomez@mail.ph', leaseStart: '2025-09-09', leaseEnd: '2027-09-08', rentDueDay: 9, startMonthIndex: 1 },
  { unitId: 'unit-ma-103', fullName: 'Joshua Mariano', phone: '+63 917 613 8490', email: 'joshua.mariano@mail.ph', leaseStart: '2025-10-14', leaseEnd: '2027-10-13', rentDueDay: 14, startMonthIndex: 1 },
  { unitId: 'unit-ma-104', fullName: 'Aileen Corpuz', phone: '+63 995 401 3392', email: 'aileen.corpuz@mail.ph', leaseStart: '2025-06-17', leaseEnd: '2027-06-16', rentDueDay: 17, startMonthIndex: 1 },
  { unitId: 'unit-ma-105', fullName: 'Trisha Evangelista', phone: '+63 917 889 4521', email: 'trisha.evangelista@mail.ph', leaseStart: '2025-11-22', leaseEnd: '2027-11-21', rentDueDay: 22, startMonthIndex: 1 },
  { unitId: 'unit-ma-201', fullName: 'Vincent Robles', phone: '+63 917 294 7150', email: 'vincent.robles@mail.ph', leaseStart: '2025-08-21', leaseEnd: '2027-08-20', rentDueDay: 21, startMonthIndex: 1 },
  { unitId: 'unit-ma-202', fullName: 'Rica Morales', phone: '+63 918 662 9415', email: 'rica.morales@mail.ph', leaseStart: '2026-02-01', leaseEnd: '2027-01-31', rentDueDay: 15, startMonthIndex: 2 },
  { unitId: 'unit-ma-203', fullName: 'Jerome Soriano', phone: '+63 917 487 1039', email: 'jerome.soriano@mail.ph', leaseStart: '2025-12-30', leaseEnd: '2027-12-29', rentDueDay: 30, startMonthIndex: 1 },
  { unitId: 'unit-ma-204', fullName: 'Lianne Cabrera', phone: '+63 995 519 8840', email: 'lianne.cabrera@mail.ph', leaseStart: '2026-09-01', leaseEnd: '2027-08-31', rentDueDay: 24, startMonthIndex: 9 },
];

const DEC_OVERDUE_UNITS = new Map<string, { dueDay: number; partialPaid: number }>([
  ['unit-ac-204', { dueDay: 15, partialPaid: 14000 }],
  ['unit-ac-301', { dueDay: 18, partialPaid: 0 }],
  ['unit-so-204', { dueDay: 20, partialPaid: 0 }],
  ['unit-ma-105', { dueDay: 22, partialPaid: 0 }],
]);

const DEC_PENDING_UNITS = new Map<string, number>([
  ['unit-ac-103', 28],
  ['unit-so-104', 29],
  ['unit-ma-203', 30],
]);

const JAN_UPCOMING_UNITS: Array<{ unitId: string; dueDate: string }> = [
  { unitId: 'unit-ac-101', dueDate: '2027-01-01' },
  { unitId: 'unit-ac-105', dueDate: '2027-01-02' },
  { unitId: 'unit-so-101', dueDate: '2027-01-03' },
  { unitId: 'unit-ma-101', dueDate: '2027-01-04' },
  { unitId: 'unit-so-303', dueDate: '2027-01-05' },
];

// One-time rent credits agreed with tenants after work disrupted their units.
const HISTORICAL_RENT_CREDITS: Record<string, { amount: number; reason: string }> = {
  '2026-04:unit-ac-203': { amount: 3500, reason: 'Bathroom plumbing repair' },
  '2026-05:unit-ac-202': { amount: 7500, reason: 'Bathroom temporarily out of service' },
  '2026-05:unit-so-303': { amount: 6000, reason: 'Water damage repairs' },
  '2026-05:unit-ma-105': { amount: 4500, reason: 'Electrical repairs' },
  '2026-07:unit-ac-105': { amount: 8500, reason: 'Kitchen temporarily out of service' },
  '2026-07:unit-so-204': { amount: 7500, reason: 'Ceiling leak repairs' },
  '2026-07:unit-ma-203': { amount: 4000, reason: 'Water interruption' },
  '2026-10:unit-ac-303': { amount: 9500, reason: 'Bedroom temporarily out of service' },
  '2026-10:unit-so-301': { amount: 6000, reason: 'Extended plumbing repair' },
  '2026-10:unit-ma-103': { amount: 4500, reason: 'Electrical repairs' },
};

// Target monthly collected rent (PHP) for 2026 dummy portfolio data.
const MONTHLY_COLLECTED_TARGETS: Record<number, number> = {
  1: 580_000,
  2: 500_000,
  3: 470_000,
  4: 440_000,
  5: 400_000,
  6: 380_000,
  7: 365_000,
  8: 350_000,
  9: 300_000,
  10: 260_000,
  11: 220_000,
  12: 180_000,
};

function allocateToTarget(
  weights: number[],
  target: number,
  step = 100
): number[] {
  if (weights.length === 0) return [];
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  const totalUnits = Math.round(target / step);
  const exacts = weights.map((w) => (w / totalWeight) * totalUnits);
  const floors = exacts.map((v) => Math.max(1, Math.floor(v)));
  const diff = totalUnits - floors.reduce((sum, v) => sum + v, 0);

  if (diff > 0) {
    const order = exacts
      .map((v, i) => ({ i, frac: v - Math.floor(v) }))
      .sort((a, b) => b.frac - a.frac || a.i - b.i);
    for (let k = 0; k < diff; k++) {
      floors[order[k % order.length].i] += 1;
    }
  } else if (diff < 0) {
    const order = exacts
      .map((v, i) => ({ i, frac: v - Math.floor(v) }))
      .sort((a, b) => a.frac - b.frac || a.i - b.i);
    for (let k = 0; k < Math.abs(diff); k++) {
      const idx = order[k % order.length].i;
      if (floors[idx] > 1) floors[idx] -= 1;
    }
  }

  return floors.map((units) => units * step);
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

const LEASE_AGREEMENT_NOTES = [
  '2 months security deposit + 1 month advance; 12-month standard residential lease.',
  '2 months deposit; water and Meralco billed separately via individual sub-meters.',
  '2 months deposit; rent accepted via GCash, Maya, BDO, or BPI bank transfer.',
  '2 months deposit; 30-day advance written notice required prior to move-out.',
] as const;

export function createSeedState(): DwellioState {
  const unitById = new Map(UNITS.map((u) => [u.id, u]));

  const tenants: Tenant[] = TENANT_SPECS.map((spec, idx) => {
    const unit = unitById.get(spec.unitId)!;
    return {
      id: `ten-${pad2(idx + 1)}`,
      propertyId: unit.propertyId,
      unitId: unit.id,
      fullName: spec.fullName,
      phone: spec.phone,
      email: spec.email,
      leaseStart: spec.leaseStart,
      leaseEnd: spec.leaseEnd,
      rentDueDay: spec.rentDueDay,
      depositAmount: unit.monthlyRent * 2,
      agreementNotes: LEASE_AGREEMENT_NOTES[idx % LEASE_AGREEMENT_NOTES.length],
      status: 'active',
    };
  });

  const tenantByUnitId = new Map(tenants.map((t) => [t.unitId, t]));
  const invoices: RentInvoice[] = [];
  const transactions: Transaction[] = [];
  let txCounter = 1001;

  const billingYear = Number(CURRENT_YEAR);

  // 1. Historical invoices and matching receipts for January through November.
  for (let month = 1; month <= 11; month++) {
    const billingMonth = `${CURRENT_YEAR}-${pad2(month)}`;
    const maxDay = new Date(Date.UTC(billingYear, month, 0)).getUTCDate();
    const activeEntries = TENANT_SPECS.map((spec, idx) => ({ spec, idx })).filter(
      ({ spec }) => month >= spec.startMonthIndex
    );
    const weights = activeEntries.map(({ spec }) => {
      const unit = unitById.get(spec.unitId)!;
      const credit = HISTORICAL_RENT_CREDITS[`${billingMonth}:${unit.id}`];
      return Math.max(1000, unit.monthlyRent - (credit?.amount ?? 0));
    });
    const allocatedRents = allocateToTarget(
      weights,
      MONTHLY_COLLECTED_TARGETS[month]
    );

    activeEntries.forEach(({ spec, idx }, entryIdx) => {
      const unit = unitById.get(spec.unitId)!;
      const tenant = tenantByUnitId.get(spec.unitId)!;
      const dueDay = Math.min(spec.rentDueDay, maxDay);
      const dueDate = `${billingMonth}-${pad2(dueDay)}`;
      const invoiceId = `inv-${billingMonth}-${unit.id}`;
      const credit = HISTORICAL_RENT_CREDITS[`${billingMonth}:${unit.id}`];
      const rentDue = allocatedRents[entryIdx]!;

      invoices.push({
        id: invoiceId,
        propertyId: unit.propertyId,
        unitId: unit.id,
        tenantId: tenant.id,
        billingMonth,
        dueDate,
        amountDue: rentDue,
        amountPaid: rentDue,
      });

      const method = PAYMENT_METHODS[(idx + month) % PAYMENT_METHODS.length];
      // Most tenants pay near the due date, with occasional early and late transfers.
      const paymentOffset = [-2, 0, 0, 1, 0, -1, 0, 4][(idx + 3 * month) % 8];
      const leaseStartDay = spec.leaseStart.startsWith(billingMonth)
        ? Number(spec.leaseStart.slice(-2))
        : 1;
      const paymentDate = new Date(Date.UTC(billingYear, month - 1, Math.max(leaseStartDay, dueDay + paymentOffset)))
        .toISOString()
        .slice(0, 10);
      const hour = 9 + ((idx + month) % 9);
      const min = (idx * 7 + month * 11) % 60;
      transactions.push({
        id: `tx-${txCounter}`,
        invoiceId,
        propertyId: unit.propertyId,
        unitId: unit.id,
        tenantId: tenant.id,
        paidAt: `${paymentDate}T${pad2(hour)}:${pad2(min)}:00+08:00`,
        amount: rentDue,
        method,
        referenceNo: `DW-${billingMonth.replace('-', '')}-${txCounter}`,
        note: credit ? `Rent credit: ${credit.reason}` : undefined,
      });
      txCounter++;
    });
  }

  // 2. Active billing month: 2026-12
  const recentPayTimestamps: Record<string, string> = {
    'unit-ac-303': '2026-12-26T16:42:00+08:00',
    'unit-ma-204': '2026-12-26T11:18:00+08:00',
    'unit-so-304': '2026-12-25T15:05:00+08:00',
    'unit-ac-302': '2026-12-24T10:34:00+08:00',
    'unit-so-301': '2026-12-23T14:22:00+08:00',
    'unit-ma-201': '2026-12-22T09:50:00+08:00',
  };

  const decPartialPaidTotal = Array.from(DEC_OVERDUE_UNITS.values()).reduce(
    (sum, cfg) => sum + cfg.partialPaid,
    0
  );
  const decPaidEntries = TENANT_SPECS.filter(
    (spec) =>
      !DEC_OVERDUE_UNITS.has(spec.unitId) && !DEC_PENDING_UNITS.has(spec.unitId)
  );
  const decPaidTarget = Math.max(
    0,
    MONTHLY_COLLECTED_TARGETS[12] - decPartialPaidTotal
  );
  const decPaidAllocations = allocateToTarget(
    decPaidEntries.map((spec) => unitById.get(spec.unitId)!.monthlyRent),
    decPaidTarget
  );
  const decPaidAmountByUnitId = new Map<string, number>(
    decPaidEntries.map((spec, i) => [spec.unitId, decPaidAllocations[i]!])
  );

  TENANT_SPECS.forEach((spec, idx) => {
    const unit = unitById.get(spec.unitId)!;
    const tenant = tenantByUnitId.get(spec.unitId)!;
    const overdueCfg = DEC_OVERDUE_UNITS.get(unit.id);
    const pendingDay = DEC_PENDING_UNITS.get(unit.id);

    const dueDay = overdueCfg?.dueDay ?? pendingDay ?? Math.min(spec.rentDueDay, 25);
    const dueDate = `${CURRENT_BILLING_MONTH}-${pad2(dueDay)}`;
    const invoiceId = `inv-${CURRENT_BILLING_MONTH}-${unit.id}`;

    const amountDue =
      overdueCfg || pendingDay !== undefined
        ? unit.monthlyRent
        : decPaidAmountByUnitId.get(unit.id) ?? unit.monthlyRent;
    let amountPaid = amountDue;
    if (overdueCfg) {
      amountPaid = overdueCfg.partialPaid;
    } else if (pendingDay !== undefined) {
      amountPaid = 0;
    }

    invoices.push({
      id: invoiceId,
      propertyId: unit.propertyId,
      unitId: unit.id,
      tenantId: tenant.id,
      billingMonth: CURRENT_BILLING_MONTH,
      dueDate,
      amountDue,
      amountPaid,
    });

    if (amountPaid > 0) {
      const method = PAYMENT_METHODS[(idx + 12) % PAYMENT_METHODS.length];
      const paidAt =
        overdueCfg
          ? '2026-12-18T13:15:00+08:00'
          : recentPayTimestamps[unit.id] ??
            `2026-12-${pad2(Math.min(dueDay, 21))}T${pad2(9 + (idx % 8))}:${pad2((idx * 13) % 60)}:00+08:00`;

      transactions.push({
        id: `tx-${txCounter}`,
        invoiceId,
        propertyId: unit.propertyId,
        unitId: unit.id,
        tenantId: tenant.id,
        paidAt,
        amount: amountPaid,
        method,
        referenceNo: `DW-202612-${txCounter}`,
        note: overdueCfg ? 'Partial payment; balance promised by Dec 29' : undefined,
      });
      txCounter++;
    }
  });

  // 3. Early next-cycle upcoming bills (2027-01, due Jan 1–5)
  JAN_UPCOMING_UNITS.forEach(({ unitId, dueDate }) => {
    const unit = unitById.get(unitId)!;
    const tenant = tenantByUnitId.get(unitId)!;
    invoices.push({
      id: `inv-2027-01-${unit.id}`,
      propertyId: unit.propertyId,
      unitId: unit.id,
      tenantId: tenant.id,
      billingMonth: '2027-01',
      dueDate,
      amountDue: unit.monthlyRent,
      amountPaid: 0,
    });
  });

  // 4. Tenant concerns (8 realistic issues: 4 open incl. 1 anonymous, 2 in_progress, 2 resolved)
  const concerns: TenantConcern[] = [
    {
      id: 'con-01',
      propertyId: 'prop-acacia',
      unitId: 'unit-ac-202',
      tenantId: tenantByUnitId.get('unit-ac-202')!.id,
      title: 'Split-type aircon indoor drain leaking',
      description: 'Water dripping steadily onto the study desk whenever the bedroom AC runs longer than two hours.',
      category: 'Aircon',
      priority: 'urgent',
      status: 'open',
      createdAt: '2026-12-27T08:40:00+08:00',
      updatedAt: '2026-12-27T08:40:00+08:00',
      ownerNote: '',
    },
    {
      id: 'con-02',
      propertyId: 'prop-solana',
      unitId: 'unit-so-103',
      tenantId: tenantByUnitId.get('unit-so-103')!.id,
      title: 'Bathroom sink P-trap slow leak',
      description: 'Moisture pooling inside the vanity cabinet beneath the lavatory drain joint.',
      category: 'Plumbing',
      priority: 'normal',
      status: 'open',
      createdAt: '2026-12-26T15:10:00+08:00',
      updatedAt: '2026-12-26T15:10:00+08:00',
      ownerNote: '',
    },
    {
      id: 'con-03',
      propertyId: 'prop-mabini',
      unitId: 'unit-ma-201',
      tenantId: tenantByUnitId.get('unit-ma-201')!.id,
      title: '2nd floor hallway sensor light delayed',
      description: 'Corridor LED outside Unit 201 flickers before turning on in the evening.',
      category: 'Electrical',
      priority: 'low',
      status: 'open',
      createdAt: '2026-12-25T19:30:00+08:00',
      updatedAt: '2026-12-25T19:30:00+08:00',
      ownerNote: '',
    },
    {
      id: 'con-04',
      propertyId: 'prop-solana',
      unitId: 'unit-so-304',
      tenantId: tenantByUnitId.get('unit-so-304')!.id,
      title: 'Kitchen outlet breaker trips under load',
      description: 'Breaker trips when induction cooker and microwave operate at the same time.',
      category: 'Electrical',
      priority: 'normal',
      status: 'in_progress',
      createdAt: '2026-12-24T11:20:00+08:00',
      updatedAt: '2026-12-26T09:00:00+08:00',
      ownerNote: 'Licensed electrician scheduled for Dec 28 morning inspection.',
    },
    {
      id: 'con-05',
      propertyId: 'prop-acacia',
      unitId: 'unit-ac-104',
      tenantId: tenantByUnitId.get('unit-ac-104')!.id,
      title: 'Balcony sliding door latch alignment',
      description: 'Latch requires lifting the door frame slightly to lock cleanly.',
      category: 'Security',
      priority: 'normal',
      status: 'in_progress',
      createdAt: '2026-12-23T14:05:00+08:00',
      updatedAt: '2026-12-25T16:40:00+08:00',
      ownerNote: 'Replacement roller assembly ordered from building hardware supplier.',
    },
    {
      id: 'con-06',
      propertyId: 'prop-acacia',
      unitId: 'unit-ac-102',
      tenantId: tenantByUnitId.get('unit-ac-102')!.id,
      title: 'Basement parking RFID sticker replacement',
      description: 'Windshield RFID tag peeled after tint replacement and stopped registering at the gate.',
      category: 'Security',
      priority: 'normal',
      status: 'resolved',
      createdAt: '2026-12-20T10:15:00+08:00',
      updatedAt: '2026-12-22T17:00:00+08:00',
      ownerNote: 'Issued new RFID tag #AC-219 and tested entry barrier.',
    },
    {
      id: 'con-07',
      propertyId: 'prop-mabini',
      unitId: 'unit-ma-103',
      tenantId: tenantByUnitId.get('unit-ma-103')!.id,
      title: 'Shower heater pressure valve check',
      description: 'Water pressure dropped noticeably during morning peak hours.',
      category: 'Plumbing',
      priority: 'low',
      status: 'resolved',
      createdAt: '2026-12-18T08:50:00+08:00',
      updatedAt: '2026-12-19T14:30:00+08:00',
      ownerNote: 'Cleaned inlet strainer screen; normal flow restored.',
    },
    {
      id: 'con-08',
      propertyId: 'prop-acacia',
      unitId: 'unit-ac-201',
      tenantId: tenantByUnitId.get('unit-ac-201')!.id,
      title: 'Late-night corridor noise near stairwell',
      description: 'Recurring loud conversations and slamming doors near the 2nd floor stairwell after 11:00 PM on weeknights.',
      category: 'Noise',
      priority: 'normal',
      status: 'open',
      createdAt: '2026-12-27T10:15:00+08:00',
      updatedAt: '2026-12-27T10:15:00+08:00',
      ownerNote: '',
      isAnonymous: true,
    },
  ];

  // 5. Operating expenses across 2026-01 .. 2026-12 (~25% of collected revenue)
  const expenses: Expense[] = [];
  let expCounter = 1;
  const seasonalAcacia = [0, 200, 1200, 1800, 2200, 1000, 400, 400, 200, 0, 0, 600];
  const seasonalSolana = [0, 150, 900, 1400, 1700, 800, 300, 300, 150, 0, 0, 450];
  const seasonalMabini = [0, 100, 650, 1000, 1200, 550, 200, 200, 100, 0, 0, 350];

  for (let month = 1; month <= 12; month++) {
    const ym = `${CURRENT_YEAR}-${pad2(month)}`;
    const mIdx = month - 1;

    // Monthly common-area utilities
    expenses.push(
      {
        id: `exp-${pad2(expCounter++)}`,
        propertyId: 'prop-acacia',
        category: 'Utilities',
        title: 'Common-area electricity & water',
        amount: 16200 + seasonalAcacia[mIdx],
        date: `${ym}-10`,
        vendor: 'Meralco & Manila Water',
        note: 'Lobby, elevator, hallway lighting, and booster pump meters',
      },
      {
        id: `exp-${pad2(expCounter++)}`,
        propertyId: 'prop-solana',
        category: 'Utilities',
        title: 'Common-area electricity & water',
        amount: 11800 + seasonalSolana[mIdx],
        date: `${ym}-12`,
        vendor: 'Meralco & Manila Water',
        note: 'Corridors, exterior security lights, and cistern pump',
      },
      {
        id: `exp-${pad2(expCounter++)}`,
        propertyId: 'prop-mabini',
        category: 'Utilities',
        title: 'Hallway lighting & shared water',
        amount: 8400 + seasonalMabini[mIdx],
        date: `${ym}-14`,
        vendor: 'Meralco & Maynilad',
      }
    );

    // Monthly preventive maintenance
    expenses.push(
      {
        id: `exp-${pad2(expCounter++)}`,
        propertyId: 'prop-acacia',
        category: 'Maintenance',
        title: 'Preventive AC, plumbing & building upkeep',
        amount: 9500 + ((month * 700) % 3500),
        date: `${ym}-18`,
        vendor: 'Salcedo Building Services',
      },
      {
        id: `exp-${pad2(expCounter++)}`,
        propertyId: 'prop-solana',
        category: 'Maintenance',
        title: 'Pump servicing & general repairs',
        amount: 7200 + ((month * 600) % 2800),
        date: `${ym}-19`,
        vendor: 'Ortigas Facility Care',
      },
      {
        id: `exp-${pad2(expCounter++)}`,
        propertyId: 'prop-mabini',
        category: 'Maintenance',
        title: 'Routine repairs & pest control',
        amount: 5400 + ((month * 500) % 2400),
        date: `${ym}-20`,
        vendor: 'QC HomeTech Maintenance',
      }
    );

    // Monthly sanitation & building supplies
    expenses.push(
      {
        id: `exp-${pad2(expCounter++)}`,
        propertyId: 'prop-acacia',
        category: 'Supplies',
        title: 'Janitorial & lobby consumables',
        amount: 3200,
        date: `${ym}-08`,
        vendor: 'Wilcon & Janitorial Supply',
      },
      {
        id: `exp-${pad2(expCounter++)}`,
        propertyId: 'prop-solana',
        category: 'Supplies',
        title: 'Sanitation & lighting supplies',
        amount: 2400,
        date: `${ym}-09`,
        vendor: 'Ortigas Cleaning Supply',
      },
      {
        id: `exp-${pad2(expCounter++)}`,
        propertyId: 'prop-mabini',
        category: 'Supplies',
        title: 'Common-area maintenance supplies',
        amount: 1900,
        date: `${ym}-11`,
        vendor: 'Morato Hardware & Supply',
      }
    );

    // Shared portfolio staff payroll (4 personnel)
    expenses.push({
      id: `exp-${pad2(expCounter++)}`,
      propertyId: 'portfolio',
      category: 'Staff Payroll',
      title: 'Monthly building staff payroll (4 personnel)',
      amount: 48000,
      date: `${ym}-25`,
      vendor: 'Dwellio Payroll',
      note: 'Property Manager, Billing Clerk, Caretaker, and Maintenance Tech',
    });

    // Quarterly Real Property Tax (Q1–Q4)
    if (month === 3 || month === 6 || month === 9 || month === 12) {
      const quarter = month / 3;
      expenses.push(
        {
          id: `exp-${pad2(expCounter++)}`,
          propertyId: 'prop-acacia',
          category: 'Property Tax',
          title: `Q${quarter} Real Property Tax installment`,
          amount: 14500,
          date: `${ym}-15`,
          vendor: 'Makati City Treasurer',
        },
        {
          id: `exp-${pad2(expCounter++)}`,
          propertyId: 'prop-solana',
          category: 'Property Tax',
          title: `Q${quarter} Real Property Tax installment`,
          amount: 10500,
          date: `${ym}-15`,
          vendor: 'Mandaluyong City Treasurer',
        },
        {
          id: `exp-${pad2(expCounter++)}`,
          propertyId: 'prop-mabini',
          category: 'Property Tax',
          title: `Q${quarter} Real Property Tax installment`,
          amount: 7500,
          date: `${ym}-15`,
          vendor: 'Quezon City Treasurer',
        }
      );
    }

    // Semi-annual fire & building insurance (Jan & Jul)
    if (month === 1 || month === 7) {
      const half = month === 1 ? 'H1' : 'H2';
      expenses.push(
        {
          id: `exp-${pad2(expCounter++)}`,
          propertyId: 'prop-acacia',
          category: 'Insurance',
          title: `${half} Fire & allied perils policy`,
          amount: 13500,
          date: `${ym}-06`,
          vendor: 'Pioneer Insurance',
        },
        {
          id: `exp-${pad2(expCounter++)}`,
          propertyId: 'prop-solana',
          category: 'Insurance',
          title: `${half} Building property coverage`,
          amount: 9500,
          date: `${ym}-06`,
          vendor: 'Pioneer Insurance',
        },
        {
          id: `exp-${pad2(expCounter++)}`,
          propertyId: 'prop-mabini',
          category: 'Insurance',
          title: `${half} Building property coverage`,
          amount: 7000,
          date: `${ym}-06`,
          vendor: 'Pioneer Insurance',
        }
      );
    }

    // Year-end liability rider in December so all 6 categories appear in monthly & annual views
    if (month === 12) {
      expenses.push({
        id: `exp-${pad2(expCounter++)}`,
        propertyId: 'portfolio',
        category: 'Insurance',
        title: 'Comprehensive general liability endorsement',
        amount: 4500,
        date: '2026-12-06',
        vendor: 'Pioneer Insurance',
        note: 'Portfolio-wide premises liability extension',
      });
    }
  }

  expenses.sort((a, b) => b.date.localeCompare(a.date));

  // 6. Notifications (6 realistic notices: 2 unread overdue, 1 unread reminder, 2 read confirmations, 1 announcement)
  const notifications: NotificationItem[] = [
    {
      id: 'not-01',
      propertyId: 'prop-acacia',
      type: 'overdue_alert',
      title: 'Overdue balance · Acacia Unit 204',
      message: 'Marco Villanueva has ₱14,000 remaining on December 2026 rent (due Dec 15).',
      recipientLabel: 'Marco Villanueva (Unit 204)',
      channel: 'SMS',
      createdAt: '2026-12-27T09:15:00+08:00',
      read: false,
    },
    {
      id: 'not-02',
      propertyId: 'prop-acacia',
      type: 'overdue_alert',
      title: 'Overdue rent notice · Acacia Unit 301',
      message: 'Clarisse Mendoza has ₱18,000 unpaid for December 2026 rent (due Dec 18).',
      recipientLabel: 'Clarisse Mendoza (Unit 301)',
      channel: 'SMS',
      createdAt: '2026-12-27T09:10:00+08:00',
      read: false,
    },
    {
      id: 'not-03',
      propertyId: 'all',
      type: 'rent_reminder',
      title: 'Upcoming rent due Dec 28–30',
      message: 'Friendly reminder sent to 3 tenants with December rent due before year-end.',
      recipientLabel: '3 tenants across 3 buildings',
      channel: 'Email',
      createdAt: '2026-12-26T18:00:00+08:00',
      read: false,
    },
    {
      id: 'not-04',
      propertyId: 'prop-acacia',
      type: 'payment_confirmation',
      title: 'Payment confirmed · Acacia Unit 303',
      message: 'Received ₱28,000 from Patricia Uy for December 2026 rent.',
      recipientLabel: 'Patricia Uy (Unit 303)',
      channel: 'In-App',
      createdAt: '2026-12-26T16:42:00+08:00',
      read: true,
    },
    {
      id: 'not-05',
      propertyId: 'prop-mabini',
      type: 'payment_confirmation',
      title: 'Payment confirmed · Mabini Unit 204',
      message: 'Received ₱19,000 from Lianne Cabrera for December 2026 rent.',
      recipientLabel: 'Lianne Cabrera (Unit 204)',
      channel: 'In-App',
      createdAt: '2026-12-26T11:18:00+08:00',
      read: true,
    },
    {
      id: 'not-06',
      propertyId: 'all',
      type: 'announcement',
      title: 'Year-end water cistern cleaning & holiday hours',
      message: 'Scheduled cistern flushing on Dec 30 (9:00 AM–12:00 PM) and building lobby schedule for New Year.',
      recipientLabel: 'All active tenants (32)',
      channel: 'Email',
      createdAt: '2026-12-23T10:00:00+08:00',
      read: true,
    },
  ];

  // 7. Staff roster (4 realistic personnel)
  const staff: StaffMember[] = [
    {
      id: 'staff-01',
      fullName: 'Elena Domingo',
      role: 'Property Manager',
      email: 'elena.domingo@dwellio.ph',
      phone: '+63 917 812 3401',
      assignedPropertyIds: ['prop-acacia', 'prop-solana', 'prop-mabini'],
      status: 'active',
      permissions: { ...ROLE_DEFAULT_PERMISSIONS['Property Manager'] },
      joinedAt: '2024-03-15',
    },
    {
      id: 'staff-02',
      fullName: 'Ramon Flores',
      role: 'Caretaker',
      email: 'ramon.flores@dwellio.ph',
      phone: '+63 918 644 2109',
      assignedPropertyIds: ['prop-acacia', 'prop-solana'],
      status: 'active',
      permissions: { ...ROLE_DEFAULT_PERMISSIONS['Caretaker'] },
      joinedAt: '2024-08-01',
    },
    {
      id: 'staff-03',
      fullName: 'Carlo Mendez',
      role: 'Maintenance Tech',
      email: 'carlo.mendez@dwellio.ph',
      phone: '+63 995 723 8810',
      assignedPropertyIds: ['prop-acacia', 'prop-solana', 'prop-mabini'],
      status: 'active',
      permissions: { ...ROLE_DEFAULT_PERMISSIONS['Maintenance Tech'] },
      joinedAt: '2025-01-10',
    },
    {
      id: 'staff-04',
      fullName: 'Grace Tolentino',
      role: 'Billing Clerk',
      email: 'grace.tolentino@dwellio.ph',
      phone: '+63 917 509 6724',
      assignedPropertyIds: ['prop-acacia', 'prop-solana', 'prop-mabini'],
      status: 'active',
      permissions: { ...ROLE_DEFAULT_PERMISSIONS['Billing Clerk'] },
      joinedAt: '2025-05-20',
    },
  ];

  // 8. SaaS Subscription (Business plan active for 32 seeded tenants)
  const subscription: SubscriptionState = {
    planId: 'business',
    status: 'active',
    startedAt: '2026-01-15',
    renewsAt: '2027-01-15',
    billingCycle: 'monthly',
  };

  // 9. Activity logs (8 chronological events anchored Dec 22–27, 2026)
  const activityLogs: ActivityLogEntry[] = [
    {
      id: 'log-01',
      timestamp: '2026-12-27T09:15:00+08:00',
      actor: 'Owner',
      category: 'Notification',
      action: 'Sent overdue rent alerts',
      detail: 'Dispatched SMS follow-ups for Acacia Units 204 and 301',
      propertyId: 'prop-acacia',
    },
    {
      id: 'log-02',
      timestamp: '2026-12-27T08:40:00+08:00',
      actor: 'Owner',
      category: 'Concern',
      action: 'Logged urgent concern',
      detail: 'Split-type aircon indoor drain leaking (Acacia Unit 202)',
      propertyId: 'prop-acacia',
    },
    {
      id: 'log-03',
      timestamp: '2026-12-26T16:42:00+08:00',
      actor: 'Owner',
      category: 'Payment',
      action: 'Recorded rent payment',
      detail: '₱28,000 from Patricia Uy (Acacia Unit 303) for Dec 2026',
      propertyId: 'prop-acacia',
    },
    {
      id: 'log-04',
      timestamp: '2026-12-26T11:18:00+08:00',
      actor: 'Owner',
      category: 'Payment',
      action: 'Recorded rent payment',
      detail: '₱19,000 from Lianne Cabrera (Mabini Unit 204) for Dec 2026',
      propertyId: 'prop-mabini',
    },
    {
      id: 'log-05',
      timestamp: '2026-12-25T16:00:00+08:00',
      actor: 'Owner',
      category: 'Expense',
      action: 'Recorded operating expense',
      detail: 'Monthly building staff payroll (4 personnel) · ₱48,000',
      propertyId: 'all',
    },
    {
      id: 'log-06',
      timestamp: '2026-12-24T14:20:00+08:00',
      actor: 'Owner',
      category: 'Billing',
      action: 'Generated 5 early rent bills for 2027-01',
      detail: 'Units with Jan 1–5 due dates queued across 3 buildings',
      propertyId: 'all',
    },
    {
      id: 'log-07',
      timestamp: '2026-12-23T10:05:00+08:00',
      actor: 'Owner',
      category: 'Notification',
      action: 'Published building announcement',
      detail: 'Year-end water cistern cleaning & holiday hours sent to 32 tenants',
      propertyId: 'all',
    },
    {
      id: 'log-08',
      timestamp: '2026-12-22T17:00:00+08:00',
      actor: 'Owner',
      category: 'Concern',
      action: 'Resolved tenant concern',
      detail: 'Issued new RFID tag #AC-219 for Acacia Unit 102',
      propertyId: 'prop-acacia',
    },
  ];

  // 10. Pending tenant online payment submissions awaiting Staff/Owner verification
  const paymentSubmissions: PaymentSubmission[] = [
    {
      id: 'sub-01',
      invoiceId: 'inv-2026-12-unit-ac-301',
      propertyId: 'prop-acacia',
      unitId: 'unit-ac-301',
      tenantId: tenantByUnitId.get('unit-ac-301')!.id,
      amount: 18000,
      method: 'GCash',
      referenceNo: 'GC-88492011',
      submittedAt: '2026-12-27T11:20:00+08:00',
      note: 'Full December 2026 rent transferred via GCash.',
      status: 'pending_verification',
    },
    {
      id: 'sub-02',
      invoiceId: 'inv-2026-12-unit-so-204',
      propertyId: 'prop-solana',
      unitId: 'unit-so-204',
      tenantId: tenantByUnitId.get('unit-so-204')!.id,
      amount: 24000,
      method: 'BPI Transfer',
      referenceNo: 'BPI-55201944',
      submittedAt: '2026-12-27T13:05:00+08:00',
      note: 'BPI InstaPay transfer for December rent.',
      status: 'pending_verification',
    },
  ];

  // 11. SaaS Platform Client Organizations (Super Admin view)
  const saasClients: SaaSClient[] = [
    {
      id: 'client-01',
      organizationName: 'Dwellio Residences',
      ownerName: 'Roberto Mendoza',
      ownerEmail: 'roberto@dwellioresidences.ph',
      city: 'Makati',
      planId: 'business',
      status: 'active',
      propertyCount: PROPERTIES.length,
      unitCount: UNITS.length,
      activeTenants: tenants.length,
      joinedAt: '2026-01-15',
      renewsAt: '2027-01-15',
      isPrimaryWorkspace: true,
    },
    {
      id: 'client-02',
      organizationName: 'MetroStay Dormitel',
      ownerName: 'Maricel Soriano-Lim',
      ownerEmail: 'ops@metrostaydormitel.ph',
      city: 'Manila',
      planId: 'business',
      status: 'active',
      propertyCount: 4,
      unitCount: 92,
      activeTenants: 79,
      joinedAt: '2025-08-10',
      renewsAt: '2027-01-10',
    },
    {
      id: 'client-03',
      organizationName: 'Cedar Court Apartments',
      ownerName: 'Jomar Villanueva',
      ownerEmail: 'jomar@cedarcourtcebu.ph',
      city: 'Cebu City',
      planId: 'professional',
      status: 'active',
      propertyCount: 2,
      unitCount: 28,
      activeTenants: 26,
      joinedAt: '2025-11-03',
      renewsAt: '2027-01-03',
    },
    {
      id: 'client-04',
      organizationName: 'Narra Suites & Boarding',
      ownerName: 'Teresa Magbanua',
      ownerEmail: 'admin@narrasuites.ph',
      city: 'Quezon City',
      planId: 'professional',
      status: 'past_due',
      propertyCount: 2,
      unitCount: 30,
      activeTenants: 29,
      joinedAt: '2025-09-18',
      renewsAt: '2026-12-18',
    },
    {
      id: 'client-05',
      organizationName: 'Baguio Pine Studios',
      ownerName: 'Arnel Cabanban',
      ownerEmail: 'arnel@baguiopinestudios.ph',
      city: 'Baguio',
      planId: 'starter',
      status: 'active',
      propertyCount: 1,
      unitCount: 10,
      activeTenants: 9,
      joinedAt: '2026-04-22',
      renewsAt: '2027-01-22',
    },
    {
      id: 'client-06',
      organizationName: 'Vigan Heritage Rooms',
      ownerName: 'Lourdes Crisologo',
      ownerEmail: 'lourdes@viganheritage.ph',
      city: 'Vigan',
      planId: 'free',
      status: 'trial',
      propertyCount: 1,
      unitCount: 4,
      activeTenants: 3,
      joinedAt: '2026-12-12',
      renewsAt: '2027-01-12',
    },
  ];

  return {
    referenceDate: REFERENCE_DATE,
    lastUpdatedAt: '2026-12-27T14:30:00+08:00',
    properties: PROPERTIES.map((p) => ({ ...p })),
    units: UNITS.map((u) => ({ ...u })),
    tenants,
    invoices,
    transactions,
    concerns,
    expenses,
    depositEntries: [],
    leaseDocuments: [],
    generalLeaseDocument: null,
    notifications,
    staff,
    subscription,
    activityLogs,
    paymentSubmissions,
    saasClients,
  };
}
