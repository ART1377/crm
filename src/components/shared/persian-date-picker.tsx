'use client';

import 'react-day-picker/style.css';

import { DayPicker, faIR } from '@daypicker/persian';
import { Calendar } from 'lucide-react';
import { useState, type CSSProperties } from 'react';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface PersianDatePickerProps {
  value: string; // YYYY-MM-DD (Gregorian)
  onChange: (date: string) => void;
  placeholder?: string;
  className?: string;
}

function parseLocalDate(value: string): Date | undefined {
  if (!value) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return undefined;
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function PersianDatePicker({
  value,
  onChange,
  placeholder = 'انتخاب تاریخ',
  className,
}: PersianDatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = parseLocalDate(value);
  const displayValue = selected?.toLocaleDateString('fa-IR') ?? '';

  const handleSelect = (date: Date | undefined) => {
    if (!date) {
      onChange('');
      setOpen(false);
      return;
    }

    // Use local date components; parsing/formatting ISO dates through UTC can shift a day.
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    onChange(`${yyyy}-${mm}-${dd}`);
    setOpen(false);
  };

  return (
    <div className={cn('w-full min-w-0', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            aria-haspopup="dialog"
            aria-expanded={open}
            className={cn(
              'h-8 w-full justify-start px-3 text-right text-xs font-normal',
              !value && 'text-muted-foreground'
            )}
          >
            <Calendar className="ml-2 h-4 w-4 shrink-0" />
            {displayValue || placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          side="bottom"
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="invoice-calendar z-[70] w-auto min-w-0 p-3"
        >
          <DayPicker
            locale={faIR}
            mode="single"
            selected={selected}
            onSelect={handleSelect}
            dir="rtl"
            captionLayout="dropdown"
            startMonth={new Date(2020, 0)}
            endMonth={new Date(2030, 11)}
            modifiers={{ today: new Date() }}
            modifiersStyles={{
              today: {
                border: '2px solid hsl(var(--primary))',
                borderRadius: 'var(--rdp-day-radius)',
                fontWeight: 'bold',
                backgroundColor: '#ddd',
              },
            }}
            style={
              {
                '--rdp-accent-color': 'hsl(var(--primary))',
                '--rdp-accent-background-color': 'hsl(var(--primary) / 0.9)',
                '--rdp-day-radius': '8px',
              } as CSSProperties
            }
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
