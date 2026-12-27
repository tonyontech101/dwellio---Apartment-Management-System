'use client';

import React from 'react';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { ConcernInspectorSheet } from '@/components/sheets/concern-inspector-sheet';
import { RecordPaymentSheet } from '@/components/sheets/record-payment-sheet';
import { TransactionReceiptSheet } from '@/components/sheets/transaction-receipt-sheet';
import { UnitInspectorSheet } from '@/components/sheets/unit-inspector-sheet';

export function SheetHost() {
  const { activeSheet, closeSheet } = useDwellio();

  return (
    <>
      <RecordPaymentSheet
        open={activeSheet?.type === 'record-payment'}
        initialInvoiceId={
          activeSheet?.type === 'record-payment' ? activeSheet.invoiceId : undefined
        }
        onClose={closeSheet}
      />

      <UnitInspectorSheet
        unitId={activeSheet?.type === 'unit-inspector' ? activeSheet.unitId : null}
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
    </>
  );
}
