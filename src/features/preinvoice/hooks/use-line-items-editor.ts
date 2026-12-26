'use client';

import { useState } from 'react';

import toast from 'react-hot-toast';

import { MAX_VISIBLE_ITEMS } from '../constants/defaults';
import type { InvoiceItem, SavedProduct } from '../types/preinvoice';
import type { StuffIdSearchResult } from '../types/stuff-id';
import { useStuffIdApplier } from './use-stuff-id-applier';

interface UseLineItemsEditorOptions {
  items: InvoiceItem[];
  onChange: (items: InvoiceItem[]) => void;
  onSaveProduct: (product: Pick<SavedProduct, 'title' | 'code' | 'unit' | 'kind'>) => void;
}

export function useLineItemsEditor({ items, onChange, onSaveProduct }: UseLineItemsEditorOptions) {
  const [lookupTarget, setLookupTarget] = useState<{ itemId: string; initialQuery: string } | null>(
    null
  );
  const applyStuffId = useStuffIdApplier({ items, onChange });

  const updateItem = <K extends keyof InvoiceItem>(id: string, field: K, value: InvoiceItem[K]) => {
    onChange(
      items.map((item) => (item.id === id ? ({ ...item, [field]: value } as InvoiceItem) : item))
    );
  };

  const addItem = () => {
    if (items.length >= MAX_VISIBLE_ITEMS) return;
    onChange([
      ...items,
      {
        id: crypto.randomUUID(),
        code: '',
        description: '',
        quantity: 0,
        unit: '',
        unitPrice: 0,
        discount: 0,
      },
    ]);
  };

  const removeItem = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
    if (lookupTarget?.itemId === id) setLookupTarget(null);
  };

  const openLookup = (item: InvoiceItem) => {
    setLookupTarget({ itemId: item.id, initialQuery: item.description.trim() || item.code.trim() });
  };

  const selectProduct = (itemId: string, product: SavedProduct) => {
    onChange(
      items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              code: product.code || item.code,
              description: product.title,
              unit: product.unit || item.unit,
            }
          : item
      )
    );
    toast.success(`«${product.title}» از کاتالوگ انتخاب شد.`);
  };

  const saveProduct = (item: InvoiceItem) => {
    if (!item.description.trim()) {
      toast.error('برای ذخیره در کاتالوگ، ابتدا شرح کالا یا خدمت را وارد کن.');
      return;
    }
    onSaveProduct({ title: item.description, code: item.code, unit: item.unit, kind: 'goods' });
  };

  const selectStuffId = (result: StuffIdSearchResult) => {
    if (!lookupTarget) return;
    applyStuffId(result, lookupTarget.itemId);
    setLookupTarget(null);
  };

  const closeLookup = () => setLookupTarget(null);

  return {
    lookupTarget,
    updateItem,
    addItem,
    removeItem,
    openLookup,
    selectProduct,
    saveProduct,
    selectStuffId,
    closeLookup,
  };
}
