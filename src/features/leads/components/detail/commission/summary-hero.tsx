'use client';

import { Coins } from 'lucide-react';

import type { CommissionInvoiceRecord } from '@/features/leads/schemas/commission-invoices-schemas';
import { formatCommissionAmount } from '@/features/leads/utils/commission-invoice-utils';

interface SummaryHeroProps {
  invoices: CommissionInvoiceRecord[];
}

export function SummaryHero({ invoices }: SummaryHeroProps) {
  if (invoices.length === 0) return null;

  const currency = invoices[0].currency;
  const totalProfit = invoices.reduce((s, inv) => s + Number(inv.ourCommissionAmount), 0);
  const totalCommission = invoices.reduce((s, inv) => s + Number(inv.totalCommissionAmount), 0);
  const totalBeforeVat = invoices.reduce((s, inv) => s + Number(inv.amountBeforeVat), 0);
  const ourPercent = totalCommission > 0 ? (totalProfit / totalCommission) * 100 : 0;

  return (
    <div className="border-primary/15 from-primary/[0.06] via-primary/[0.02] relative overflow-hidden rounded-2xl border-2 bg-gradient-to-br to-transparent p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="bg-primary/15 text-primary flex size-11 items-center justify-center rounded-xl">
            <Coins className="size-5" />
          </span>
          <div>
            <p className="text-muted-foreground text-xs font-medium">جمع سود ما از این سرنخ</p>
            <p className="text-primary mt-1 text-2xl font-extrabold tabular-nums">
              {formatCommissionAmount(totalProfit, currency)}
            </p>
          </div>
        </div>
        <span className="bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-bold tabular-nums">
          {invoices.length.toLocaleString('fa-IR')} فاکتور
        </span>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-muted-foreground">سهم ما از کل کمیسیون</span>
          <span className="text-primary font-bold tabular-nums">{ourPercent.toFixed(1)}٪</span>
        </div>
        <div className="bg-muted h-2 overflow-hidden rounded-full">
          <div
            className="from-primary to-primary/60 h-full rounded-full bg-gradient-to-l transition-all duration-500"
            style={{ width: `${Math.min(100, ourPercent)}%` }}
          />
        </div>
      </div>

      <div className="border-primary/10 mt-4 grid grid-cols-2 gap-3 border-t pt-4">
        <div>
          <p className="text-muted-foreground text-[11px]">جمع فروش (قبل از ارزش افزوده)</p>
          <p className="mt-1 text-sm font-bold tabular-nums">
            {formatCommissionAmount(totalBeforeVat, currency)}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground text-[11px]">جمع کل کمیسیون</p>
          <p className="mt-1 text-sm font-bold tabular-nums">
            {formatCommissionAmount(totalCommission, currency)}
          </p>
        </div>
      </div>
    </div>
  );
}
