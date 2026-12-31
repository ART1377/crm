import type { CommissionInvoiceRecord } from '@/features/leads/schemas/commission-invoices-schemas';

const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

export interface MonthGroup {
  month: string;
  label: string;
  invoices: CommissionInvoiceRecord[];
  totalProfit: number;
}

export function monthLabel(key: string): string {
  if (!key || !/^\d{4}\/\d{2}$/.test(key)) return 'بدون تاریخ';
  const [year, month] = key.split('/');
  const name = JALALI_MONTHS[Number(month) - 1] ?? month;
  const yearFa = year.replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  return `${name} ${yearFa}`;
}

export function groupInvoicesByMonth(invoices: CommissionInvoiceRecord[]): MonthGroup[] {
  const groups = new Map<string, MonthGroup>();

  for (const inv of invoices) {
    const key = inv.invoiceDate?.slice(0, 7) ?? '';
    if (!groups.has(key)) {
      groups.set(key, { month: key, label: monthLabel(key), invoices: [], totalProfit: 0 });
    }
    const group = groups.get(key)!;
    group.invoices.push(inv);
    group.totalProfit += Number(inv.ourCommissionAmount);
  }

  for (const group of groups.values()) {
    group.invoices.sort((a, b) => (b.invoiceDate ?? '').localeCompare(a.invoiceDate ?? ''));
  }

  return Array.from(groups.values()).sort((a, b) => {
    if (!a.month && b.month) return 1;
    if (a.month && !b.month) return -1;
    return b.month.localeCompare(a.month);
  });
}
