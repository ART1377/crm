'use client';

import type { StuffIdSearchResult } from '../../../types/stuff-id';

const PROVIDER_URLS: Record<string, string> = {
  kariyahesab: 'https://kariyahesab.com/stuffid-tax-gov',
  thdorsan: 'https://thdorsan.com/دریافت-شناسه-کالا-و-خدمات-سامانه-مودیان',
  tadvinhesab: 'https://tadvinhesab.com/stuffid/',
};

interface ResultSourcesProps {
  result: StuffIdSearchResult;
  formatVat: (value: number | null) => string;
}

export function ResultSources({ result, formatVat }: ResultSourcesProps) {
  const uniqueProviderSources = Array.from(
    new Map(result.sources.map((s) => [s.provider, s] as const)).values()
  );
  const distinctSources = Array.from(
    new Map(
      result.sources.map(
        (s) =>
          [
            [s.provider, s.title, s.vatRate, s.type, s.taxable, s.expired, s.superseded].join('|'),
            s,
          ] as const
      )
    ).values()
  );
  const thdorsanSources = distinctSources.filter((s) => s.provider === 'thdorsan');
  const otherSources = distinctSources.filter((s) => s.provider !== 'thdorsan');

  return (
    <>
      {thdorsanSources.length > 0 ? (
        <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50/60 px-3 py-2 text-xs text-teal-950">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-bold">درسان</span>
            <span className="text-teal-700">· منبع ترجیحی</span>
          </div>
          {thdorsanSources.map((s) => (
            <p
              key={[
                s.title,
                s.vatRate ?? 'unknown',
                s.type,
                s.taxable,
                s.expired,
                s.superseded,
              ].join('::')}
              className="mt-1 leading-5"
            >
              {s.title} · ارزش افزوده: {formatVat(s.vatRate)}
              {s.type ? ` · ${s.type}` : ''}
              {s.taxable ? ` · ${s.taxable}` : ''}
            </p>
          ))}
        </div>
      ) : null}

      {result.hasTitleConflict ? (
        <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800">
          <span className="font-bold">اختلاف عنوان در منابع:</span>{' '}
          {[...new Set(result.sources.map((s) => s.title))].join(' / ')}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {uniqueProviderSources.map((source) => (
          <a
            key={`${result.code}-${source.provider}`}
            href={PROVIDER_URLS[source.provider]}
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
        ))}
      </div>

      <div className="mt-2 space-y-1 text-[11px] text-slate-500">
        {otherSources.map((s) => (
          <p
            key={[
              result.code,
              s.provider,
              s.title,
              s.vatRate ?? 'unknown',
              s.type,
              s.taxable,
              s.expired,
              s.superseded,
            ].join('::')}
          >
            {s.providerLabel}: ارزش افزوده {formatVat(s.vatRate)}
            {s.type ? ` · ${s.type}` : ''}
            {s.taxable ? ` · ${s.taxable}` : ''}
          </p>
        ))}
      </div>
    </>
  );
}
