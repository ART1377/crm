'use client';

import { type FormEvent } from 'react';

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

import { Button } from '@/features/preinvoice/components/ui/button';
import { Input } from '@/features/preinvoice/components/ui/input';
import { useStuffIdFilters } from '@/features/preinvoice/hooks/use-stuff-id-filters';
import { useStuffIdSearch } from '@/features/preinvoice/hooks/use-stuff-id-search';
import type { StuffIdSearchResult } from '@/features/preinvoice/types/stuff-id';

import { ExternalLink, LoaderCircle, Search, X } from 'lucide-react';

import { InitialEmptyState, NoFilteredResultsState, NoResultsState } from './stuff-id/empty-states';
import { FiltersBar } from './stuff-id/filters-bar';
import { ProviderChips } from './stuff-id/provider-chips';
import { StuffIdResultCard } from './stuff-id/result-card';

interface StuffIdLookupDialogProps {
  initialQuery: string;
  onClose: () => void;
  onSelect: (result: StuffIdSearchResult) => void;
}

export function StuffIdLookupDialog({ initialQuery, onClose, onSelect }: StuffIdLookupDialogProps) {
  const search = useStuffIdSearch(initialQuery);
  const filters = useStuffIdFilters(search.response);

  const submit = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    void search.runSearch(search.query);
  };

  const handleProviderChange = (
    value: 'all' | NonNullable<StuffIdSearchResult['sources'][number]['provider']>
  ) => {
    filters.setSelectedProvider(value);
    filters.setSelectedType('all');
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !search.loading) onClose();
      }}
    >
      <DialogContent
        dir="rtl"
        showCloseButton={false}
        onEscapeKeyDown={(e) => {
          if (search.loading) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (search.loading) e.preventDefault();
        }}
        className="bg-card flex h-[calc(100dvh-1.5rem)] max-h-[860px] w-full flex-col overflow-hidden overscroll-contain rounded-xl border p-0 shadow-2xl outline-none sm:h-[calc(100dvh-2.5rem)] sm:max-w-3xl! md:max-w-3xl!"
      >
        <div className="crm-preinvoice-portal flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
          <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-4 py-4 sm:px-6">
            <div className="min-w-0">
              <DialogTitle className="text-base font-extrabold text-slate-900 sm:text-lg">
                جست‌وجوی شناسه کالا و خدمات
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs leading-6 text-slate-500">
                نام کالا یا شناسه ۱۳ رقمی را وارد کن؛ جست‌وجو هم‌زمان در سه منبع انجام می‌شود.
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={search.loading}
              aria-label="بستن پنجره"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
            >
              <X size={18} />
            </button>
          </header>

          <div className="space-y-3 border-b border-slate-100 px-4 py-4 sm:px-6">
            <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
              <div className="min-w-0 flex-1">
                <Input
                  value={search.query}
                  onChange={(e) => search.setQuery(e.target.value)}
                  placeholder="مثلاً پنل LED سقفی یا 2720000118892"
                  dir="auto"
                  maxLength={100}
                  clearable
                  disabled={search.loading}
                />
              </div>
              <Button
                type="submit"
                disabled={search.loading || search.query.trim().length < 2}
                className="h-8 min-h-8 shrink-0 px-3 text-xs sm:min-w-[124px]"
              >
                {search.loading ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Search size={16} />
                )}
                جست‌وجو در سه منبع
              </Button>
            </form>
            {search.response ? <ProviderChips providers={search.response.providers} /> : null}
          </div>

          <div className="min-h-0 flex-1 touch-pan-y space-y-3 overflow-y-auto overscroll-contain bg-slate-50/70 p-3 sm:p-5">
            {!search.response && !search.loading ? <InitialEmptyState /> : null}
            {search.response ? (
              <FiltersBar
                resultsQuery={filters.resultsQuery}
                onResultsQueryChange={filters.setResultsQuery}
                selectedProvider={filters.selectedProvider}
                onProviderChange={handleProviderChange}
                selectedType={filters.selectedType}
                onTypeChange={filters.setSelectedType}
                sourceFilterOptions={filters.sourceFilterOptions}
                typeFilterOptions={filters.typeFilterOptions}
                filteredCount={filters.results.length}
                totalCount={filters.allResults.length}
                hasActiveFilter={filters.hasActiveFilter}
                onReset={filters.resetFilters}
              />
            ) : null}
            {search.response && search.response.results.length === 0 ? <NoResultsState /> : null}
            {search.response &&
            search.response.results.length > 0 &&
            filters.results.length === 0 ? (
              <NoFilteredResultsState />
            ) : null}
            {filters.results.map((result) => (
              <StuffIdResultCard key={result.code} result={result} onSelect={onSelect} />
            ))}
          </div>

          <footer className="flex flex-col gap-2 border-t border-slate-100 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="max-w-xl text-[11px] leading-6 text-slate-500">
              {search.response?.warning ??
                'این سه سایت منابع واسط هستند و ممکن است اطلاعات یا نرخ مالیات متفاوتی ارائه دهند. نرخ مالیات فاکتور با انتخاب شناسه تغییر نمی‌کند.'}
            </p>
            <a
              href="https://stuffid.tax.gov.ir"
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-sky-700 hover:text-sky-900"
            >
              بررسی در سامانه رسمی <ExternalLink size={12} />
            </a>
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  );
}
