'use client';

import { Pencil, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { CommissionInvoiceRecord } from '@/features/leads/schemas/commission-invoices-schemas';
import { formatCommissionAmount } from '@/features/leads/utils/commission-invoice-utils';

interface InvoiceRowProps {
  invoice: CommissionInvoiceRecord;
  onEdit: () => void;
  onDelete: () => void;
}

export function InvoiceRow({ invoice, onEdit, onDelete }: InvoiceRowProps) {
  const ourPercent = Number(invoice.ourCommissionPercent);
  const companyPercent = Number(invoice.companyCommissionPercent);

  return (
    <div className="bg-card group hover:border-primary/30 relative rounded-xl border p-4 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
            <span className="truncate font-bold">{invoice.performingCompany}</span>
            <span className="text-muted-foreground text-xs">برای</span>
            <span className="truncate font-bold">{invoice.clientCompany}</span>
          </div>
          <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
            <span className="tabular-nums">{invoice.invoiceDate || 'بدون تاریخ'}</span>
            <span>·</span>
            <span>{invoice.currency === 'TOMAN' ? 'تومان' : 'ریال'}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 opacity-60 transition-opacity group-hover:opacity-100">
          <Button type="button" size="icon-sm" variant="ghost" onClick={onEdit} aria-label="ویرایش">
            <Pencil className="size-4" />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={onDelete}
            aria-label="حذف"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <div>
          <p className="text-muted-foreground text-[10px]">سود ما</p>
          <p className="text-lg font-extrabold text-emerald-600 tabular-nums">
            {formatCommissionAmount(invoice.ourCommissionAmount, invoice.currency)}
          </p>
        </div>
        <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-700 tabular-nums">
          {ourPercent.toLocaleString('fa-IR')}٪
        </span>
      </div>

      <div className="bg-muted mt-2.5 flex h-1.5 overflow-hidden rounded-full">
        <div className="bg-emerald-500" style={{ width: `${ourPercent}%` }} />
        <div className="bg-amber-500" style={{ width: `${companyPercent}%` }} />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
        <div className="bg-muted/40 rounded-lg p-2">
          <p className="text-muted-foreground">قبل از VAT</p>
          <p className="mt-0.5 truncate font-semibold tabular-nums">
            {formatCommissionAmount(invoice.amountBeforeVat, invoice.currency)}
          </p>
        </div>
        <div className="bg-muted/40 rounded-lg p-2">
          <p className="text-muted-foreground">کل کمیسیون</p>
          <p className="mt-0.5 truncate font-semibold tabular-nums">
            {formatCommissionAmount(invoice.totalCommissionAmount, invoice.currency)}
          </p>
        </div>
        <div className="rounded-lg bg-amber-500/10 p-2">
          <p className="text-amber-700">سهم شرکت</p>
          <p className="mt-0.5 truncate font-semibold tabular-nums">
            {formatCommissionAmount(invoice.companyCommissionAmount, invoice.currency)}
          </p>
        </div>
      </div>

      {invoice.notes ? (
        <p className="text-muted-foreground mt-3 border-t pt-2 text-xs leading-6">
          {invoice.notes}
        </p>
      ) : null}
    </div>
  );
}
