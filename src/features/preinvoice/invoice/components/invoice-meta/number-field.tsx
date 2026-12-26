'use client';

import { Hash } from 'lucide-react';

import { Input } from '@/features/preinvoice/components/ui/input';
import { Field } from '../field';

interface NumberFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function NumberField({ value, onChange }: NumberFieldProps) {
  return (
    <div className="border-border bg-muted/40 focus-within:border-ring focus-within:bg-muted rounded-lg border p-3.5 transition-colors sm:p-4">
      <div className="text-muted-foreground mb-2 flex items-center gap-1.5">
        <Hash size={14} />
        <span className="text-[10px] font-bold">شناسه پیش‌فاکتور</span>
      </div>
      <Field label="شماره پیش‌فاکتور">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="مثلاً ۱۴۰۵-۰۰۱"
          maxLength={20}
          dir="auto"
          className="fa-numerals border-input bg-background focus:border-ring h-9 rounded-lg text-sm"
          aria-label="شماره پیش‌فاکتور"
        />
      </Field>
      <p className="mt-2 text-[9px] leading-5 text-slate-400">
        اختیاری · برای شناسایی و بایگانی سند
      </p>
    </div>
  );
}
