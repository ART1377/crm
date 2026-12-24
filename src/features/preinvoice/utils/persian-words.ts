const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];

const TEENS = [
  'ده',
  'یازده',
  'دوازده',
  'سیزده',
  'چهارده',
  'پانزده',
  'شانزده',
  'هفده',
  'هجده',
  'نوزده',
];

const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const HUNDREDS = ['', 'یکصد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
const SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون', 'تریلیارد'];

function threeDigitWords(value: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(value / 100);
  const remainder = value % 100;

  if (hundreds > 0) parts.push(HUNDREDS[hundreds] ?? '');
  if (remainder >= 10 && remainder < 20) {
    parts.push(TEENS[remainder - 10] ?? '');
  } else {
    const tens = Math.floor(remainder / 10);
    const ones = remainder % 10;
    if (tens > 0) parts.push(TENS[tens] ?? '');
    if (ones > 0) parts.push(ONES[ones] ?? '');
  }

  return parts.filter(Boolean).join(' و ');
}

export type PersianCurrencyUnit = 'ریال' | 'تومان';

export function numberToPersianWords(
  amount: number,
  currency: PersianCurrencyUnit = 'ریال'
): string {
  if (!Number.isFinite(amount) || amount < 0 || !Number.isSafeInteger(amount)) {
    throw new Error('مبلغ برای تبدیل به حروف معتبر نیست.');
  }

  if (amount === 0) return `صفر ${currency}`;

  const groups: string[] = [];
  let remainder = amount;
  let scaleIndex = 0;

  while (remainder > 0) {
    const group = remainder % 1_000;
    if (group > 0) {
      const words = threeDigitWords(group);
      const scale = SCALES[scaleIndex];
      groups.unshift(scale ? `${words} ${scale}` : words);
    }
    remainder = Math.floor(remainder / 1_000);
    scaleIndex += 1;
  }

  return `${groups.join(' و ')} ${currency}`;
}
