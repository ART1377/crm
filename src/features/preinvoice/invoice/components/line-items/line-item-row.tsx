'use client';

import { Trash2 } from 'lucide-react';

import { Button } from '@/features/preinvoice/components/ui/button';
import type { InvoiceItem, SavedProduct, SavedUnit } from '../../../types/preinvoice';
import { calculateItemTotals } from '../../../utils/calculations';
import { ItemRowFields } from './item-row-fields';
import { ItemRowTotal } from './item-row-total';

interface LineItemRowProps {
  item: InvoiceItem;
  index: number;
  units: SavedUnit[];
  products: SavedProduct[];
  onUpdate: <K extends keyof InvoiceItem>(field: K, value: InvoiceItem[K]) => void;
  onRemove: () => void;
  onOpenLookup: () => void;
  onSelectProduct: (product: SavedProduct) => void;
  onSaveProduct: () => void;
}

export function LineItemRow(props: LineItemRowProps) {
  const { item, index, onRemove, ...fieldProps } = props;
  const totals = calculateItemTotals(item.quantity, item.unitPrice, item.discount);
  const discountExceedsTotal = item.discount > totals.gross;

  return (
    <article className="line-item-card rounded-2xl border border-slate-200 bg-[#fbfcfe] p-3.5 transition-colors sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-950 text-xs font-extrabold text-white shadow-sm">
            {(index + 1).toLocaleString('fa-IR')}
          </span>
          <span className="text-sm font-bold text-slate-800">قلم {index + 1}</span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-semibold text-slate-500">
            مبالغ به ریال
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          onClick={onRemove}
          aria-label={`حذف قلم ${index + 1}`}
          title="حذف این قلم"
        >
          <Trash2 size={16} />
        </Button>
      </div>
      <ItemRowFields item={item} index={index} {...fieldProps} />
      <ItemRowTotal totals={totals} discountExceedsTotal={discountExceedsTotal} />
    </article>
  );
}
