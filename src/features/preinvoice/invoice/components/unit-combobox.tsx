'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Check, ChevronDown, Plus, Ruler, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { normalizeUnit } from '../../repositories/unit-registry';
import type { SavedUnit } from '../../types/preinvoice';

interface UnitComboboxProps {
  value: string;
  units: SavedUnit[];
  onChange: (value: string) => void;
  label: string;
  id?: string;
}

export function UnitCombobox({ value, units, onChange, label, id }: UnitComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const normalizedSearch = normalizeUnit(search);

  const uniqueUnits = useMemo(() => {
    const seen = new Set<string>();
    return units.filter((unit) => {
      const normalized = normalizeUnit(unit.value);
      if (!normalized || seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
  }, [units]);

  const filteredUnits = useMemo(() => {
    if (!normalizedSearch) return uniqueUnits;
    return uniqueUnits.filter((unit) => normalizeUnit(unit.value).includes(normalizedSearch));
  }, [normalizedSearch, uniqueUnits]);

  const exactMatch = normalizedSearch
    ? uniqueUnits.some((unit) => normalizeUnit(unit.value) === normalizedSearch)
    : false;
  const listId = `${id ?? 'unit'}-options`;

  const selectUnit = (nextValue: string) => {
    onChange(nextValue);
    setSearch('');
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setSearch('');
      }}
    >
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          aria-label={label}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          className="h-8 w-full min-w-0 justify-between gap-2 px-2.5 font-normal"
        >
          <span
            className={`min-w-0 flex-1 truncate text-right ${value ? 'text-foreground' : 'text-muted-foreground'}`}
          >
            {value || 'انتخاب واحد'}
          </span>
          <ChevronDown
            className={`text-muted-foreground size-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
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
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
            <Input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && search.trim() && !exactMatch) {
                  event.preventDefault();
                  selectUnit(search.trim());
                }
              }}
              placeholder="جست‌وجوی واحد..."
              aria-label="جست‌وجوی واحد کالا"
              autoComplete="off"
              dir="rtl"
              className="h-8 pr-8 text-sm"
            />
          </div>

          <div className="border-border/70 flex items-center justify-between gap-2 border-b px-1 pb-2">
            <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold">
              <Ruler className="size-3.5" /> واحدها
            </span>
            <Link
              href="/pre-invoices/master-data?tab=units"
              onClick={() => setOpen(false)}
              className="text-primary hover:bg-primary/10 shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold transition"
            >
              مدیریت واحدها
            </Link>
          </div>

          <div
            id={listId}
            role="listbox"
            aria-label="واحدها"
            className="max-h-52 space-y-0.5 overflow-y-auto"
          >
            {filteredUnits.map((unit) => {
              const selected = normalizeUnit(unit.value) === normalizeUnit(value);
              return (
                <button
                  key={normalizeUnit(unit.value)}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => selectUnit(unit.value)}
                  className={`flex min-h-9 w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-right text-sm transition-colors ${
                    selected
                      ? 'bg-accent text-accent-foreground font-medium'
                      : 'text-foreground hover:bg-muted'
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate" title={unit.value}>
                    {unit.value}
                  </span>
                  {selected ? <Check className="text-primary size-4 shrink-0" /> : null}
                </button>
              );
            })}

            {normalizedSearch && !exactMatch ? (
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => selectUnit(search.trim())}
                className="text-primary hover:bg-primary/10 flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 py-2 text-right text-sm font-medium transition-colors"
              >
                <Plus className="size-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">استفاده از «{search.trim()}»</span>
              </button>
            ) : null}

            {filteredUnits.length === 0 && !normalizedSearch ? (
              <p className="text-muted-foreground px-2.5 py-3 text-center text-xs leading-5">
                هنوز واحدی ذخیره نشده است.
              </p>
            ) : null}

            {filteredUnits.length === 0 && normalizedSearch ? (
              <p className="text-muted-foreground px-2.5 py-1 text-center text-[11px]">
                واحدی با این عبارت پیدا نشد؛ می‌توانی مقدار دلخواه را استفاده کنی.
              </p>
            ) : null}
          </div>

          <p className="border-border/70 text-muted-foreground border-t px-1 pt-2 text-[10px] leading-5">
            می‌توانی واحد دلخواه را جست‌وجو و مستقیماً برای همین قلم استفاده کنی.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
