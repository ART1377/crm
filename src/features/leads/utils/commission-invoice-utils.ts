export function parseLocalizedAmount(value: string): number {
  const ascii = value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[٬,\s]/g, '')
    .replace(/٫/g, '.');
  const amount = Number(ascii);
  return Number.isFinite(amount) ? amount : 0;
}

export function formatCommissionAmount(
  value: number | string,
  currency: 'TOMAN' | 'RIAL' = 'TOMAN'
): string {
  const number = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(number)) return '۰';
  return `${Math.round(number).toLocaleString('fa-IR')} ${currency === 'TOMAN' ? 'تومان' : 'ریال'}`;
}

export function calculateCommissionShares(
  amountBeforeVat: number,
  totalPercent: number,
  companyPercent: number
) {
  const ourPercent = Math.max(0, totalPercent - companyPercent);
  const totalAmount = Math.round((amountBeforeVat * totalPercent) / 100);
  const companyAmount = Math.round((amountBeforeVat * companyPercent) / 100);
  // Use the rounded total less the rounded company amount to avoid a one-unit mismatch.
  const ourAmount = totalAmount - companyAmount;
  return { ourPercent, totalAmount, companyAmount, ourAmount };
}
