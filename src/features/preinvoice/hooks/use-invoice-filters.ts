'use client';

import { useEffect, useMemo } from 'react';

import { normalizeSearchText } from '@/features/preinvoice/repositories/company-registry';
import type { SavedInvoice } from '@/features/preinvoice/types/preinvoice';
import { calculateInvoiceTotals } from '@/features/preinvoice/utils/calculations';
import { parseJalaliDate } from '@/features/preinvoice/utils/persian-date';

import { useUrlSyncedFilters } from './use-url-synced-filters';

export const DEFAULT_FILTERS = {
  q: '',
  customer: '',
  number: '',
  seller: '',
  buyer: '',
  nationalId: '',
  from: '',
  to: '',
  sort: 'updated-desc',
  advanced: '',
};

export function buildFilterOptions(values: string[]) {
  const unique = new Map<string, string>();
  values.forEach((value) => {
    const clean = value.trim();
    const key = normalizeSearchText(clean);
    if (clean && key && !unique.has(key)) unique.set(key, clean);
  });

  return Array.from(unique.values())
    .sort((a, b) => a.localeCompare(b, 'fa'))
    .map((label) => ({ value: encodeURIComponent(label), label }));
}

export function buildNationalIdOptions(invoices: SavedInvoice[]) {
  const ids = new Map<string, Set<string>>();
  invoices.forEach((invoice) => {
    const parties = [invoice.draft.seller, invoice.draft.buyer];
    parties.forEach((party) => {
      const id = (party.nationalId || '').trim();
      if (!id) return;
      if (!ids.has(id)) ids.set(id, new Set());
      if (party.name?.trim()) ids.get(id)?.add(party.name.trim());
    });
  });

  return Array.from(ids.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'fa'))
    .map(([id, names]) => ({
      value: encodeURIComponent(id),
      label: names.size ? `${id} · ${Array.from(names).join(' / ')}` : id,
    }));
}

export function getMultiSelectValues(value: string) {
  return value
    .split(',')
    .filter(Boolean)
    .map((item) => {
      try {
        const decoded = decodeURIComponent(item);
        return encodeURIComponent(decoded) === item ? item : encodeURIComponent(item);
      } catch {
        return encodeURIComponent(item);
      }
    });
}

export function decodeFilterValues(value: string) {
  return value
    .split(',')
    .filter(Boolean)
    .map((item) => {
      try {
        return normalizeSearchText(decodeURIComponent(item));
      } catch {
        return normalizeSearchText(item);
      }
    })
    .filter(Boolean);
}

export function matchesMultiFilter(value: string | null | undefined, filter: string) {
  const selected = decodeFilterValues(filter);
  if (!selected.length) return true;
  const candidate = normalizeSearchText(value || '');
  return selected.some((item) => candidate === item || candidate.includes(item));
}

export function useInvoiceFilters(invoices: SavedInvoice[]) {
  const { filters, setFilter, resetFilters, initialized } = useUrlSyncedFilters(DEFAULT_FILTERS);
  const advancedOpen = filters.advanced === '1';

  const advancedFilterOptions = useMemo(
    () => ({
      customers: buildFilterOptions(invoices.map((invoice) => invoice.customerName)),
      numbers: buildFilterOptions(invoices.map((invoice) => invoice.draft.invoiceNumber)),
      sellers: buildFilterOptions(invoices.map((invoice) => invoice.draft.seller.name)),
      buyers: buildFilterOptions(invoices.map((invoice) => invoice.draft.buyer.name)),
      nationalIds: buildNationalIdOptions(invoices),
    }),
    [invoices]
  );

  const fromDate = useMemo(() => parseJalaliDate(filters.from), [filters.from]);
  const toDate = useMemo(() => parseJalaliDate(filters.to), [filters.to]);

  // Keep the date interval valid, including when filters are restored from the URL.
  useEffect(() => {
    if (!initialized || !fromDate || !toDate || toDate >= fromDate) return;
    setFilter('to', filters.from);
  }, [filters.from, fromDate, initialized, setFilter, toDate]);

  const handleFromDateChange = (value: string) => {
    setFilter('from', value);
    if (!value) return;
    const nextFrom = parseJalaliDate(value);
    const currentTo = parseJalaliDate(filters.to);
    if (nextFrom && currentTo && currentTo < nextFrom) setFilter('to', value);
  };

  const handleToDateChange = (value: string) => {
    if (value && filters.from) {
      const currentFrom = parseJalaliDate(filters.from);
      const nextTo = parseJalaliDate(value);
      if (currentFrom && nextTo && nextTo < currentFrom) {
        setFilter('to', filters.from);
        return;
      }
    }
    setFilter('to', value);
  };

  const resetAdvancedFilters = () => {
    resetFilters();
    // Keep the advanced panel open after clearing its values, matching the CRM filter panel behavior.
    setFilter('advanced', '1');
  };

  const setSort = (value: string) => setFilter('sort', value);

  const filteredInvoices = useMemo(() => {
    const generalQuery = normalizeSearchText(filters.q.trim());
    const customerFilter = filters.customer;
    const numberFilter = filters.number;
    const sellerFilter = filters.seller;
    const buyerFilter = filters.buyer;
    const nationalIdFilter = filters.nationalId;

    return invoices
      .filter((invoice) => {
        const searchable = [
          invoice.customerName,
          invoice.draft.invoiceNumber,
          invoice.draft.issueDate,
          invoice.draft.seller.name,
          invoice.draft.seller.nationalId,
          invoice.draft.buyer.name,
          invoice.draft.buyer.nationalId,
        ];
        return (
          !generalQuery ||
          searchable.some((value) => normalizeSearchText(value).includes(generalQuery))
        );
      })
      .filter((invoice) => matchesMultiFilter(invoice.customerName, customerFilter))
      .filter((invoice) => matchesMultiFilter(invoice.draft.invoiceNumber, numberFilter))
      .filter((invoice) => matchesMultiFilter(invoice.draft.seller.name, sellerFilter))
      .filter((invoice) => matchesMultiFilter(invoice.draft.buyer.name, buyerFilter))
      .filter(
        (invoice) =>
          !decodeFilterValues(nationalIdFilter).length ||
          [invoice.draft.seller.nationalId, invoice.draft.buyer.nationalId].some((value) =>
            matchesMultiFilter(value, nationalIdFilter)
          )
      )
      .filter(
        (invoice) =>
          !filters.from ||
          normalizeSearchText(invoice.draft.issueDate) >= normalizeSearchText(filters.from)
      )
      .filter(
        (invoice) =>
          !filters.to ||
          normalizeSearchText(invoice.draft.issueDate) <= normalizeSearchText(filters.to)
      )
      .sort((a, b) => {
        if (filters.sort === 'created-asc') return a.createdAt.localeCompare(b.createdAt);
        if (filters.sort === 'created-desc') return b.createdAt.localeCompare(a.createdAt);
        if (filters.sort === 'total-desc')
          return calculateInvoiceTotals(b.draft).total - calculateInvoiceTotals(a.draft).total;
        if (filters.sort === 'total-asc')
          return calculateInvoiceTotals(a.draft).total - calculateInvoiceTotals(b.draft).total;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [filters, invoices]);

  const totalSum = useMemo(
    () =>
      filteredInvoices.reduce(
        (sum, invoice) => sum + calculateInvoiceTotals(invoice.draft).total,
        0
      ),
    [filteredInvoices]
  );

  return {
    filters,
    setFilter,
    advancedOpen,
    advancedFilterOptions,
    filteredInvoices,
    totalSum,
    handleFromDateChange,
    handleToDateChange,
    resetAdvancedFilters,
    setSort,
  };
}
