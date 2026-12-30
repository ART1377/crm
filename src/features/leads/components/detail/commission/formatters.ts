import type { ChangeEvent } from 'react';

import type { CommissionInvoiceRecord } from '@/features/leads/schemas/commission-invoices-schemas';
import { formatCommissionAmount } from '@/features/leads/utils/commission-invoice-utils';

export function parseDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[٬,\s]/g, '')
    .replace(/[^0-9]/g, '');
}

export function moneyInput(value: number): string {
  return value > 0 ? Math.round(value).toLocaleString('en-US') : '';
}

export function formatMoneyText(value: string): string {
  return parseDigits(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatMoneyInputWhileTyping(
  event: ChangeEvent<HTMLInputElement>,
  setText: (value: string) => void
): string {
  const input = event.currentTarget;
  const rawValue = input.value;
  const cursor = input.selectionStart ?? rawValue.length;
  const digitsBeforeCursor = parseDigits(rawValue.slice(0, cursor)).length;
  const rawDigits = parseDigits(rawValue);
  const formatted = formatMoneyText(rawValue);
  setText(formatted);
  requestAnimationFrame(() => {
    if (!input.isConnected) return;
    let position = 0;
    let digitsSeen = 0;
    while (position < formatted.length && digitsSeen < digitsBeforeCursor) {
      if (/\d/.test(formatted[position])) digitsSeen += 1;
      position += 1;
    }
    input.setSelectionRange(position, position);
  });
  return rawDigits;
}

export function normalizeDecimal(value: string): string {
  const normalized = value
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[٫،,]/g, '.')
    .replace(/[^0-9.]/g, '');
  const [rawWhole = '', ...fraction] = normalized.split('.');
  if (fraction.length === 0) return rawWhole;
  return `${rawWhole || '0'}.${fraction.join('').slice(0, 3)}`;
}

export function displayPercent(value: number): string {
  if (!Number.isFinite(value)) return '0.000';
  return value.toFixed(3);
}

export function effectiveVatRate(before: number, after: number): number {
  if (before <= 0 || after < before) return 10;
  return Number((((after - before) / before) * 100).toFixed(3));
}

export function formatTotalsByCurrency(
  records: CommissionInvoiceRecord[],
  getValue: (r: CommissionInvoiceRecord) => string | number
): string {
  const currencies = ['TOMAN', 'RIAL'] as const;
  const totals = currencies
    .map((currency) => ({
      currency,
      amount: records
        .filter((r) => r.currency === currency)
        .reduce((s, r) => s + Number(getValue(r)), 0),
    }))
    .filter((item) => item.amount > 0);
  return totals.length
    ? totals.map((item) => formatCommissionAmount(item.amount, item.currency)).join(' · ')
    : '۰';
}
