'use client';

import { CalendarDays } from 'lucide-react';

import { InvoiceDatePicker } from '../invoice-date-picker';

interface DateFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function DateField({ value, onChange }: DateFieldProps) {
  return (
    <div className="border-border bg-muted/40 focus-within:border-ring focus-within:bg-muted rounded-lg border p-3.5 transition-colors sm:p-4">
      <div className="text-muted-foreground mb-2 flex items-center gap-1.5">
        <CalendarDays size={14} />
        <span className="text-[10px] font-bold">زمان صدور</span>
      </div>
      <InvoiceDatePicker value={value} onChange={onChange} />
      <p className="mt-2 text-[9px] leading-5 text-slate-400">تقویم شمسی · تاریخ پیش‌فرض امروز</p>
    </div>
  );
}
