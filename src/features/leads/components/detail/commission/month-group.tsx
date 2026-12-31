'use client';

import { useState } from 'react';

import { ChevronDown } from 'lucide-react';

import type { CommissionInvoiceRecord } from '@/features/leads/schemas/commission-invoices-schemas';
import { formatCommissionAmount } from '@/features/leads/utils/commission-invoice-utils';

import { InvoiceRow } from './invoice-row';
import type { MonthGroup as MonthGroupType } from './month-utils';

interface MonthGroupProps {
  group: MonthGroupType;
  onEdit: (invoice: CommissionInvoiceRecord) => void;
  onDelete: (id: string) => void;
}

export function MonthGroup({ group, onEdit, onDelete }: MonthGroupProps) {
  const [open, setOpen] = useState(true);
  const currency = group.invoices[0]?.currency ?? 'TOMAN';

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="bg-muted/50 hover:bg-muted flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-right transition-colors"
      >
        <div className="flex items-center gap-2">
          <ChevronDown
            className={`text-muted-foreground size-4 transition-transform ${open ? 'rotate-0' : '-rotate-90'}`}
          />
          <span className="text-sm font-bold">{group.label}</span>
          <span className="text-muted-foreground text-xs tabular-nums">
            ({group.invoices.length.toLocaleString('fa-IR')} فاکتور)
          </span>
        </div>
        <span className="text-sm font-bold text-emerald-600 tabular-nums">
          {formatCommissionAmount(group.totalProfit, currency)}
        </span>
      </button>

      {open ? (
        <div className="space-y-2 pr-2">
          {group.invoices.map((invoice) => (
            <InvoiceRow
              key={invoice.id}
              invoice={invoice}
              onEdit={() => onEdit(invoice)}
              onDelete={() => onDelete(invoice.id)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
