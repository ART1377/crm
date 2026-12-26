'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { PREINVOICE_QUERY_KEY } from '@/lib/query-keys';

import { loadSavedCompanies, saveCompanies } from '../repositories/company-registry';
import type { SavedCompany } from '../types/preinvoice';

const COMPANIES_KEY = [PREINVOICE_QUERY_KEY, 'companies'] as const;

export function useCompanies() {
  return useQuery({
    queryKey: COMPANIES_KEY,
    queryFn: loadSavedCompanies, // does dedup + localStorage backup
    staleTime: 30 * 1000,
  });
}

export function useSaveCompanies() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (companies: SavedCompany[]) => {
      await saveCompanies(companies);
      return companies;
    },
    onSuccess: (companies) => {
      queryClient.setQueryData(COMPANIES_KEY, companies);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'ذخیره شرکت‌ها انجام نشد.');
    },
  });
}
