'use client';

import Link from 'next/link';

export function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 px-5 py-12 text-center">
      <p className="text-sm font-bold text-slate-700">هنوز الگویی ذخیره نشده است</p>
      <p className="mt-2 text-xs leading-6 text-slate-400">
        به صفحه صدور برو، اطلاعات و اقلام را آماده کن و گزینه «ذخیره به‌عنوان الگو» را بزن.
      </p>
      <Link
        href="/pre-invoices"
        className="mt-4 inline-flex text-xs font-bold text-sky-700 hover:text-sky-900"
      >
        رفتن به صدور پیش‌فاکتور
      </Link>
    </div>
  );
}
