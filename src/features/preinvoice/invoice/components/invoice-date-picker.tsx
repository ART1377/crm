'use client';

import { PersianDatePicker } from '@/components/shared/persian-date-picker';
import { gregorianInputToJalaliDate, jalaliDateToGregorianInput } from '../../utils/persian-date';

interface InvoiceDatePickerProps {
  value: string;
  onChange: (value: string) => void;
}

/** Keeps the pre-invoice Jalali data format while reusing the CRM's date picker UI. */
export function InvoiceDatePicker({ value, onChange }: InvoiceDatePickerProps) {
  return (
    <div className="min-w-0">
      <span className="mb-1.5 flex min-h-5 items-center gap-1 text-xs leading-5 font-semibold text-slate-600">
        تاریخ صدور
      </span>
      <PersianDatePicker
        value={jalaliDateToGregorianInput(value)}
        onChange={(nextValue) => onChange(gregorianInputToJalaliDate(nextValue))}
        placeholder="انتخاب تاریخ"
        className="w-full"
      />
    </div>
  );
}
