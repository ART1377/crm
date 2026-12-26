'use client';

import { useQuery } from '@tanstack/react-query';

import type { Lead } from '@/features/leads/types/leads-types';
import { LEADS_QUERY_KEY } from '@/lib/query-keys';

async function loadAllCrmLeads(): Promise<Lead[]> {
  // Deterministic ordering prevents records sharing createdAt from drifting
  // across paginated responses.
  const leadsById = new Map<string, Lead>();
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await fetch(
      `/api/leads?page=${page}&limit=1000&sortBy=createdAt&sortOrder=desc&stablePagination=1`,
      { cache: 'no-store' }
    );
    if (!response.ok) throw new Error('فهرست سرنخ‌های CRM دریافت نشد.');
    const result = (await response.json()) as { leads?: Lead[]; hasMore?: boolean };
    for (const lead of result.leads ?? []) {
      if (lead?.id) leadsById.set(lead.id, lead);
    }
    hasMore = Boolean(result.hasMore);
    page += 1;
    if (page > 100) throw new Error('تعداد صفحات سرنخ‌ها از حد مجاز بیشتر است.');
  }

  return Array.from(leadsById.values());
}

export function useCrmLeads() {
  return useQuery({
    queryKey: [LEADS_QUERY_KEY, 'for-picker'],
    queryFn: loadAllCrmLeads,
    staleTime: 60 * 1000,
  });
}
