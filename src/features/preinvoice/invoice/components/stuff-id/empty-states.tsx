'use client';

import { Search } from 'lucide-react';

export function InitialEmptyState() {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-5 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
        <Search size={21} />
      </span>
      <p className="mt-3 text-sm font-bold text-slate-700">برای شروع جست‌وجو آماده‌ایم</p>
      <p className="mt-1 max-w-md text-xs leading-6 text-slate-500">
        می‌توانی نام کالا، بخشی از شرح آن یا کد ۱۳ رقمی را وارد کنی.
      </p>
    </div>
  );
}

export function NoResultsState() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center">
      <p className="text-sm font-bold text-slate-700">نتیجه‌ای پیدا نشد</p>
      <p className="mt-1 text-xs leading-6 text-slate-500">
        وضعیت هر سه سرویس در بالای این بخش مشخص است. عبارت کوتاه‌تر یا نام دیگری را امتحان کن.
      </p>
    </div>
  );
}

export function NoFilteredResultsState() {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center">
      <span className="mx-auto flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        <Search size={18} />
      </span>
      <p className="mt-3 text-sm font-bold text-slate-700">
        برای عبارت جست‌وجوشده نتیجه‌ای پیدا نشد
      </p>
      <p className="mt-1 text-xs leading-6 text-slate-500">
        عبارت دیگری را امتحان کن یا فیلترهای منبع و نوع شناسه را پاک کن. این بخش فقط نتایج فعلی را
        بررسی می‌کند.
      </p>
    </div>
  );
}
