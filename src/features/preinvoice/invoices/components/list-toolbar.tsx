'use client';

import { Search } from 'lucide-react';

import { Input } from '@/features/preinvoice/components/ui/input';

interface ListToolbarProps {
  count: number;
  search: string;
  onSearchChange: (value: string) => void;
}

export function ListToolbar({ count, search, onSearchChange }: ListToolbarProps) {
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">فهرست الگوها</h2>
          <p className="mt-1 text-xs text-slate-400">
            شماره و تاریخ پیش‌فاکتور هنگام استفاده از الگو حفظ می‌شوند.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600">
          {count.toLocaleString('fa-IR')} الگو
        </span>
      </div>

      <div className="relative mb-4 max-w-lg">
        <Search
          size={16}
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-slate-400"
        />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="جست‌وجوی نام الگو..."
          className="pr-10"
        />
      </div>
    </>
  );
}
