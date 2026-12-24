import { Calculator, CheckCircle2, ReceiptText } from 'lucide-react';
import type { InvoiceTotals } from '../../types/preinvoice';
import { formatRial } from '../../utils/calculations';
import { SectionCard } from './section-card';

interface SummaryCardProps {
  totals: InvoiceTotals;
  itemCount: number;
  amountInWords: string;
}

const rows = [
  { key: 'gross', label: 'جمع مبلغ کالاها و خدمات' },
  { key: 'discount', label: 'جمع تخفیف' },
  { key: 'net', label: 'مبلغ پس از تخفیف' },
  { key: 'tax', label: 'مالیات و عوارض ۱۰٪' },
] as const;

export function SummaryCard({ totals, itemCount, amountInWords }: SummaryCardProps) {
  return (
    <SectionCard
      title="خلاصه محاسبات"
      step="۰۶"
      description="مبالغ، تخفیف و مالیات به‌صورت خودکار به‌روزرسانی می‌شوند."
      icon={<Calculator size={17} />}
      contentClassName="space-y-4"
    >
      <div className="space-y-1">
        {rows.map((row) => (
          <div
            key={row.key}
            className="summary-line flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-xs"
          >
            <span className="text-slate-500">{row.label}</span>
            <span
              className={`shrink-0 font-bold tabular-nums ${row.key === 'discount' ? 'text-rose-600' : 'text-slate-800'}`}
            >
              {row.key === 'discount' && totals.discount > 0 ? '− ' : ''}
              {formatRial(totals[row.key])}
            </span>
          </div>
        ))}
      </div>

      <div className="summary-total border-primary/15 bg-primary text-primary-foreground relative isolate overflow-hidden rounded-xl border p-4 sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-0"
        >
          <span className="absolute -top-20 -left-12 size-48 rounded-full border border-white/[0.08]" />
          <span className="absolute -top-14 -left-5 size-32 rounded-full border border-white/[0.08]" />
          <span className="absolute right-1/3 -bottom-16 size-36 rounded-full bg-cyan-400/[0.08] blur-2xl" />
        </div>
        <div className="relative flex items-center justify-between gap-3">
          <div>
            <p className="text-primary-foreground/75 text-[10px] font-semibold">
              مبلغ نهایی قابل پرداخت
            </p>
            <p className="text-primary-foreground/65 mt-1 text-[9px]">با احتساب مالیات و عوارض</p>
          </div>
          <span className="border-primary-foreground/15 bg-primary-foreground/10 text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-xl border">
            <ReceiptText size={17} />
          </span>
        </div>
        <div className="relative mt-3 flex items-baseline gap-2">
          <span className="min-w-0 text-2xl font-extrabold tracking-tight break-all text-white tabular-nums sm:text-[30px]">
            {formatRial(totals.total)}
          </span>
          <span className="shrink-0 text-[11px] text-slate-300">ریال</span>
        </div>
        <div className="relative mt-4 rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2.5 text-[10px] leading-6 text-slate-200/85">
          <span className="mb-1 block text-[9px] font-bold text-cyan-100/70">مبلغ به حروف</span>
          {amountInWords} ریال
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm">
            <ReceiptText size={15} />
          </span>
          <div>
            <p className="text-xs font-bold text-slate-700">تعداد اقلام</p>
            <p className="mt-0.5 text-[9px] text-slate-400">در جدول پیش‌فاکتور</p>
          </div>
        </div>
        <span className="text-lg font-extrabold text-slate-900 tabular-nums">
          {itemCount.toLocaleString('fa-IR')}
        </span>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2.5 text-[10px] leading-5 text-emerald-900/75">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
        <p>فایل خروجی با قالب اصلی شرکت و محاسبات به‌روز پیش‌فاکتور ساخته می‌شود.</p>
      </div>
    </SectionCard>
  );
}
