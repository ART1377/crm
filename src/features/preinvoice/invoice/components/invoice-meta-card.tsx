'use client';

import { CheckCircle2, Sparkles } from 'lucide-react';

import { ColorPicker } from './color-picker';
import { DateField } from './invoice-meta/date-field';
import { HeaderHero } from './invoice-meta/header-hero';
import { NumberField } from './invoice-meta/number-field';

interface InvoiceMetaCardProps {
  invoiceNumber: string;
  issueDate: string;
  color: string;
  onColorChange: (color: string) => void;
  onChange: (field: 'invoiceNumber' | 'issueDate', value: string) => void;
}

export function InvoiceMetaCard(props: InvoiceMetaCardProps) {
  const { invoiceNumber, issueDate, color, onColorChange, onChange } = props;

  return (
    <section className="invoice-meta-card border-border bg-card relative isolate overflow-visible rounded-xl border shadow-sm">
      <HeaderHero invoiceNumber={invoiceNumber} issueDate={issueDate} color={color} />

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
            <NumberField
              value={invoiceNumber}
              onChange={(value) => onChange('invoiceNumber', value)}
            />
            <DateField value={issueDate} onChange={(value) => onChange('issueDate', value)} />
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
