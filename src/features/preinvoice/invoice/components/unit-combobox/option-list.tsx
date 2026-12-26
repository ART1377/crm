'use client';

import { Check, Plus } from 'lucide-react';

import { normalizeUnit } from '../../../repositories/unit-registry';
import type { SavedUnit } from '../../../types/preinvoice';

interface OptionListProps {
  listId: string;
  value: string;
  search: string;
  exactMatch: boolean;
  units: SavedUnit[];
  onSelect: (value: string) => void;
}

export function OptionList(props: OptionListProps) {
  const { listId, value, search, exactMatch, units, onSelect } = props;
  const normalizedSearch = normalizeUnit(search);

  return (
    <div
      id={listId}
      role="listbox"
      aria-label="واحدها"
      className="max-h-52 space-y-0.5 overflow-y-auto"
    >
      {units.map((unit) => {
        const selected = normalizeUnit(unit.value) === normalizeUnit(value);
        return (
          <button
            key={normalizeUnit(unit.value)}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onSelect(unit.value)}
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
          onClick={() => onSelect(search.trim())}
          className="text-primary hover:bg-primary/10 flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 py-2 text-right text-sm font-medium transition-colors"
        >
          <Plus className="size-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate">استفاده از «{search.trim()}»</span>
        </button>
      ) : null}

      {units.length === 0 && !normalizedSearch ? (
        <p className="text-muted-foreground px-2.5 py-3 text-center text-xs leading-5">
          هنوز واحدی ذخیره نشده است.
        </p>
      ) : null}

      {units.length === 0 && normalizedSearch ? (
        <p className="text-muted-foreground px-2.5 py-1 text-center text-[11px]">
          واحدی با این عبارت پیدا نشد؛ می‌توانی مقدار دلخواه را استفاده کنی.
        </p>
      ) : null}
    </div>
  );
}
