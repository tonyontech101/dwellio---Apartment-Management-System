'use client';

import React from 'react';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { ConcernInspectorSheet } from '@/components/sheets/concern-inspector-sheet';
import { CreateInvoiceSheet } from '@/components/sheets/create-invoice-sheet';
import { ExpenseSheet } from '@/components/sheets/expense-sheet';
import { GenerateBillsSheet } from '@/components/sheets/generate-bills-sheet';
import { InvoiceSoaSheet } from '@/components/sheets/invoice-soa-sheet';
import { NotificationSheet } from '@/components/sheets/notification-sheet';
import { PropertySheet } from '@/components/sheets/property-sheet';
import { RecordPaymentSheet } from '@/components/sheets/record-payment-sheet';
import { StaffSheet } from '@/components/sheets/staff-sheet';
import { TenantSheet } from '@/components/sheets/tenant-sheet';
import { TransactionReceiptSheet } from '@/components/sheets/transaction-receipt-sheet';
import { UnitFormSheet } from '@/components/sheets/unit-form-sheet';
import { UnitInspectorSheet } from '@/components/sheets/unit-inspector-sheet';

export function SheetHost() {
  const { activeSheet, closeSheet } = useDwellio();

  return (
    <>
      <RecordPaymentSheet
        open={activeSheet?.type === 'record-payment'}
        initialInvoiceId={
          activeSheet?.type === 'record-payment'
            ? activeSheet.invoiceId
            : undefined
        }
        onClose={closeSheet}
      />

      <UnitInspectorSheet
        unitId={
          activeSheet?.type === 'unit-inspector' ? activeSheet.unitId : null
        }
        onClose={closeSheet}
      />

      <ConcernInspectorSheet
        mode={
          activeSheet?.type === 'concern-inspector'
            ? 'inspect'
            : activeSheet?.type === 'new-concern'
              ? 'create'
              : null
        }
        concernId={
          activeSheet?.type === 'concern-inspector'
            ? activeSheet.concernId
            : undefined
        }
        initialUnitId={
          activeSheet?.type === 'new-concern' ? activeSheet.unitId : undefined
        }
        onClose={closeSheet}
      />

      <TransactionReceiptSheet
        transactionId={
          activeSheet?.type === 'transaction-receipt'
            ? activeSheet.transactionId
            : null
        }
        onClose={closeSheet}
      />

      <PropertySheet
        open={activeSheet?.type === 'property-form'}
        propertyId={
          activeSheet?.type === 'property-form'
            ? activeSheet.propertyId
            : undefined
        }
        onClose={closeSheet}
      />

      <UnitFormSheet
        open={activeSheet?.type === 'unit-form'}
        unitId={
          activeSheet?.type === 'unit-form' ? activeSheet.unitId : undefined
        }
        initialPropertyId={
          activeSheet?.type === 'unit-form' ? activeSheet.propertyId : undefined
        }
        onClose={closeSheet}
      />

      <TenantSheet
        mode={
          activeSheet?.type === 'add-tenant'
            ? 'add'
            : activeSheet?.type === 'tenant-inspector'
              ? 'inspect'
              : null
        }
        tenantId={
          activeSheet?.type === 'tenant-inspector'
            ? activeSheet.tenantId
            : undefined
        }
        initialUnitId={
          activeSheet?.type === 'add-tenant' ? activeSheet.unitId : undefined
        }
        onClose={closeSheet}
      />

      <GenerateBillsSheet
        open={activeSheet?.type === 'generate-bills'}
        onClose={closeSheet}
      />

      <InvoiceSoaSheet
        invoiceId={
          activeSheet?.type === 'invoice-soa' ? activeSheet.invoiceId : null
        }
        onClose={closeSheet}
      />

      <CreateInvoiceSheet
        open={activeSheet?.type === 'create-invoice'}
        initialTenantId={
          activeSheet?.type === 'create-invoice'
            ? activeSheet.tenantId
            : undefined
        }
        onClose={closeSheet}
      />

      <ExpenseSheet
        open={activeSheet?.type === 'add-expense'}
        onClose={closeSheet}
      />

      <NotificationSheet
        open={activeSheet?.type === 'send-notification'}
        onClose={closeSheet}
      />

      <StaffSheet
        open={activeSheet?.type === 'staff-form'}
        staffId={
          activeSheet?.type === 'staff-form' ? activeSheet.staffId : undefined
        }
        onClose={closeSheet}
      />
    </>
  );
}
