'use client';

import { BookmarkPlus } from 'lucide-react';

import type { InvoiceItem, SavedProduct } from '../../../types/preinvoice';
import { ProductAutocomplete } from '../product-autocomplete';

interface ItemDescriptionFieldProps {
  item: InvoiceItem;
  products: SavedProduct[];
  onChange: (value: string) => void;
  onSelectProduct: (product: SavedProduct) => void;
  onSaveProduct: () => void;
}

export function ItemDescriptionField(props: ItemDescriptionFieldProps) {
  const { item, products, onChange, onSelectProduct, onSaveProduct } = props;
  return (
    <div className="col-span-2 min-w-0 lg:col-span-9">
      <div className="mb-1.5 flex min-h-5 items-center justify-between gap-2">
        <label
          htmlFor={`item-description-${item.id}`}
          className="text-xs leading-5 font-semibold text-slate-600"
        >
          شرح کالا یا خدمات <span className="text-rose-500">*</span>
        </label>
        <button
          type="button"
          onClick={onSaveProduct}
          disabled={!item.description.trim()}
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 transition hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-40"
          title="ذخیره این قلم در کاتالوگ داخلی"
        >
          <BookmarkPlus size={12} /> ذخیره در کاتالوگ
        </button>
      </div>
      <ProductAutocomplete
        inputId={`item-description-${item.id}`}
        value={item.description}
        products={products}
        onChange={onChange}
        onSelect={onSelectProduct}
      />
    </div>
  );
}
