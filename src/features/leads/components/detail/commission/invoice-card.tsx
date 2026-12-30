'use client';

import { Pencil, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { CommissionInvoiceRecord } from '@/features/leads/schemas/commission-invoices-schemas';
import { formatCommissionAmount } from '@/features/leads/utils/commission-invoice-utils';

interface InvoiceCardProps {
  invoice: CommissionInvoiceRecord;
  onEdit: () => void;
  onDelete: () => void;
}

function Metric(props: {
  label: string;
  value: string;
  currency: 'TOMAN' | 'RIAL';
  accent?: boolean;
}) {
  return (
    <div className="bg-muted/40 rounded-lg px-3 py-2">
      <p className="text-muted-foreground text-[10px]">{props.label}</p>
      <p
        className={`mt-1 truncate text-xs font-bold tabular-nums ${props.accent ? 'text-primary' : ''}`}
      >
        {formatCommissionAmount(props.value, props.currency)}
      </p>
    </div>
  );
}

export function CommissionInvoiceCard({ invoice, onEdit, onDelete }: InvoiceCardProps) {
  return (
    <article className="rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="text-sm font-bold">
            {invoice.performingCompany}{' '}
            <span className="text-muted-foreground font-normal">برای</span> {invoice.clientCompany}
          </h3>
          <p className="text-muted-foreground text-[11px]">
            {invoice.invoiceDate || 'بدون تاریخ ثبت‌شده'} ·{' '}
            {invoice.currency === 'TOMAN' ? 'تومان' : 'ریال'}
          </p>
        </div>
        <div className="flex gap-1">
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

      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label="مبلغ قبل از ارزش افزوده"
          value={invoice.amountBeforeVat}
          currency={invoice.currency}
        />
        <Metric
          label="مبلغ بعد از ارزش افزوده"
          value={invoice.amountAfterVat}
          currency={invoice.currency}
        />
        <Metric
          label={`درصد کل · ${invoice.totalCommissionPercent.toLocaleString('fa-IR')}٪`}
          value={invoice.totalCommissionAmount}
          currency={invoice.currency}
        />
        <Metric
          label={`سهم ما · ${invoice.ourCommissionPercent.toLocaleString('fa-IR')}٪`}
          value={invoice.ourCommissionAmount}
          currency={invoice.currency}
          accent
        />
      </div>

      <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
        <span>
          سهم شرکت: {invoice.companyCommissionPercent.toLocaleString('fa-IR')}٪ (
          {formatCommissionAmount(invoice.companyCommissionAmount, invoice.currency)})
        </span>
        <span>درصد ما: {invoice.ourCommissionPercent.toLocaleString('fa-IR')}٪</span>
      </div>

      {invoice.notes ? (
        <p className="text-muted-foreground mt-3 border-t pt-2 text-xs leading-6">
          {invoice.notes}
        </p>
      ) : null}
    </article>
  );
}
