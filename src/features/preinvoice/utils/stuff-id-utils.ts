import type { StuffIdSearchResponse } from '../types/stuff-id';

export function normalizeStuffIdSearchText(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[\u200c\u200d]/g, ' ')
    .replace(/[\s\u00a0]+/g, ' ')
    .trim()
    .toLocaleLowerCase('fa-IR');
}

export function formatStuffIdVat(value: number | null): string {
  return value === null
    ? 'نامشخص'
    : `${new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)}٪`;
}

export function stuffIdProviderStatusLabel(
  status: StuffIdSearchResponse['providers'][number]['status']
): string {
  if (status === 'success') return 'پاسخ داد';
  if (status === 'empty') return 'بدون نتیجه';
  return 'در دسترس نیست';
}
