'use client';

import { Input } from '@/components/ui/input';
import type { CommissionAmountField } from '@/features/leads/utils/commission-invoice-utils';
import { AmountInWords } from '@/features/preinvoice/components/amount-in-words';
import { Select } from '@/features/preinvoice/components/ui/select';

import { Field } from './field';
import { displayPercent } from './formatters';

interface SplitSectionProps {
  currency: 'TOMAN' | 'RIAL';
  amountBeforeVat: number;
  calculatedField: CommissionAmountField;
  onCalculatedFieldChange: (value: string) => void;
  totalText: string;
  companyText: string;
  ourText: string;
  onAmountChange: (key: CommissionAmountField, e: React.ChangeEvent<HTMLInputElement>) => void;
  onAmountBlur: (key: CommissionAmountField) => void;
  percentTexts: { total: string | null; company: string | null; our: string | null };
  onPercentChange: (field: CommissionAmountField, value: string) => void;
  onPercentBlur: (field: CommissionAmountField) => void;
  preview: {
    totalAmount: number;
    companyAmount: number;
    ourAmount: number;
    totalPercent: number;
    companyPercent: number;
    ourPercent: number;
    isSplitValid: boolean;
    isWithinBase: boolean;
  };
}

function PercentInput(props: {
  label: string;
  value: number;
  text: string | null;
  disabled: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
}) {
  const { label, value, text, disabled, onChange, onBlur } = props;
  return (
    <Field label={label}>
      <div className="relative">
        <Input
          type="text"
          inputMode="decimal"
          dir="ltr"
          value={text ?? displayPercent(value)}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          aria-label={label}
          className="pl-9"
        />
        <span className="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2">٪</span>
      </div>
    </Field>
  );
}

function AmountBox(props: {
  label: string;
  text: string;
  value: number;
  currency: 'TOMAN' | 'RIAL';
  disabled: boolean;
  accent?: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
}) {
  const { label, text, value, currency, disabled, accent, onChange, onBlur } = props;
  const currencyLabel = currency === 'TOMAN' ? 'تومان' : 'ریال';
  return (
    <div className={`min-w-0 rounded-lg p-3 ${accent ? 'bg-primary/10' : 'bg-muted/50'}`}>
      <p className="text-muted-foreground text-[10px]">{label}</p>
      <Input
        type="text"
        inputMode="numeric"
        dir="ltr"
        value={text}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        placeholder="مبلغ"
        autoComplete="off"
        className={`mt-2 text-sm font-extrabold tabular-nums ${accent ? 'text-primary' : ''}`}
      />
      <p className="text-muted-foreground mt-1 text-[10px]">{currencyLabel}</p>
      <AmountInWords amount={value} currency={currencyLabel} className="text-[9px]" />
    </div>
  );
}

export function SplitSection(props: SplitSectionProps) {
  const {
    currency,
    amountBeforeVat,
    calculatedField,
    onCalculatedFieldChange,
    totalText,
    companyText,
    ourText,
    onAmountChange,
    percentTexts,
    onPercentChange,
    onPercentBlur,
    preview,
  } = props;
  const disabled = amountBeforeVat <= 0;

  return (
    <section className="bg-card rounded-xl border p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold">تقسیم کمیسیون</h3>
          <p className="text-muted-foreground mt-1 text-[11px]">
            مبلغ یا درصد را وارد کن؛ مقدار دیگر خودکار محاسبه می‌شود.
          </p>
        </div>
        <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-[10px] font-semibold">
          ۳
        </span>
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,240px)_1fr] sm:items-end">
        <Field label="مقدار قابل محاسبه">
          <Select
            value={calculatedField}
            onChange={onCalculatedFieldChange}
            ariaLabel="انتخاب مبلغی که خودکار محاسبه شود"
            options={[
              { value: 'total', label: 'مجموع کل کمیسیون' },
              { value: 'company', label: 'سهم شرکت' },
              { value: 'our', label: 'سهم ما' },
            ]}
          />
        </Field>
        <p className="text-muted-foreground text-[11px] leading-5">
          دو مقدار را وارد کن؛ مقدار سوم به‌صورت خودکار محاسبه می‌شود. درصدها فقط از روی مبلغ هر سهم
          و مبلغ پایه فاکتور محاسبه می‌شوند.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <PercentInput
          label="درصد کل کمیسیون"
          value={preview.totalPercent}
          text={percentTexts.total}
          disabled={disabled || calculatedField === 'total'}
          onChange={(v) => onPercentChange('total', v)}
          onBlur={() => onPercentBlur('total')}
        />
        <PercentInput
          label="درصد سهم شرکت"
          value={preview.companyPercent}
          text={percentTexts.company}
          disabled={disabled || calculatedField === 'company'}
          onChange={(v) => onPercentChange('company', v)}
          onBlur={() => onPercentBlur('company')}
        />
        <PercentInput
          label="درصد سهم ما"
          value={preview.ourPercent}
          text={percentTexts.our}
          disabled={disabled || calculatedField === 'our'}
          onChange={(v) => onPercentChange('our', v)}
          onBlur={() => onPercentBlur('our')}
        />
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <AmountBox
          label={`مبلغ کل کمیسیون (${displayPercent(preview.totalPercent)}٪)`}
          text={totalText}
          value={preview.totalAmount}
          currency={currency}
          disabled={disabled || calculatedField === 'total'}
          onChange={(e) => onAmountChange('total', e)}
          onBlur={() => {}}
        />
        <AmountBox
          label={`مبلغ سهم شرکت (${displayPercent(preview.companyPercent)}٪)`}
          text={companyText}
          value={preview.companyAmount}
          currency={currency}
          disabled={disabled || calculatedField === 'company'}
          onChange={(e) => onAmountChange('company', e)}
          onBlur={() => {}}
        />
        <AmountBox
          label={`مبلغ سهم ما (${displayPercent(preview.ourPercent)}٪)`}
          text={ourText}
          value={preview.ourAmount}
          currency={currency}
          accent
          disabled={disabled || calculatedField === 'our'}
          onChange={(e) => onAmountChange('our', e)}
          onBlur={() => {}}
        />
      </div>

      {!preview.isSplitValid || !preview.isWithinBase ? (
        <p className="bg-destructive/5 text-destructive mt-3 rounded-lg px-3 py-2 text-xs">
          {!preview.isSplitValid
            ? 'مجموع کمیسیون باید دقیقاً برابر مجموع سهم شرکت و سهم ما باشد.'
            : 'مجموع کمیسیون نمی‌تواند از مبلغ پایه فاکتور بیشتر شود.'}
        </p>
      ) : null}
    </section>
  );
}
