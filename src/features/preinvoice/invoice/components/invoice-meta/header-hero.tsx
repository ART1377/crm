'use client';

import { FileText } from 'lucide-react';

import { MetaPreviewBox } from './meta-preview-box';

interface HeaderHeroProps {
  invoiceNumber: string;
  issueDate: string;
  color: string;
}

export function HeaderHero({ invoiceNumber, issueDate, color }: HeaderHeroProps) {
  return (
    <div className="invoice-meta-card__hero border-border bg-muted/50 text-foreground relative overflow-hidden rounded-t-xl border-b px-5 py-5 sm:px-6 sm:py-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-0"
      >
        <span className="absolute -top-32 -left-16 size-72 rounded-full border border-white/[0.08]" />
        <span className="absolute -top-24 -left-7 size-52 rounded-full border border-white/[0.08]" />
        <span className="absolute right-[34%] -bottom-28 size-56 rounded-full bg-cyan-400/[0.08] blur-3xl" />
        <span className="absolute -right-8 -bottom-20 size-56 rounded-full bg-sky-300/[0.07] blur-2xl" />
      </div>

      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="border-border bg-background text-foreground flex size-11 shrink-0 items-center justify-center rounded-lg border">
            <FileText size={21} strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground text-[9px] font-semibold tracking-wide">
                DOCUMENT DETAILS
              </span>
              <span className="border-border bg-background text-muted-foreground rounded-md border px-2 py-0.5 text-[9px] font-medium">
                مرحله ۰۱
              </span>
            </div>
            <h2 className="text-foreground text-base font-extrabold tracking-tight sm:text-lg">
              مشخصات پیش‌فاکتور
            </h2>
            <p className="text-muted-foreground mt-1 text-[11px] leading-6 sm:text-xs">
              شماره و تاریخ سند را مشخص کن و رنگ خروجی اکسل را مطابق سلیقه‌ات تنظیم کن.
            </p>
          </div>
        </div>
        <MetaPreviewBox invoiceNumber={invoiceNumber} issueDate={issueDate} color={color} />
      </div>
    </div>
  );
}
