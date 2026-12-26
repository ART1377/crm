'use client';

import { useMemo, useState } from 'react';

import { normalizeUnit } from '../repositories/unit-registry';
import type { SavedUnit } from '../types/preinvoice';

interface UseUnitComboboxOptions {
  value: string;
  units: SavedUnit[];
  onChange: (value: string) => void;
}

export function useUnitCombobox({ value, units, onChange }: UseUnitComboboxOptions) {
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

  const selectUnit = (nextValue: string) => {
    onChange(nextValue);
    setSearch('');
    setOpen(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) setSearch('');
  };

  return {
    open,
    handleOpenChange,
    search,
    setSearch,
    normalizedSearch,
    filteredUnits,
    exactMatch,
    selectUnit,
  };
}
