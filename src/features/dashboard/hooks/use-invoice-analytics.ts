'use client';

import { useQuery } from '@tanstack/react-query';

import { invoiceAnalyticsService } from '@/features/preinvoice/api/analytics.api';

export function useInvoiceAnalytics() {
  return useQuery({
    queryKey: ['invoice-analytics'],
    queryFn: () => invoiceAnalyticsService.getAnalytics(),
    staleTime: 5 * 60 * 1000,
  });
}
