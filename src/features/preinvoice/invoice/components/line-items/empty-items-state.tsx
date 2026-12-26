'use client';

import { Plus } from 'lucide-react';

import { MAX_VISIBLE_ITEMS } from '../../../constants/defaults';

interface EmptyItemsStateProps {
  onAdd: () => void;
  count: number;
}

export function EmptyItemsState({ onAdd, count }: EmptyItemsStateProps) {
  return (
    <div className="empty-items-state rounded-2xl border border-dashed border-slate-300 px-5 py-10 text-center">
      <button
        type="button"
        onClick={onAdd}
        disabled={count >= MAX_VISIBLE_ITEMS}
        aria-label="افزودن اولین قلم کالا یا خدمت"
        className="mx-auto flex size-11 cursor-pointer items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm transition hover:bg-slate-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus size={19} />
      </button>
      <p className="mt-3 text-sm font-bold text-slate-700">هنوز قلمی اضافه نشده است</p>
      <p className="mt-1 text-xs leading-6 text-slate-400">
        برای شروع، کالا یا خدمت موردنظر را به پیش‌فاکتور اضافه کن.
      </p>
    </div>
  );
}
