'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { PREINVOICE_QUERY_KEY } from '@/lib/query-keys';

import { loadSavedUnits, saveUnits } from '../repositories/unit-registry';
import type { SavedUnit } from '../types/preinvoice';

const UNITS_KEY = [PREINVOICE_QUERY_KEY, 'units'] as const;

export function useUnits() {
  return useQuery({
    queryKey: UNITS_KEY,
    queryFn: loadSavedUnits,
    staleTime: 30 * 1000,
  });
}

export function useSaveUnits() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (units: SavedUnit[]) => {
      await saveUnits(units);
      return units;
    },
    onSuccess: (units) => {
      queryClient.setQueryData(UNITS_KEY, units);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'ذخیره واحدها انجام نشد.');
    },
  });
}
