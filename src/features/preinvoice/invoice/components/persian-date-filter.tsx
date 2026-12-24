'use client';

import { PersianDatePicker } from '@/components/shared/persian-date-picker';
import { X } from 'lucide-react';
import { gregorianInputToJalaliDate, jalaliDateToGregorianInput } from '../../utils/persian-date';

interface PersianDateFilterProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  minDate?: Date;
}

/** Uses the exact CRM date picker and keeps the archive's Jalali URL values. */
export function PersianDateFilter({
  value,
  onChange,
  label,
  placeholder = 'انتخاب تاریخ',
  minDate,
}: PersianDateFilterProps) {
  const handleChange = (nextValue: string) => {
    if (!nextValue) {
      onChange('');
      return;
    }
    const [year, month, day] = nextValue.split('-').map(Number);
    const selected = new Date(year, month - 1, day, 12);
    if (minDate && selected < minDate) return;
    onChange(gregorianInputToJalaliDate(nextValue));
  };

  return (
    <div className="relative min-w-0">
      <span className="mb-1.5 block text-[11px] font-semibold text-slate-500">{label}</span>
      <div className="relative">
        <PersianDatePicker
          value={jalaliDateToGregorianInput(value)}
          onChange={handleChange}
          placeholder={placeholder}
          className="w-full"
        />
        {value ? (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label={`پاک کردن ${label}`}
            title="پاک کردن تاریخ"
            className="text-muted-foreground hover:bg-muted hover:text-foreground absolute top-1/2 left-1 z-10 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md transition"
          >
            <X size={13} />
          </button>
        ) : null}
      </div>
    </div>
  );
}
