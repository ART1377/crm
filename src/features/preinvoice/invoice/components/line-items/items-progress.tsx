'use client';

import { MAX_VISIBLE_ITEMS } from '../../../constants/defaults';

interface ItemsProgressProps {
  count: number;
}

export function ItemsProgress({ count }: ItemsProgressProps) {
  const percent = (count / MAX_VISIBLE_ITEMS) * 100;
  return (
    <div className="items-progress">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] font-bold text-slate-600">پیشرفت تکمیل اقلام</span>
        <span className="text-[10px] font-extrabold text-slate-700 tabular-nums">
          {count.toLocaleString('fa-IR')} از {MAX_VISIBLE_ITEMS.toLocaleString('fa-IR')}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-l from-sky-700 to-cyan-500 transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
