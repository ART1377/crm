import { numberToPersianWords, type PersianCurrencyUnit } from '../utils/persian-words';

interface AmountInWordsProps {
  amount: number;
  currency?: PersianCurrencyUnit;
  className?: string;
}

export function AmountInWords({
  amount,
  currency = 'ریال',
  className = '',
}: AmountInWordsProps) {
  const roundedAmount = Math.round(amount);

  if (
    !Number.isFinite(amount) ||
    roundedAmount <= 0 ||
    !Number.isSafeInteger(roundedAmount)
  ) {
    return null;
  }

  return (
    <span className={`mt-1.5 block text-[10px] leading-5 text-slate-500 ${className}`} dir="rtl">
      <span className="font-semibold text-slate-600">به حروف:</span>{' '}
      {numberToPersianWords(roundedAmount, currency)}
    </span>
  );
}
