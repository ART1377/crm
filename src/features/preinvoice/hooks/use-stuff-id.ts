'use client';

import { useMutation } from '@tanstack/react-query';

import type { StuffIdSearchResponse } from '../types/stuff-id';

export function useStuffIdSearch() {
  return useMutation({
    mutationFn: async (query: string): Promise<StuffIdSearchResponse> => {
      const url = new URL('/api/pre-invoices/stuffid/search', window.location.origin);
      url.searchParams.set('q', query);
      url.searchParams.set('fresh', '1');
      const response = await fetch(url, { method: 'GET', cache: 'no-store' });
      const body = (await response.json()) as StuffIdSearchResponse | { error?: string };
      if (!response.ok) {
        throw new Error(
          'error' in body && body.error ? body.error : 'جست‌وجوی شناسه کالا ناموفق بود.'
        );
      }
      return body as StuffIdSearchResponse;
    },
  });
}
