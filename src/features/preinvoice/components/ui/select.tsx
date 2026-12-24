'use client';

import {
  Select as CrmSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

interface SelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
}

/**
 * Pre-invoice pages use the same accessible Radix-based select as the CRM.
 * This adapter preserves the pre-invoice module's small value/options API.
 */
export function Select({
  value,
  options,
  onChange,
  placeholder = 'انتخاب کنید',
  ariaLabel,
  className,
  disabled = false,
}: SelectProps) {
  return (
    <CrmSelect value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger aria-label={ariaLabel} className={cn('h-8 w-full min-w-0', className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        position="popper"
        align="start"
        className="min-w-[var(--radix-select-trigger-width)]"
      >
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            <span className="flex min-w-0 flex-col text-right">
              <span>{option.label}</span>
              {option.description ? (
                <span className="text-muted-foreground text-[10px]">{option.description}</span>
              ) : null}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </CrmSelect>
  );
}
