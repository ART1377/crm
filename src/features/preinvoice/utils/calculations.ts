import { TAX_RATE } from '../constants/defaults';
import type { InvoiceDraft, InvoiceTotals, ItemTotals } from '../types/preinvoice';

export function calculateItemTotals(
  quantity: number,
  unitPrice: number,
  discount: number
): ItemTotals {
  const gross = quantity * unitPrice;
  const safeDiscount = Math.min(Math.max(discount, 0), gross);
  const net = gross - safeDiscount;
  const tax = net * TAX_RATE;

  return {
    gross,
    discount: safeDiscount,
    net,
    tax,
    total: net + tax,
  };
}

export function calculateInvoiceTotals(draft: InvoiceDraft): InvoiceTotals {
  const items = draft.items.map((item) =>
    calculateItemTotals(item.quantity, item.unitPrice, item.discount)
  );

  return items.reduce<InvoiceTotals>(
    (totals, item) => ({
      gross: totals.gross + item.gross,
      discount: totals.discount + item.discount,
      net: totals.net + item.net,
      tax: totals.tax + item.tax,
      total: totals.total + item.total,
      items: [...totals.items, item],
    }),
    { gross: 0, discount: 0, net: 0, tax: 0, total: 0, items: [] }
  );
}

export function formatGroupedInputValue(value: number | string): string {
  if (typeof value === 'number' && value === 0) return '';
  const normalized = String(value)
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[٬,\s]/g, '')
    .replace('٫', '.');
  const clean = normalized.replace(/[^0-9.]/g, '');
  if (!clean) return '';

  const decimalIndex = clean.indexOf('.');
  const wholePart = decimalIndex === -1 ? clean : clean.slice(0, decimalIndex);
  const fractionPart = decimalIndex === -1 ? '' : clean.slice(decimalIndex + 1).replaceAll('.', '');
  const groupedWhole = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimalIndex === -1 ? groupedWhole : `${groupedWhole || '0'}.${fractionPart}`;
}

export function formatRial(value: number): string {
  return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 }).format(value);
}

export function parseLocalizedNumber(value: string): number {
  const normalized = value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[٬,\s]/g, '')
    .replace('٫', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}
