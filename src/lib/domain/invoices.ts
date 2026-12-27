import type {
  InvoiceLineItem,
  InvoiceLineItemType,
  RentInvoice,
} from './types';

export interface InvoiceLineItemMeta {
  type: InvoiceLineItemType;
  label: string;
  defaultDescription: string;
  placeholderDetail: string;
  allowsNegative?: boolean;
}

export const INVOICE_LINE_ITEM_TYPES: readonly InvoiceLineItemMeta[] = [
  {
    type: 'rent',
    label: 'Monthly Rent',
    defaultDescription: 'Monthly Rent',
    placeholderDetail: 'e.g., Base lease rate',
  },
  {
    type: 'electricity',
    label: 'Electricity',
    defaultDescription: 'Electricity (Sub-meter)',
    placeholderDetail: 'e.g., 180 kWh @ ₱12.50',
  },
  {
    type: 'water',
    label: 'Water',
    defaultDescription: 'Water (Sub-meter)',
    placeholderDetail: 'e.g., 14 cu.m @ ₱45',
  },
  {
    type: 'dues',
    label: 'Assoc. Dues / Parking',
    defaultDescription: 'Association Dues & Parking',
    placeholderDetail: 'e.g., Monthly condo dues or slot B2',
  },
  {
    type: 'late_fee',
    label: 'Late Fee',
    defaultDescription: 'Late Payment Penalty',
    placeholderDetail: 'e.g., 5% grace-period fee',
  },
  {
    type: 'adjustment',
    label: 'Credit / Adjustment',
    defaultDescription: 'Rent Credit / Adjustment',
    placeholderDetail: 'e.g., Repair inconvenience credit (use negative for discount)',
    allowsNegative: true,
  },
  {
    type: 'other',
    label: 'Other Charge',
    defaultDescription: 'Miscellaneous Charge',
    placeholderDetail: 'e.g., Keycard replacement, laundry, repair',
  },
] as const;

export function getLineItemMeta(type: InvoiceLineItemType): InvoiceLineItemMeta {
  return (
    INVOICE_LINE_ITEM_TYPES.find((item) => item.type === type) ??
    INVOICE_LINE_ITEM_TYPES[INVOICE_LINE_ITEM_TYPES.length - 1]!
  );
}

/**
 * Returns explicit itemized charges if present, or synthesizes a single
 * Monthly Rent item equal to amountDue for backward compatibility.
 */
export function getInvoiceLineItems(invoice: RentInvoice): InvoiceLineItem[] {
  if (Array.isArray(invoice.lineItems) && invoice.lineItems.length > 0) {
    return invoice.lineItems;
  }
  return [
    {
      id: `${invoice.id}-rent`,
      type: 'rent',
      label: 'Monthly Rent',
      amount: invoice.amountDue,
    },
  ];
}

export function sumLineItems(
  items: ReadonlyArray<{ amount: number }>
): number {
  return items.reduce((sum, item) => sum + Math.round(item.amount), 0);
}

export function getInvoiceNumber(
  invoice: RentInvoice,
  unitCode?: string
): string {
  if (invoice.invoiceNumber && invoice.invoiceNumber.trim().length > 0) {
    return invoice.invoiceNumber.trim();
  }
  const monthDigits = invoice.billingMonth.replace(/[^0-9]/g, '');
  const cleanCode = (unitCode || invoice.unitId.split('-').pop() || 'UNIT')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  return `INV-${monthDigits}-${cleanCode}`;
}
