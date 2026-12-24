import { Input } from '@/features/preinvoice/components/ui/input';
import { CalendarDays, CheckCircle2, FileText, Hash, Sparkles } from 'lucide-react';
import { formatJalaliDateDisplay } from '../../utils/persian-date';
import { ColorPicker } from './color-picker';
import { Field } from './field';
import { InvoiceDatePicker } from './invoice-date-picker';

interface InvoiceMetaCardProps {
  invoiceNumber: string;
  issueDate: string;
  color: string;
  onColorChange: (color: string) => void;
  onChange: (field: 'invoiceNumber' | 'issueDate', value: string) => void;
}

export function InvoiceMetaCard({
  invoiceNumber,
  issueDate,
  color,
  onColorChange,
  onChange,
}: InvoiceMetaCardProps) {
  return (
    <section className="invoice-meta-card border-border bg-card relative isolate overflow-visible rounded-xl border shadow-sm">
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
        </div>
      </div>

      <div className="grid gap-4 p-4 sm:gap-5 sm:p-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(280px,0.75fr)] lg:p-6">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-foreground text-xs font-extrabold">اطلاعات اصلی سند</p>
              <p className="text-muted-foreground mt-0.5 text-[10px] leading-5">
                این موارد در سربرگ پیش‌فاکتور چاپ می‌شوند.
              </p>
            </div>
            <span className="bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-medium">
              <CheckCircle2 size={11} className="text-emerald-600" />
              تاریخ صدور الزامی است
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="border-border bg-muted/40 focus-within:border-ring focus-within:bg-muted rounded-lg border p-3.5 transition-colors sm:p-4">
              <div className="text-muted-foreground mb-2 flex items-center gap-1.5">
                <Hash size={14} />
                <span className="text-[10px] font-bold">شناسه پیش‌فاکتور</span>
              </div>
              <Field label="شماره پیش‌فاکتور">
                <Input
                  value={invoiceNumber}
                  onChange={(event) => onChange('invoiceNumber', event.target.value)}
                  placeholder="مثلاً ۱۴۰۵-۰۰۱"
                  maxLength={20}
                  dir="auto"
                  className="fa-numerals border-input bg-background focus:border-ring h-9 rounded-lg text-sm"
                  aria-label="شماره پیش‌فاکتور"
                />
              </Field>
              <p className="mt-2 text-[9px] leading-5 text-slate-400">
                اختیاری · برای شناسایی و بایگانی سند
              </p>
            </div>

            <div className="border-border bg-muted/40 focus-within:border-ring focus-within:bg-muted rounded-lg border p-3.5 transition-colors sm:p-4">
              <div className="text-muted-foreground mb-2 flex items-center gap-1.5">
                <CalendarDays size={14} />
                <span className="text-[10px] font-bold">زمان صدور</span>
              </div>
              <InvoiceDatePicker
                value={issueDate}
                onChange={(value) => onChange('issueDate', value)}
              />
              <p className="mt-2 text-[9px] leading-5 text-slate-400">
                تقویم شمسی · تاریخ پیش‌فرض امروز
              </p>
            </div>
          </div>
        </div>

        <aside className="border-border bg-muted/40 min-w-0 rounded-lg border p-3.5 sm:p-4">
          <ColorPicker value={color} onChange={onColorChange} />
          <div className="border-border bg-muted mt-4 flex items-start gap-2 rounded-lg border px-3 py-2.5">
            <Sparkles size={14} className="text-primary mt-0.5 shrink-0" />
            <p className="text-muted-foreground text-[9px] leading-5">
              این رنگ در سربرگ قالب اصلی خروجی استفاده می‌شود.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
