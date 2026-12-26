'use client';

import toast from 'react-hot-toast';

import type { InvoiceItem } from '../types/preinvoice';
import type { StuffIdSearchResult } from '../types/stuff-id';

interface UseStuffIdApplierOptions {
  items: InvoiceItem[];
  onChange: (items: InvoiceItem[]) => void;
}

export function useStuffIdApplier({ items, onChange }: UseStuffIdApplierOptions) {
  return (result: StuffIdSearchResult, targetItemId: string): boolean => {
    const target = items.find((item) => item.id === targetItemId);
    if (!target) return false;

    const nextDescription = result.title.trim().slice(0, 40);
    onChange(
      items.map((item) =>
        item.id === target.id ? { ...item, code: result.code, description: nextDescription } : item
      )
    );

    if (result.hasVatConflict) {
      toast('شناسه ثبت شد؛ نرخ ارزش افزوده در منابع اختلاف دارد و خودکار تغییر نکرد.', {
        icon: '⚠️',
        duration: 5200,
      });
    } else if (result.title.trim().length > 40) {
      toast.success(
        'شناسه و ابتدای شرح کالا ثبت شد؛ شرح به محدودیت ۴۰ نویسه قالب کوتاه شده و قابل ویرایش است.'
      );
    } else {
      toast.success(
        'شناسه و شرح کالا در ردیف فاکتور ثبت شد. برای استفاده مجدد، آن را در کاتالوگ ذخیره کن.'
      );
    }
    return true;
  };
}
