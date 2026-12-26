'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import type { SelectOption } from '../components/ui/select';
import type {
  StuffIdProvider,
  StuffIdSearchResponse,
  StuffIdSearchResult,
} from '../types/stuff-id';
import { normalizeStuffIdSearchText as norm } from '../utils/stuff-id-utils';

export function useStuffIdFilters(response: StuffIdSearchResponse | null) {
  const [resultsQuery, setResultsQuery] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<'all' | StuffIdProvider>('all');
  const [selectedType, setSelectedType] = useState('all');

  // Reset filters when a NEW response arrives (different reference).
  const lastResponseRef = useRef<StuffIdSearchResponse | null>(null);
  useEffect(() => {
    if (response && response !== lastResponseRef.current) {
      lastResponseRef.current = response;
      setResultsQuery('');
      setSelectedProvider('all');
      setSelectedType('all');
    }
  }, [response]);

  const allResults = response?.results ?? [];

  const sourceFilterOptions = useMemo<SelectOption[]>(() => {
    const providerMap = new Map<StuffIdProvider, { label: string; count: number }>();
    for (const result of allResults) {
      for (const provider of new Set(result.sources.map((s) => s.provider))) {
        const source = result.sources.find((item) => item.provider === provider);
        const current = providerMap.get(provider);
        providerMap.set(provider, {
          label: source?.providerLabel ?? provider,
          count: (current?.count ?? 0) + 1,
        });
      }
    }
    return [
      { value: 'all', label: 'همه منابع' },
      ...Array.from(providerMap.entries()).map(([provider, item]) => ({
        value: provider,
        label: `${item.label} (${new Intl.NumberFormat('fa-IR').format(item.count)})`,
      })),
    ];
  }, [allResults]);

  const typeFilterOptions = useMemo<SelectOption[]>(() => {
    const types = Array.from(
      new Set(
        allResults.flatMap((r) =>
          r.sources
            .filter((s) => selectedProvider === 'all' || s.provider === selectedProvider)
            .map((s) => s.type.trim())
            .filter(Boolean)
        )
      )
    ).sort((a, b) => a.localeCompare(b, 'fa'));
    return [
      { value: 'all', label: 'همه انواع شناسه' },
      ...types.map((t) => ({ value: t, label: t })),
    ];
  }, [allResults, selectedProvider]);

  const results = useMemo<StuffIdSearchResult[]>(() => {
    const q = norm(resultsQuery);
    return allResults.flatMap((result) => {
      const visible = result.sources.filter((s) => {
        const providerMatch = selectedProvider === 'all' || s.provider === selectedProvider;
        const typeMatch = selectedType === 'all' || s.type === selectedType;
        return providerMatch && typeMatch;
      });
      if (visible.length === 0) return [];

      if (q) {
        const text = norm(
          [
            result.code,
            ...visible.flatMap((s) => [
              s.title,
              s.providerLabel,
              s.kind,
              s.type,
              s.taxable,
              s.vatRate === null ? '' : String(s.vatRate),
            ]),
          ].join(' ')
        );
        if (!text.includes(q)) return [];
      }

      const titles = new Set(visible.map((s) => norm(s.title)));
      const vatRates = new Set(visible.flatMap((s) => (s.vatRate === null ? [] : [s.vatRate])));
      const preferred = visible[0];
      return [
        {
          ...result,
          title: preferred?.title ?? result.title,
          kind: preferred?.kind ?? result.kind,
          type: preferred?.type ?? result.type,
          sources: visible,
          hasTitleConflict: titles.size > 1,
          hasVatConflict: vatRates.size > 1,
          isExpired: visible.some((s) => s.expired === true),
          isSuperseded: visible.some((s) => s.superseded === true),
        },
      ];
    });
  }, [allResults, resultsQuery, selectedProvider, selectedType]);

  const resetFilters = () => {
    setResultsQuery('');
    setSelectedProvider('all');
    setSelectedType('all');
  };

  const hasActiveFilter =
    resultsQuery !== '' || selectedProvider !== 'all' || selectedType !== 'all';

  return {
    resultsQuery,
    setResultsQuery,
    selectedProvider,
    setSelectedProvider,
    selectedType,
    setSelectedType,
    sourceFilterOptions,
    typeFilterOptions,
    results,
    allResults,
    resetFilters,
    hasActiveFilter,
  };
}
