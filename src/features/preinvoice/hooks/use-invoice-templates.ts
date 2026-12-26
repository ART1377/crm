'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { PREINVOICE_QUERY_KEY } from '@/lib/query-keys';

import { loadInvoiceTemplates, saveInvoiceTemplates } from '../repositories/template-registry';
import type { SavedInvoiceTemplate } from '../types/preinvoice';

const TEMPLATES_KEY = [PREINVOICE_QUERY_KEY, 'templates'] as const;

export function useInvoiceTemplates() {
  return useQuery({
    queryKey: TEMPLATES_KEY,
    queryFn: loadInvoiceTemplates,
    staleTime: 30 * 1000,
  });
}

export function useSaveInvoiceTemplates() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (templates: SavedInvoiceTemplate[]) => {
      await saveInvoiceTemplates(templates);
      return templates;
    },
    onSuccess: (templates) => {
      queryClient.setQueryData(TEMPLATES_KEY, templates);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'ذخیره الگوها انجام نشد.');
    },
  });
}
