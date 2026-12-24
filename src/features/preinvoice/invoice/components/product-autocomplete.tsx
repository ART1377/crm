'use client';

import { Input } from '@/features/preinvoice/components/ui/input';
import { PackageCheck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { normalizeProductText } from '../../repositories/product-registry';
import type { SavedProduct } from '../../types/preinvoice';

interface ProductAutocompleteProps {
  value: string;
  products: SavedProduct[];
  onChange: (value: string) => void;
  onSelect: (product: SavedProduct) => void;
  inputId: string;
}

export function ProductAutocomplete({
  value,
  products,
  onChange,
  onSelect,
  inputId,
}: ProductAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const normalized = normalizeProductText(value);
  const suggestions = useMemo(() => {
    if (!normalized) return [];
    return products
      .filter((product) =>
        normalizeProductText(`${product.title} ${product.code} ${product.unit}`).includes(
          normalized
        )
      )
      .sort((a, b) => {
        const aStarts = normalizeProductText(a.title).startsWith(normalized) ? 0 : 1;
        const bStarts = normalizeProductText(b.title).startsWith(normalized) ? 0 : 1;
        return aStarts - bStarts || a.title.localeCompare(b.title, 'fa');
      })
      .slice(0, 7);
  }, [normalized, products]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  return (
    <div ref={rootRef} className="relative min-w-0">
      <Input
        id={inputId}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="شرح دقیق کالا یا خدمات"
        maxLength={40}
        autoComplete="off"
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-controls={`${inputId}-suggestions`}
      />
      {open && suggestions.length > 0 ? (
        <div
          id={`${inputId}-suggestions`}
          role="listbox"
          className="ui-popover-panel absolute inset-x-0 top-[calc(100%+6px)] z-[70] max-h-64 overflow-y-auto p-1.5"
        >
          <p className="px-2.5 py-1.5 text-[10px] font-semibold text-slate-400">
            پیشنهاد از کاتالوگ داخلی
          </p>
          {suggestions.map((product) => (
            <button
              key={product.id}
              type="button"
              role="option"
              aria-selected={false}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onSelect(product);
                setOpen(false);
              }}
              className="flex w-full min-w-0 items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-right transition hover:bg-slate-50"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-bold text-slate-800">
                  {product.title}
                </span>
                <span className="mt-0.5 block truncate text-[10px] text-slate-400" dir="auto">
                  {[product.code, product.unit, product.kind === 'service' ? 'خدمت' : 'کالا']
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <PackageCheck size={15} className="shrink-0 text-emerald-600" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
