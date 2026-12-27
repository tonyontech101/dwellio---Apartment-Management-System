import { formatMonthShort } from './format';
import { deriveInvoiceStatus } from './metrics';
import { CURRENT_BILLING_MONTH, CURRENT_YEAR } from './seed';
import type {
  DwellioState,
  Expense,
  ExpenseCategory,
  Property,
  PropertyScope,
  Tenant,
  Unit,
} from './types';

export interface ExpenseCategorySummary {
  category: ExpenseCategory;
  amount: number;
  percentage: number;
  count: number;
}

export interface MonthlyCashflowPoint {
  billingMonth: string;
  shortLabel: string;
  revenue: number;
  expenses: number;
  netProfit: number;
  profitMargin: number;
  isCurrent: boolean;
}

export interface FinancialMetrics {
  scope: PropertyScope;
  currentBillingMonth: string;
  currentYear: string;

  monthlyRevenue: number;
  monthlyExpenses: number;
  monthlyNetProfit: number;
  monthlyProfitMargin: number;

  annualRevenue: number;
  annualExpenses: number;
  annualNetProfit: number;
  annualProfitMargin: number;

  outstandingBalances: number;

  monthlySeries: MonthlyCashflowPoint[];
  monthlyExpensesByCategory: ExpenseCategorySummary[];
  annualExpensesByCategory: ExpenseCategorySummary[];
  expenses: Expense[];
}

export interface BillGenerationItem {
  unit: Unit;
  property: Property;
  tenant: Tenant;
  dueDate: string;
  amountDue: number;
}

export interface BillGenerationPreview {
  billingMonth: string;
  toCreateCount: number;
  existingCount: number;
  totalAmount: number;
  items: BillGenerationItem[];
}

function groupExpensesByCategory(
  expenses: Expense[],
  total: number
): ExpenseCategorySummary[] {
  const byCategory = new Map<ExpenseCategory, { amount: number; count: number }>();

  for (const exp of expenses) {
    const existing = byCategory.get(exp.category);
    if (existing) {
      existing.amount += exp.amount;
      existing.count += 1;
    } else {
      byCategory.set(exp.category, { amount: exp.amount, count: 1 });
    }
  }

  return Array.from(byCategory.entries())
    .map(([category, { amount, count }]) => ({
      category,
      amount,
      percentage: total > 0 ? (amount / total) * 100 : 0,
      count,
    }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));
}

export function selectFinancialMetrics(
  state: DwellioState,
  scope: PropertyScope
): FinancialMetrics {
  const scopedInvoices = state.invoices.filter(
    (inv) => scope === 'all' || inv.propertyId === scope
  );

  // When scope === 'all', include building expenses + shared 'portfolio' expenses;
  // when scoped to a building, include only expenses directly assigned to that building.
  const scopedExpenses = state.expenses
    .filter((exp) =>
      scope === 'all' ? true : exp.propertyId === scope
    )
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));

  const paidExpenses = scopedExpenses.filter((expense) => expense.paymentStatus !== 'unpaid');
  const monthlySeries: MonthlyCashflowPoint[] = [];
  for (let m = 1; m <= 12; m++) {
    const billingMonth = `${CURRENT_YEAR}-${String(m).padStart(2, '0')}`;
    let revenue = 0;
    for (const inv of scopedInvoices) {
      if (inv.billingMonth === billingMonth) {
        revenue += inv.amountPaid;
      }
    }

    let expenses = 0;
    for (const exp of paidExpenses) {
      if (exp.date.slice(0, 7) === billingMonth) {
        expenses += exp.amount;
      }
    }

    const netProfit = revenue - expenses;
    monthlySeries.push({
      billingMonth,
      shortLabel: formatMonthShort(billingMonth),
      revenue,
      expenses,
      netProfit,
      profitMargin: revenue > 0 ? (netProfit / revenue) * 100 : 0,
      isCurrent: billingMonth === CURRENT_BILLING_MONTH,
    });
  }

  const currentPoint = monthlySeries.find(
    (point) => point.billingMonth === CURRENT_BILLING_MONTH
  );
  const monthlyRevenue = currentPoint?.revenue ?? 0;
  const monthlyExpenses = currentPoint?.expenses ?? 0;
  const monthlyNetProfit = monthlyRevenue - monthlyExpenses;
  const monthlyProfitMargin =
    monthlyRevenue > 0 ? (monthlyNetProfit / monthlyRevenue) * 100 : 0;

  const annualRevenue = monthlySeries.reduce((sum, p) => sum + p.revenue, 0);
  const annualExpenses = monthlySeries.reduce((sum, p) => sum + p.expenses, 0);
  const annualNetProfit = annualRevenue - annualExpenses;
  const annualProfitMargin =
    annualRevenue > 0 ? (annualNetProfit / annualRevenue) * 100 : 0;

  // Outstanding balances match active overdue + current-month pending receivables
  let outstandingBalances = 0;
  for (const inv of scopedInvoices) {
    const status = deriveInvoiceStatus(
      inv,
      state.referenceDate,
      CURRENT_BILLING_MONTH
    );
    if (status === 'overdue' || status === 'pending') {
      outstandingBalances += Math.max(0, inv.amountDue - inv.amountPaid);
    }
  }

  const currentMonthExpensesList = paidExpenses.filter(
    (exp) => exp.date.slice(0, 7) === CURRENT_BILLING_MONTH
  );
  const currentYearMonths = new Set(monthlySeries.map((m) => m.billingMonth));
  const currentYearExpensesList = scopedExpenses.filter((exp) =>
    currentYearMonths.has(exp.date.slice(0, 7))
  );

  const monthlyExpensesByCategory = groupExpensesByCategory(
    currentMonthExpensesList,
    monthlyExpenses
  );
  const annualExpensesByCategory = groupExpensesByCategory(
    currentYearExpensesList,
    annualExpenses
  );

  return {
    scope,
    currentBillingMonth: CURRENT_BILLING_MONTH,
    currentYear: CURRENT_YEAR,
    monthlyRevenue,
    monthlyExpenses,
    monthlyNetProfit,
    monthlyProfitMargin,
    annualRevenue,
    annualExpenses,
    annualNetProfit,
    annualProfitMargin,
    outstandingBalances,
    monthlySeries,
    monthlyExpensesByCategory,
    annualExpensesByCategory,
    expenses: scopedExpenses,
  };
}

export function previewMonthlyBills(
  state: DwellioState,
  billingMonth: string,
  scope: PropertyScope
): BillGenerationPreview {
  const match = /^(\d{4})-(\d{2})$/.exec(billingMonth.trim());
  if (!match) {
    return {
      billingMonth,
      toCreateCount: 0,
      existingCount: 0,
      totalAmount: 0,
      items: [],
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    return {
      billingMonth,
      toCreateCount: 0,
      existingCount: 0,
      totalAmount: 0,
      items: [],
    };
  }

  // Compute exact number of days in billingMonth (clamps Feb safely to 28 in non-leap years)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const propertyById = new Map(state.properties.map((p) => [p.id, p]));
  const activeTenantByUnitId = new Map<string, Tenant>();
  for (const tenant of state.tenants) {
    if (tenant.status === 'active') {
      activeTenantByUnitId.set(tenant.unitId, tenant);
    }
  }

  const existingUnitIds = new Set<string>();
  for (const inv of state.invoices) {
    if (inv.billingMonth === billingMonth) {
      existingUnitIds.add(inv.unitId);
    }
  }

  let existingCount = 0;
  const items: BillGenerationItem[] = [];

  for (const unit of state.units) {
    if (scope !== 'all' && unit.propertyId !== scope) continue;
    if (unit.status !== 'occupied') continue;

    const tenant = activeTenantByUnitId.get(unit.id);
    if (!tenant) continue;

    if (existingUnitIds.has(unit.id)) {
      existingCount += 1;
      continue;
    }

    const property = propertyById.get(unit.propertyId);
    if (!property) continue;

    const dueDay = Math.min(Math.max(1, tenant.rentDueDay), daysInMonth);
    const dueDate = `${billingMonth}-${String(dueDay).padStart(2, '0')}`;

    items.push({
      unit,
      property,
      tenant,
      dueDate,
      amountDue: unit.monthlyRent,
    });
  }

  items.sort(
    (a, b) =>
      a.dueDate.localeCompare(b.dueDate) ||
      a.property.name.localeCompare(b.property.name) ||
      a.unit.code.localeCompare(b.unit.code)
  );

  const totalAmount = items.reduce((sum, item) => sum + item.amountDue, 0);

  return {
    billingMonth,
    toCreateCount: items.length,
    existingCount,
    totalAmount,
    items,
  };
}
