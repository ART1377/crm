'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import toast from 'react-hot-toast';

import type { StuffIdSearchResponse } from '../types/stuff-id';

export function useStuffIdSearch(initialQuery: string) {
  const [query, setQuery] = useState(initialQuery);
  const [response, setResponse] = useState<StuffIdSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const controllerRef = useRef<AbortController | null>(null);
  const sequenceRef = useRef(0);

  const runSearch = useCallback(async (rawQuery: string) => {
    const cleanQuery = rawQuery.trim();
    if (cleanQuery.length < 2) {
      toast.error('برای جست‌وجو حداقل دو نویسه وارد کن.');
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const sequence = ++sequenceRef.current;
    setLoading(true);
    const toastId = toast.loading('در حال جست‌وجوی تازه در سه منبع شناسه کالا...');

    try {
      const url = new URL('/api/pre-invoices/stuffid/search', window.location.origin);
      url.searchParams.set('q', cleanQuery);
      url.searchParams.set('fresh', '1');
      const result = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      const payload = (await result.json()) as StuffIdSearchResponse | { error?: string };
      if (!result.ok) {
        throw new Error(
          'error' in payload && payload.error ? payload.error : 'جست‌وجوی شناسه کالا ناموفق بود.'
        );
      }
      if (sequence !== sequenceRef.current) return;

      const data = payload as StuffIdSearchResponse;
      setResponse(data);
      setQuery(cleanQuery);
      toast.success(
        `${new Intl.NumberFormat('fa-IR').format(data.results.length)} شناسه از منابع دریافت شد.`,
        { id: toastId }
      );
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        toast.dismiss(toastId);
        return;
      }
      if (sequence !== sequenceRef.current) return;
      const message =
        error instanceof Error ? error.message : 'ارتباط با سرویس‌های جست‌وجو برقرار نشد.';
      toast.error(message, { id: toastId });
    } finally {
      if (sequence === sequenceRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => () => controllerRef.current?.abort(), []);

  return { query, setQuery, response, loading, runSearch };
}
