'use client';

import { ChevronDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

import { useUnitCombobox } from '../../hooks/use-unit-combobox';
import type { SavedUnit } from '../../types/preinvoice';

import { OptionList } from './unit-combobox/option-list';
import { PickerChrome } from './unit-combobox/picker-chrome';

interface UnitComboboxProps {
  value: string;
  units: SavedUnit[];
  onChange: (value: string) => void;
  label: string;
  id?: string;
}

export function UnitCombobox({ value, units, onChange, label, id }: UnitComboboxProps) {
  const cb = useUnitCombobox({ value, units, onChange });
  const listId = `${id ?? 'unit'}-options`;

  const submitCustom = () => {
    if (cb.exactMatch || !cb.search.trim()) return;
    cb.selectUnit(cb.search.trim());
  };

  return (
    <Popover open={cb.open} onOpenChange={cb.handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          aria-label={label}
          aria-haspopup="listbox"
          aria-expanded={cb.open}
          aria-controls={cb.open ? listId : undefined}
          className="h-8 w-full min-w-0 justify-between gap-2 px-2.5 font-normal"
        >
          <span
            className={`min-w-0 flex-1 truncate text-right ${
              value ? 'text-foreground' : 'text-muted-foreground'
            }`}
          >
            {value || 'انتخاب واحد'}
          </span>
          <ChevronDown
            className={`text-muted-foreground size-4 shrink-0 transition-transform ${cb.open ? 'rotate-180' : ''}`}
          />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        side="bottom"
        sideOffset={4}
        className="w-[var(--radix-popover-trigger-width)] max-w-[min(360px,calc(100vw-2rem))] min-w-[220px] p-2"
      >
        <div className="space-y-2">
          <PickerChrome
            search={cb.search}
            onSearchChange={cb.setSearch}
            onSubmitCustom={submitCustom}
            onNavigate={() => cb.handleOpenChange(false)}
          />
          <OptionList
            listId={listId}
            value={value}
            search={cb.search}
            exactMatch={cb.exactMatch}
            units={cb.filteredUnits}
            onSelect={cb.selectUnit}
          />
          <p className="border-border/70 text-muted-foreground border-t px-1 pt-2 text-[10px] leading-5">
            می‌توانی واحد دلخواه را جست‌وجو و مستقیماً برای همین قلم استفاده کنی.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
