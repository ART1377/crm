'use client';

import Link from 'next/link';

import type { InvoiceItem, SavedUnit } from '../../../types/preinvoice';
import { UnitCombobox } from '../unit-combobox';

interface ItemUnitFieldProps {
  item: InvoiceItem;
  index: number;
  units: SavedUnit[];
  onChange: (value: string) => void;
}

export function ItemUnitField({ item, index, units, onChange }: ItemUnitFieldProps) {
  return (
    <div className="col-span-1 min-w-0 lg:col-span-2">
      <div className="mb-1.5 flex min-h-5 items-center justify-between gap-2">
        <label
          htmlFor={`unit-${item.id}`}
          className="text-xs leading-5 font-semibold text-slate-600"
        >
          واحد کالا
        </label>
        <Link
          href="/pre-invoices/master-data?tab=products"
          className="shrink-0 text-[10px] font-bold text-sky-700 hover:text-sky-800"
        >
          کاتالوگ
        </Link>
      </div>
      <UnitCombobox
        value={item.unit}
        units={units}
        onChange={onChange}
        label={`واحد قلم ${index + 1}`}
        id={`unit-${item.id}`}
      />
    </div>
  );
}
