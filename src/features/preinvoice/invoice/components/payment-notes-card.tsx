import { Textarea } from '@/features/preinvoice/components/ui/input';
import { Check, CircleDollarSign, MessageSquareText } from 'lucide-react';
import type { PaymentCondition } from '../../types/preinvoice';
import { SectionCard } from './section-card';

interface PaymentNotesCardProps {
  paymentCondition: PaymentCondition;
  notes: string;
  onPaymentChange: (value: PaymentCondition) => void;
  onNotesChange: (value: string) => void;
}

const options: Array<{ value: PaymentCondition; label: string; description: string }> = [
  { value: 'unspecified', label: 'تعیین نشده', description: 'هر دو گزینه خالی می‌مانند' },
  { value: 'cash', label: 'نقدی', description: 'علامت نقدی در فایل ثبت می‌شود' },
  { value: 'non-cash', label: 'غیرنقدی', description: 'علامت غیرنقدی در فایل ثبت می‌شود' },
];

export function PaymentNotesCard({
  paymentCondition,
  notes,
  onPaymentChange,
  onNotesChange,
}: PaymentNotesCardProps) {
  return (
    <SectionCard
      title="شرایط فروش و توضیحات"
      step="۰۵"
      description="این اطلاعات در بخش پایانی همان برگه ثبت می‌شوند."
      icon={<MessageSquareText size={17} />}
    >
      <div className="space-y-5">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600">
            <CircleDollarSign size={15} />
            نحوه فروش
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={paymentCondition === option.value}
                onClick={() => onPaymentChange(option.value)}
                className={`payment-option flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-right transition ${paymentCondition === option.value ? 'payment-option--selected border-sky-700 bg-sky-50/70 ring-2 ring-sky-700/10' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <span
                  className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border ${paymentCondition === option.value ? 'border-sky-700 bg-sky-700 text-white' : 'border-slate-300 bg-white text-transparent'}`}
                >
                  <Check size={10} strokeWidth={3} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-slate-800">{option.label}</span>
                  <span className="mt-1 block text-[11px] leading-5 text-slate-400">
                    {option.description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <label
            className="mb-1.5 block text-xs font-semibold text-slate-600"
            htmlFor="invoice-notes"
          >
            توضیحات پیش‌فاکتور
          </label>
          <Textarea
            id="invoice-notes"
            rows={2}
            maxLength={70}
            value={notes}
            onChange={(event) => onNotesChange(event.target.value)}
            placeholder="شرایط تحویل، اعتبار پیش‌فاکتور یا توضیح تکمیلی..."
          />
          <p className="mt-1 text-left text-[11px] text-slate-400" dir="ltr">
            {notes.length}/70
          </p>
        </div>
      </div>
    </SectionCard>
  );
}
