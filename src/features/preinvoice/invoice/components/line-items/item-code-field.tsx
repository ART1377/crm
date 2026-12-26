'use client';

import { Search } from 'lucide-react';

import { Input } from '@/features/preinvoice/components/ui/input';
import type { InvoiceItem } from '../../../types/preinvoice';

interface ItemCodeFieldProps {
  item: InvoiceItem;
  onOpenLookup: () => void;
  onChange: (value: string) => void;
}

export function ItemCodeField({ item, onOpenLookup, onChange }: ItemCodeFieldProps) {
  return (
    <div className="col-span-2 min-w-0 lg:col-span-3">
      <div className="mb-1.5 flex min-h-5 items-center justify-between gap-2">
        <label
          htmlFor={`item-code-${item.id}`}
          className="text-xs leading-5 font-semibold text-slate-600"
        >
          کد کالا
        </label>
        <button
          type="button"
          onClick={onOpenLookup}
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-sky-700 transition hover:bg-sky-50 hover:text-sky-900"
          title="جست‌وجوی شناسه در سه منبع"
        >
          <Search size={12} /> یافتن شناسه
        </button>
      </div>
      <Input
        id={`item-code-${item.id}`}
        value={item.code}
        onChange={(e) => onChange(e.target.value)}
        placeholder="کد / شناسه کالا"
        maxLength={16}
        dir="ltr"
      />
    </div>
  );
}
