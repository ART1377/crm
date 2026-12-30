'use client';

import { Input } from '@/components/ui/input';
import { AmountInWords } from '@/features/preinvoice/components/amount-in-words';

import { Field } from './field';

interface AmountsSectionProps {
  currency: 'TOMAN' | 'RIAL';
  beforeText: string;
  afterText: string;
  vatRateText: string;
  vatRate: number;
  amountBeforeVat: number;
  amountAfterVat: number;
  onBeforeChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAfterChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onVatChange: (value: string) => void;
  onVatBlur: () => void;
}

export function AmountsSection(props: AmountsSectionProps) {
  const {
    currency,
    beforeText,
    afterText,
    vatRateText,
    vatRate,
    amountBeforeVat,
    amountAfterVat,
    onBeforeChange,
    onAfterChange,
    onVatChange,
    onVatBlur,
  } = props;
  const currencyLabel = currency === 'TOMAN' ? 'تومان' : 'ریال';

  return (
    <section className="bg-card rounded-xl border p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold">مبالغ فاکتور</h3>
          <p className="text-muted-foreground mt-1 text-[11px]">
            مبالغ به‌صورت خودکار با نرخ ارزش افزوده محاسبه می‌شوند.
          </p>
        </div>
        <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-[10px] font-semibold">
          ۲
        </span>
      </div>

      <div className="mb-4 max-w-[240px]">
        <Field label="نرخ ارزش افزوده" hint="پیش‌فرض ۱۰٪ است و می‌توانی آن را تغییر بدهی.">
          <div className="relative">
            <Input
              type="text"
              inputMode="decimal"
              dir="ltr"
              value={vatRateText}
              onChange={(e) => onVatChange(e.target.value)}
              onBlur={onVatBlur}
              className="pl-9"
              aria-label="درصد ارزش افزوده"
            />
            <span className="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2">
              ٪
            </span>
          </div>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`مبلغ کل قبل از ارزش افزوده (${currencyLabel}) *`}>
          <Input
            type="text"
            inputMode="numeric"
            dir="ltr"
            value={beforeText}
            onChange={onBeforeChange}
            placeholder="10,000,000,000"
            autoComplete="off"
          />
          <AmountInWords amount={amountBeforeVat} currency={currencyLabel} />
        </Field>
        <Field label={`مبلغ کل با ارزش افزوده (${currencyLabel}) *`}>
          <Input
            type="text"
            inputMode="numeric"
            dir="ltr"
            value={afterText}
            onChange={onAfterChange}
            placeholder="11,000,000,000"
            autoComplete="off"
          />
          <AmountInWords amount={amountAfterVat} currency={currencyLabel} />
        </Field>
      </div>
    </section>
  );
}
