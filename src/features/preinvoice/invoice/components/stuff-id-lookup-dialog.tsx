'use client';

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/features/preinvoice/components/ui/button';
import { Input } from '@/features/preinvoice/components/ui/input';
import { Select, type SelectOption } from '@/features/preinvoice/components/ui/select';
import {
  AlertTriangle,
  ArrowDownToLine,
  Check,
  ExternalLink,
  LoaderCircle,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import type {
  StuffIdProvider,
  StuffIdSearchResponse,
  StuffIdSearchResult,
} from '../../types/stuff-id';

interface StuffIdLookupDialogProps {
  initialQuery: string;
  onClose: () => void;
  onSelect: (result: StuffIdSearchResult) => void;
}

function formatVat(value: number | null): string {
  return value === null
    ? 'نامشخص'
    : `${new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)}٪`;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[\u200c\u200d]/g, ' ')
    .replace(/[\s\u00a0]+/g, ' ')
    .trim()
    .toLocaleLowerCase('fa-IR');
}

function sourceStatusLabel(status: StuffIdSearchResponse['providers'][number]['status']): string {
  if (status === 'success') return 'پاسخ داد';
  if (status === 'empty') return 'بدون نتیجه';
  return 'در دسترس نیست';
}

export function StuffIdLookupDialog({ initialQuery, onClose, onSelect }: StuffIdLookupDialogProps) {
  const [query, setQuery] = useState(initialQuery);
  const [response, setResponse] = useState<StuffIdSearchResponse | null>(null);
  const [resultsQuery, setResultsQuery] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<'all' | StuffIdProvider>('all');
  const [selectedType, setSelectedType] = useState('all');
  const [loading, setLoading] = useState(false);
  const searchControllerRef = useRef<AbortController | null>(null);
  const requestSequenceRef = useRef(0);
  const allResults = response?.results ?? [];

  const sourceFilterOptions = useMemo<SelectOption[]>(() => {
    const providerMap = new Map<StuffIdProvider, { label: string; count: number }>();
    for (const result of allResults) {
      const providersInResult = new Set(result.sources.map((source) => source.provider));
      for (const provider of providersInResult) {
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
        allResults.flatMap((result) =>
          result.sources
            .filter((source) => selectedProvider === 'all' || source.provider === selectedProvider)
            .map((source) => source.type.trim())
            .filter(Boolean)
        )
      )
    ).sort((a, b) => a.localeCompare(b, 'fa'));

    return [
      { value: 'all', label: 'همه انواع شناسه' },
      ...types.map((type) => ({ value: type, label: type })),
    ];
  }, [allResults, selectedProvider]);

  const results = useMemo<StuffIdSearchResult[]>(() => {
    const normalizedQuery = normalizeSearchText(resultsQuery);

    return allResults.flatMap((result) => {
      const visibleSources = result.sources.filter((source) => {
        const providerMatches = selectedProvider === 'all' || source.provider === selectedProvider;
        const typeMatches = selectedType === 'all' || source.type === selectedType;
        return providerMatches && typeMatches;
      });

      if (visibleSources.length === 0) return [];

      if (normalizedQuery) {
        const searchableText = normalizeSearchText(
          [
            result.code,
            ...visibleSources.flatMap((source) => [
              source.title,
              source.providerLabel,
              source.kind,
              source.type,
              source.taxable,
              source.vatRate === null ? '' : String(source.vatRate),
            ]),
          ].join(' ')
        );
        if (!searchableText.includes(normalizedQuery)) return [];
      }

      const titles = new Set(visibleSources.map((source) => normalizeSearchText(source.title)));
      const vatRates = new Set(
        visibleSources.flatMap((source) => (source.vatRate === null ? [] : [source.vatRate]))
      );
      const preferredSource = visibleSources[0];

      return [
        {
          ...result,
          title: preferredSource?.title ?? result.title,
          kind: preferredSource?.kind ?? result.kind,
          type: preferredSource?.type ?? result.type,
          sources: visibleSources,
          hasTitleConflict: titles.size > 1,
          hasVatConflict: vatRates.size > 1,
          isExpired: visibleSources.some((source) => source.expired === true),
          isSuperseded: visibleSources.some((source) => source.superseded === true),
        },
      ];
    });
  }, [allResults, resultsQuery, selectedProvider, selectedType]);

  const runSearch = useCallback(async (rawQuery: string) => {
    const cleanQuery = rawQuery.trim();
    if (cleanQuery.length < 2) {
      toast.error('برای جست‌وجو حداقل دو نویسه وارد کن.');
      return;
    }

    searchControllerRef.current?.abort();
    const controller = new AbortController();
    searchControllerRef.current = controller;
    const requestSequence = ++requestSequenceRef.current;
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
      if (requestSequence !== requestSequenceRef.current) return;

      const data = payload as StuffIdSearchResponse;
      setResponse(data);
      setQuery(cleanQuery);
      setResultsQuery('');
      setSelectedProvider('all');
      setSelectedType('all');
      toast.success(
        `${new Intl.NumberFormat('fa-IR').format(data.results.length)} شناسه از منابع دریافت شد.`,
        { id: toastId }
      );
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        toast.dismiss(toastId);
        return;
      }
      if (requestSequence !== requestSequenceRef.current) return;
      const message =
        error instanceof Error ? error.message : 'ارتباط با سرویس‌های جست‌وجو برقرار نشد.';
      toast.error(message, { id: toastId });
    } finally {
      if (requestSequence === requestSequenceRef.current) setLoading(false);
    }
  }, []);

  const search = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    void runSearch(query);
  };

  useEffect(() => () => searchControllerRef.current?.abort(), []);

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !loading) onClose();
      }}
    >
      <DialogContent
        dir="rtl"
        showCloseButton={false}
        onEscapeKeyDown={(event) => {
          if (loading) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (loading) event.preventDefault();
        }}
        className="bg-card flex h-[calc(100dvh-1.5rem)] max-h-[860px] w-full flex-col overflow-hidden overscroll-contain rounded-xl border p-0 shadow-2xl outline-none sm:h-[calc(100dvh-2.5rem)] sm:max-w-3xl! md:max-w-3xl!"
      >
        <div className="crm-preinvoice-portal flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
          <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-4 py-4 sm:px-6">
            <div className="min-w-0">
              <DialogTitle
                id="stuff-id-lookup-title"
                className="text-base font-extrabold text-slate-900 sm:text-lg"
              >
                جست‌وجوی شناسه کالا و خدمات
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs leading-6 text-slate-500">
                نام کالا یا شناسه ۱۳ رقمی را وارد کن؛ جست‌وجو هم‌زمان در سه منبع انجام می‌شود.
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              aria-label="بستن پنجره"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
            >
              <X size={18} />
            </button>
          </header>

          <div className="space-y-3 border-b border-slate-100 px-4 py-4 sm:px-6">
            <form onSubmit={search} className="flex flex-col gap-2 sm:flex-row">
              <div className="min-w-0 flex-1">
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="مثلاً پنل LED سقفی یا 2720000118892"
                  dir="auto"
                  maxLength={100}
                  clearable
                  disabled={loading}
                />
              </div>
              <Button
                type="submit"
                disabled={loading || query.trim().length < 2}
                className="h-8 min-h-8 shrink-0 px-3 text-xs sm:min-w-[124px]"
              >
                {loading ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Search size={16} />
                )}
                جست‌وجو در سه منبع
              </Button>
            </form>

            {response ? (
              <div className="space-y-2" aria-live="polite">
                <div className="flex flex-wrap gap-2">
                  {response.providers.map((provider) => (
                    <span
                      key={provider.provider}
                      title={provider.message}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                        provider.status === 'success'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : provider.status === 'empty'
                            ? 'border-slate-200 bg-slate-50 text-slate-500'
                            : 'border-amber-200 bg-amber-50 text-amber-700'
                      }`}
                    >
                      {provider.status === 'success' ? <Check size={12} /> : null}
                      {provider.providerLabel}: {sourceStatusLabel(provider.status)}
                    </span>
                  ))}
                </div>
                {response.providers.some((provider) => provider.status === 'error') ? (
                  <details className="rounded-lg border border-amber-100 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-800">
                    <summary className="cursor-pointer font-bold">جزئیات اتصال به منابع</summary>
                    <div className="mt-2 space-y-1 leading-5">
                      {response.providers
                        .filter((provider) => provider.status === 'error')
                        .map((provider) => (
                          <p key={provider.provider}>
                            {provider.providerLabel}: {provider.message}
                          </p>
                        ))}
                    </div>
                  </details>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="min-h-0 flex-1 touch-pan-y space-y-3 overflow-y-auto overscroll-contain bg-slate-50/70 p-3 sm:p-5">
            {!response && !loading ? (
              <div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-5 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
                  <Search size={21} />
                </span>
                <p className="mt-3 text-sm font-bold text-slate-700">برای شروع جست‌وجو آماده‌ایم</p>
                <p className="mt-1 max-w-md text-xs leading-6 text-slate-500">
                  می‌توانی نام کالا، بخشی از شرح آن یا کد ۱۳ رقمی را وارد کنی.
                </p>
              </div>
            ) : null}

            {response ? (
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
                      onChange={(event) => setResultsQuery(event.target.value)}
                      placeholder="نام کالا، شناسه یا منبع..."
                      dir="auto"
                      maxLength={100}
                      clearable
                      aria-label="جست‌وجوی داخلی در نتایج دریافت‌شده"
                      autoComplete="off"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <label className="block text-[11px] font-bold text-slate-600">فیلتر منبع</label>
                    <Select
                      value={selectedProvider}
                      options={sourceFilterOptions}
                      onChange={(value) => {
                        setSelectedProvider(value as 'all' | StuffIdProvider);
                        setSelectedType('all');
                      }}
                      ariaLabel="فیلتر نتایج بر اساس سایت منبع"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <label className="block text-[11px] font-bold text-slate-600">نوع شناسه</label>
                    <Select
                      value={selectedType}
                      options={typeFilterOptions}
                      onChange={setSelectedType}
                      ariaLabel="فیلتر نتایج بر اساس نوع شناسه"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                  <p className="text-[11px] font-semibold text-slate-500" aria-live="polite">
                    نمایش {new Intl.NumberFormat('fa-IR').format(results.length)} از{' '}
                    {new Intl.NumberFormat('fa-IR').format(allResults.length)} نتیجه دریافت‌شده
                  </p>
                  {resultsQuery || selectedProvider !== 'all' || selectedType !== 'all' ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setResultsQuery('');
                        setSelectedProvider('all');
                        setSelectedType('all');
                      }}
                    >
                      پاک کردن فیلترها
                    </Button>
                  ) : null}
                </div>
                <p className="text-[11px] leading-5 text-slate-400">
                  این جست‌وجو و فیلترها فقط روی نتایج فعلی اعمال می‌شوند و هیچ درخواست تازه‌ای به
                  سایت‌ها ارسال نمی‌کنند. برای دریافت اطلاعات تازه، از جست‌وجوی بالای مدال استفاده
                  کن.
                </p>
              </div>
            ) : null}

            {response && response.results.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center">
                <p className="text-sm font-bold text-slate-700">نتیجه‌ای پیدا نشد</p>
                <p className="mt-1 text-xs leading-6 text-slate-500">
                  وضعیت هر سه سرویس در بالای این بخش مشخص است. عبارت کوتاه‌تر یا نام دیگری را امتحان
                  کن.
                </p>
              </div>
            ) : null}

            {response && response.results.length > 0 && results.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center">
                <span className="mx-auto flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <Search size={18} />
                </span>
                <p className="mt-3 text-sm font-bold text-slate-700">
                  برای عبارت جست‌وجوشده نتیجه‌ای پیدا نشد
                </p>
                <p className="mt-1 text-xs leading-6 text-slate-500">
                  عبارت دیگری را امتحان کن یا فیلترهای منبع و نوع شناسه را پاک کن. این بخش فقط نتایج
                  فعلی را بررسی می‌کند.
                </p>
              </div>
            ) : null}

            {results.map((result) => {
              const uniqueProviderSources = Array.from(
                new Map(result.sources.map((source) => [source.provider, source] as const)).values()
              );
              const distinctSourceDetails = Array.from(
                new Map(
                  result.sources.map(
                    (source) =>
                      [
                        [
                          source.provider,
                          source.title,
                          source.vatRate,
                          source.type,
                          source.taxable,
                          source.expired,
                          source.superseded,
                        ].join('|'),
                        source,
                      ] as const
                  )
                ).values()
              );

              const thdorsanSources = distinctSourceDetails.filter(
                (source) => source.provider === 'thdorsan'
              );
              return (
                <article
                  key={result.code}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/[0.025]"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm leading-6 font-extrabold text-slate-900">
                          {result.title}
                        </h3>
                        {result.isExpired ? (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                            منقضی در یکی از منابع
                          </span>
                        ) : null}
                        {result.isSuperseded ? (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                            جایگزین‌شده در یکی از منابع
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>شناسه:</span>
                        <b
                          dir="ltr"
                          className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[12px] tracking-wide text-slate-800"
                        >
                          {result.code}
                        </b>
                        {result.kind ? <span>{result.kind}</span> : null}
                      </div>
                      {thdorsanSources.length > 0 ? (
                        <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50/60 px-3 py-2 text-xs text-teal-950">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-bold">درسان</span>
                            <span className="text-teal-700">· منبع ترجیحی</span>
                          </div>
                          {thdorsanSources.map((source) => (
                            <p
                              key={[
                                source.title,
                                source.vatRate ?? 'unknown',
                                source.type,
                                source.taxable,
                                source.expired,
                                source.superseded,
                              ].join('::')}
                              className="mt-1 leading-5"
                            >
                              {source.title} · ارزش افزوده: {formatVat(source.vatRate)}
                              {source.type ? ` · ${source.type}` : ''}
                              {source.taxable ? ` · ${source.taxable}` : ''}
                            </p>
                          ))}
                        </div>
                      ) : null}
                      {result.hasTitleConflict ? (
                        <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800">
                          <span className="font-bold">اختلاف عنوان در منابع:</span>{' '}
                          {[...new Set(result.sources.map((source) => source.title))].join(' / ')}
                        </div>
                      ) : null}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {uniqueProviderSources.map((source) => {
                          const sourceUrl =
                            source.provider === 'kariyahesab'
                              ? 'https://kariyahesab.com/stuffid-tax-gov'
                              : source.provider === 'thdorsan'
                                ? 'https://thdorsan.com/دریافت-شناسه-کالا-و-خدمات-سامانه-مودیان'
                                : 'https://tadvinhesab.com/stuffid/';
                          return (
                            <a
                              key={`${result.code}-${source.provider}`}
                              href={sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className={
                                source.provider === 'thdorsan'
                                  ? 'rounded-lg border border-teal-200 bg-teal-50 px-2 py-1 text-[11px] font-bold text-teal-800 transition hover:bg-teal-100'
                                  : 'rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-800'
                              }
                            >
                              {source.providerLabel}
                            </a>
                          );
                        })}
                      </div>
                      <div className="mt-2 space-y-1 text-[11px] text-slate-500">
                        {distinctSourceDetails
                          .filter((source) => source.provider !== 'thdorsan')
                          .map((source) => (
                            <p
                              key={[
                                result.code,
                                source.provider,
                                source.title,
                                source.vatRate ?? 'unknown',
                                source.type,
                                source.taxable,
                                source.expired,
                                source.superseded,
                              ].join('::')}
                            >
                              {source.providerLabel}: ارزش افزوده {formatVat(source.vatRate)}
                              {source.type ? ` · ${source.type}` : ''}
                              {source.taxable ? ` · ${source.taxable}` : ''}
                            </p>
                          ))}
                      </div>
                      {result.hasVatConflict ? (
                        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-amber-700">
                          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                          نرخ ارزش افزوده بین منابع متفاوت است؛ برای تعیین نرخ معتبر به سامانه رسمی
                          مراجعه کن.
                        </p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onSelect(result)}
                      className="shrink-0 self-stretch sm:self-start"
                    >
                      <ArrowDownToLine size={15} />
                      انتخاب شناسه
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>

          <footer className="flex flex-col gap-2 border-t border-slate-100 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="max-w-xl text-[11px] leading-6 text-slate-500">
              {response?.warning ??
                'این سه سایت منابع واسط هستند و ممکن است اطلاعات یا نرخ مالیات متفاوتی ارائه دهند. نرخ مالیات فاکتور با انتخاب شناسه تغییر نمی‌کند.'}
            </p>
            <a
              href="https://stuffid.tax.gov.ir"
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-sky-700 hover:text-sky-900"
            >
              بررسی در سامانه رسمی
              <ExternalLink size={12} />
            </a>
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  );
}
