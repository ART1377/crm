'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { PREINVOICE_QUERY_KEY } from '@/lib/query-keys';

import { loadSavedProducts, saveProducts } from '../repositories/product-registry';
import type { SavedProduct } from '../types/preinvoice';

const PRODUCTS_KEY = [PREINVOICE_QUERY_KEY, 'products'] as const;

export function useProducts() {
  return useQuery({
    queryKey: PRODUCTS_KEY,
    queryFn: loadSavedProducts,
    staleTime: 30 * 1000,
  });
}

export function useSaveProducts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (products: SavedProduct[]) => {
      await saveProducts(products);
      return products;
    },
    onSuccess: (products) => {
      queryClient.setQueryData(PRODUCTS_KEY, products);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'ذخیره کاتالوگ انجام نشد.');
    },
  });
}
