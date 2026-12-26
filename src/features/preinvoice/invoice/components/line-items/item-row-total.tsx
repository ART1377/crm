'use client';

import type { ItemTotals } from '../../../types/preinvoice';
import { formatRial } from '../../../utils/calculations';

interface ItemRowTotalProps {
  totals: ItemTotals;
  discountExceedsTotal: boolean;
}

export function ItemRowTotal({ totals, discountExceedsTotal }: ItemRowTotalProps) {
  return (
    <>
      <div className="line-item-total mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 px-3.5 py-3 text-xs">
        <span className="text-slate-500">مبلغ پس از تخفیف و مالیات ۱۰٪</span>
        <div className="text-left">
          <span className="font-extrabold text-slate-900 tabular-nums">
            {formatRial(totals.total)}
          </span>
          <span className="mr-1 text-slate-500">ریال</span>
        </div>
      </div>
      {discountExceedsTotal ? (
        <p className="mt-2 text-xs font-medium text-rose-600">
          تخفیف این قلم از مبلغ کل آن بیشتر است.
        </p>
      ) : null}
    </>
  );
}
