'use client';

import { Button } from '@/features/preinvoice/components/ui/button';
import { Input } from '@/features/preinvoice/components/ui/input';
import { Select, type SelectOption } from '@/features/preinvoice/components/ui/select';

import type { StuffIdProvider } from '../../../types/stuff-id';

interface FiltersBarProps {
  resultsQuery: string;
  onResultsQueryChange: (value: string) => void;
  selectedProvider: 'all' | StuffIdProvider;
  onProviderChange: (value: 'all' | StuffIdProvider) => void;
  selectedType: string;
  onTypeChange: (value: string) => void;
  sourceFilterOptions: SelectOption[];
  typeFilterOptions: SelectOption[];
  filteredCount: number;
  totalCount: number;
  hasActiveFilter: boolean;
  onReset: () => void;
}

const fmt = (n: number) => new Intl.NumberFormat('fa-IR').format(n);

export function FiltersBar(props: FiltersBarProps) {
  const {
    resultsQuery,
    onResultsQueryChange,
    selectedProvider,
    onProviderChange,
    selectedType,
    onTypeChange,
    sourceFilterOptions,
    typeFilterOptions,
    filteredCount,
    totalCount,
    hasActiveFilter,
    onReset,
  } = props;

  return (
    <div className="-mx-1 space-y-3 rounded-xl border border-slate-200 bg-white p-3 sm:mx-0">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1.5fr)_minmax(190px,1fr)_minmax(190px,1fr)]">
        <div className="min-w-0 space-y-1">
          <label
            className="block text-[11px] font-bold text-slate-600"
            htmlFor="stuff-id-local-filter"
          >
            جست‌وجو بین نتایج دریافت‌شده
          </label>
          <Input
            id="stuff-id-local-filter"
            value={resultsQuery}
            onChange={(e) => onResultsQueryChange(e.target.value)}
            placeholder="نام کالا، شناسه یا منبع..."
            dir="auto"
            maxLength={100}
            clearable
            autoComplete="off"
          />
        </div>
        <div className="min-w-0 space-y-1">
          <label className="block text-[11px] font-bold text-slate-600">فیلتر منبع</label>
          <Select
            value={selectedProvider}
            options={sourceFilterOptions}
            onChange={(v) => onProviderChange(v as 'all' | StuffIdProvider)}
            ariaLabel="فیلتر نتایج بر اساس سایت منبع"
          />
        </div>
        <div className="min-w-0 space-y-1">
          <label className="block text-[11px] font-bold text-slate-600">نوع شناسه</label>
          <Select
            value={selectedType}
            options={typeFilterOptions}
            onChange={onTypeChange}
            ariaLabel="فیلتر نتایج بر اساس نوع شناسه"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
        <p className="text-[11px] font-semibold text-slate-500" aria-live="polite">
          نمایش {fmt(filteredCount)} از {fmt(totalCount)} نتیجه دریافت‌شده
        </p>
        {hasActiveFilter ? (
          <Button type="button" size="sm" variant="ghost" onClick={onReset}>
            پاک کردن فیلترها
          </Button>
        ) : null}
      </div>
      <p className="text-[11px] leading-5 text-slate-400">
        این جست‌وجو و فیلترها فقط روی نتایج فعلی اعمال می‌شوند و هیچ درخواست تازه‌ای به سایت‌ها
        ارسال نمی‌کنند. برای دریافت اطلاعات تازه، از جست‌وجوی بالای مدال استفاده کن.
      </p>
    </div>
  );
}
