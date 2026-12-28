import { summarizeDeposits } from './deposits';
import type { DwellioState, PropertyScope } from './types';

const manilaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila', dateStyle: 'short' });

function receiptDate(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp.slice(0, 10) : manilaDate.format(date);
}

export function selectMonthlyStatement(state: DwellioState, month: string, scope: PropertyScope) {
  const [year, monthNumber] = month.split('-').map(Number);
  const nextMonth = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);
  const start = `${month}-01`;
  const cutoff = state.referenceDate.startsWith(month)
    ? state.referenceDate
    : new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
  const inMonth = (date: string) => date >= start && date < nextMonth && date <= cutoff;
  const inScope = (propertyId: string) => scope === 'all' || propertyId === scope;
  const properties = state.properties.filter((property) => inScope(property.id));
  const propertyName = new Map(state.properties.map((property) => [property.id, property.name]));
  const transactions = state.transactions.filter((payment) => inScope(payment.propertyId));
  const paidByInvoice = new Map<string, number>();
  const collectedByProperty = new Map<string, number>();
  for (const payment of transactions) {
    const date = receiptDate(payment.paidAt);
    if (date > cutoff) continue;
    paidByInvoice.set(payment.invoiceId, (paidByInvoice.get(payment.invoiceId) ?? 0) + payment.amount);
    if (inMonth(date)) {
      collectedByProperty.set(payment.propertyId, (collectedByProperty.get(payment.propertyId) ?? 0) + payment.amount);
    }
  }
  const invoices = state.invoices.filter((invoice) => inScope(invoice.propertyId) && invoice.billingMonth === month);
  const rows = properties.map((property) => {
    const billed = invoices.filter((invoice) => invoice.propertyId === property.id);
    return {
      property: property.name,
      billed: billed.reduce((total, item) => total + item.amountDue, 0),
      collected: collectedByProperty.get(property.id) ?? 0,
      outstanding: billed.reduce((total, item) => total + Math.max(0, item.amountDue - (paidByInvoice.get(item.id) ?? 0)), 0),
    };
  });
  const expenses = state.expenses.filter((expense) => inScope(expense.propertyId));
  const paid = expenses.filter((expense) => expense.paymentStatus !== 'unpaid' && inMonth(expense.paidOn ?? expense.date));
  const categoryTotals = new Map<string, number>();
  for (const expense of paid) {
    categoryTotals.set(expense.category, (categoryTotals.get(expense.category) ?? 0) + expense.amount);
  }
  const unpaid = expenses
    .filter((expense) => expense.paymentStatus === 'unpaid' && expense.date <= state.referenceDate)
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
    .map((expense) => ({ ...expense, property: propertyName.get(expense.propertyId) ?? 'Shared portfolio' }));
  const tenants = new Set(state.tenants.filter((tenant) => inScope(tenant.propertyId)).map((tenant) => tenant.id));
  const deposits = state.depositEntries.filter((entry) => tenants.has(entry.tenantId));
  const opening = summarizeDeposits(deposits.filter((entry) => entry.date < start)).held;
  const activity = summarizeDeposits(deposits.filter((entry) => inMonth(entry.date)));
  const collected = rows.reduce((total, row) => total + row.collected, 0);
  const paidExpenses = paid.reduce((total, item) => total + item.amount, 0);

  return {
    cutoff, rows, collected, paidExpenses, netIncome: collected - paidExpenses,
    billed: rows.reduce((total, row) => total + row.billed, 0),
    outstanding: rows.reduce((total, row) => total + row.outstanding, 0),
    expensesByCategory: [...categoryTotals].sort((a, b) => b[1] - a[1]),
    unpaid,
    deposits: {
      opening, received: activity.received, refunded: activity.refunded, deducted: activity.deducted,
      closing: Math.round((opening + activity.held) * 100) / 100,
    },
  };
}
