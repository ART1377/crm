'use client';

import { useCallback } from 'react';
import toast from 'react-hot-toast';

import { findDuplicateProduct } from '../repositories/product-registry';
import type { SavedProduct } from '../types/preinvoice';
import { useProducts, useSaveProducts } from './use-products';

export function useInvoiceProductSave() {
  const { data: products = [] } = useProducts();
  const saveProducts = useSaveProducts();

  return useCallback(
    async (candidate: Pick<SavedProduct, 'title' | 'code' | 'unit' | 'kind'>) => {
      const duplicate = findDuplicateProduct(products, candidate);
      if (duplicate) {
        toast.error(`«${duplicate.title}» قبلاً در کاتالوگ وجود دارد.`);
        return;
      }
      if (products.length >= 5000) {
        toast.error('ظرفیت کاتالوگ به ۵۰۰۰ مورد رسیده است.');
        return;
      }
      const now = new Date().toISOString();
      const next = [
        ...products,
        { id: crypto.randomUUID(), ...candidate, createdAt: now, updatedAt: now },
      ];
      try {
        await saveProducts.mutateAsync(next);
        toast.success('کالا یا خدمت در کاتالوگ داخلی ذخیره شد.');
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'ذخیره کالا در کاتالوگ انجام نشد.');
      }
    },
    [products, saveProducts]
  );
}
