'use client';

import { CalendarDays, FileText } from 'lucide-react';

import { formatJalaliDateDisplay } from '../../../utils/persian-date';

interface MetaPreviewBoxProps {
  invoiceNumber: string;
  issueDate: string;
  color: string;
}

export function MetaPreviewBox({ invoiceNumber, issueDate, color }: MetaPreviewBoxProps) {
  return (
    <div className="border-border bg-background flex min-w-0 items-center gap-3 rounded-lg border px-3.5 py-3 sm:max-w-[290px] sm:min-w-[250px]">
      <span className="bg-muted text-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
        <FileText size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground text-[9px] font-semibold">
            پیش‌نمایش شناسه سند
          </span>
          <span className="text-primary inline-flex items-center gap-1 text-[9px] font-bold">
            <span className="bg-primary size-1.5 rounded-full" />
            زنده
          </span>
        </div>
        <p
          dir="auto"
          className="text-foreground mt-1 truncate text-sm font-extrabold tracking-tight"
        >
          {invoiceNumber.trim() || 'شماره سند وارد نشده'}
        </p>
        <div className="text-muted-foreground mt-1.5 flex min-w-0 items-center gap-1.5 text-[10px]">
          <CalendarDays size={12} className="shrink-0" />
          <span dir="ltr" className="truncate tabular-nums">
            {issueDate ? formatJalaliDateDisplay(issueDate) : 'تاریخ انتخاب نشده'}
          </span>
          <span
            className="border-border mr-auto size-2.5 shrink-0 rounded-full border"
            style={{ backgroundColor: color }}
            title="رنگ انتخاب‌شده قالب"
          />
        </div>
      </div>
    </div>
  );
}
