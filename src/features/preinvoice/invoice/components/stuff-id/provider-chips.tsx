'use client';

import { Check } from 'lucide-react';

import type { StuffIdSearchResponse } from '../../../types/stuff-id';
import { stuffIdProviderStatusLabel } from '../../../utils/stuff-id-utils';

interface ProviderChipsProps {
  providers: StuffIdSearchResponse['providers'];
}

const chipClass = (status: string) =>
  status === 'success'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : status === 'empty'
      ? 'border-slate-200 bg-slate-50 text-slate-500'
      : 'border-amber-200 bg-amber-50 text-amber-700';

export function ProviderChips({ providers }: ProviderChipsProps) {
  const errors = providers.filter((p) => p.status === 'error');

  return (
    <div className="space-y-2" aria-live="polite">
      <div className="flex flex-wrap gap-2">
        {providers.map((p) => (
          <span
            key={p.provider}
            title={p.message}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${chipClass(p.status)}`}
          >
            {p.status === 'success' ? <Check size={12} /> : null}
            {p.providerLabel}: {stuffIdProviderStatusLabel(p.status)}
          </span>
        ))}
      </div>
      {errors.length > 0 ? (
        <details className="rounded-lg border border-amber-100 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-800">
          <summary className="cursor-pointer font-bold">جزئیات اتصال به منابع</summary>
          <div className="mt-2 space-y-1 leading-5">
            {errors.map((p) => (
              <p key={p.provider}>
                {p.providerLabel}: {p.message}
              </p>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}
