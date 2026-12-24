'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type StringFilters = Record<string, string>;

/** Keeps page filters in the query string and restores them on refresh/back-forward. */
export function useUrlSyncedFilters<T extends StringFilters>(
  defaults: T,
  prefix = '',
  initialFilters: T = defaults
) {
  const defaultsRef = useRef(defaults);
  const initialFiltersRef = useRef(initialFilters);
  const [filters, setFilters] = useState<T>({ ...initialFilters });
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const readFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const next = { ...initialFiltersRef.current };
      for (const key of Object.keys(defaultsRef.current)) {
        const queryKey = prefix ? `${prefix}${key}` : key;
        const value = params.get(queryKey);
        if (value !== null) next[key as keyof T] = value as T[keyof T];
      }
      setFilters(next);
      setInitialized(true);
    };

    readFromUrl();
    window.addEventListener('popstate', readFromUrl);
    return () => window.removeEventListener('popstate', readFromUrl);
  }, [prefix]);

  useEffect(() => {
    if (!initialized) return;
    const url = new URL(window.location.href);
    for (const key of Object.keys(defaultsRef.current)) {
      const queryKey = prefix ? `${prefix}${key}` : key;
      const value = filters[key] ?? '';
      if (value && value !== defaultsRef.current[key]) url.searchParams.set(queryKey, value);
      else url.searchParams.delete(queryKey);
    }
    window.history.replaceState(
      window.history.state,
      '',
      `${url.pathname}${url.search}${url.hash}`
    );
  }, [filters, initialized, prefix]);

  const setFilter = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => setFilters({ ...defaultsRef.current }), []);

  return { filters, setFilter, setFilters, resetFilters, initialized } as const;
}
