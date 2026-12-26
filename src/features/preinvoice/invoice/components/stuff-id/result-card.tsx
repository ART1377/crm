'use client';

import { AlertTriangle, ArrowDownToLine } from 'lucide-react';

import { Button } from '@/features/preinvoice/components/ui/button';

import type { StuffIdSearchResult } from '../../../types/stuff-id';
import { formatStuffIdVat } from '../../../utils/stuff-id-utils';
import { ResultSources } from './result-card-sources';

interface ResultCardProps {
  result: StuffIdSearchResult;
  onSelect: (result: StuffIdSearchResult) => void;
}

export function StuffIdResultCard({ result, onSelect }: ResultCardProps) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/[0.025]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm leading-6 font-extrabold text-slate-900">{result.title}</h3>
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

          <ResultSources result={result} formatVat={formatStuffIdVat} />

          {result.hasVatConflict ? (
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-amber-700">
              <AlertTriangle size={13} className="mt-0.5 shrink-0" />
              نرخ ارزش افزوده بین منابع متفاوت است؛ برای تعیین نرخ معتبر به سامانه رسمی مراجعه کن.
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
}
