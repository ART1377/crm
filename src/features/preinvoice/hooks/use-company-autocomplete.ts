'use client';

import { useId, useMemo, useState, type KeyboardEvent } from 'react';

import { normalizeSearchText } from '../repositories/company-registry';
import type { SavedCompany } from '../types/preinvoice';

const LISTBOX_LIMIT = 8;

interface UseCompanyAutocompleteOptions {
  value: string;
  companies: SavedCompany[];
  canCreate: boolean;
  onSelect: (company: SavedCompany) => void;
  startCreate: () => void;
}

export function useCompanyAutocomplete(options: UseCompanyAutocompleteOptions) {
  const { value, companies, canCreate, onSelect, startCreate } = options;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const listboxId = `company-options-${useId().replace(/:/g, '')}`;

  const filtered = useMemo(() => {
    const query = normalizeSearchText(value.trim());
    if (!query) return companies.slice(0, LISTBOX_LIMIT);
    return companies
      .filter(
        (c) =>
          normalizeSearchText(c.details.name).includes(query) ||
          normalizeSearchText(c.details.nationalId).includes(query)
      )
      .slice(0, LISTBOX_LIMIT);
  }, [companies, value]);

  const exactMatch = useMemo(() => {
    const query = normalizeSearchText(value.trim());
    if (!query) return false;
    return companies.some(
      (c) =>
        normalizeSearchText(c.details.name) === query ||
        normalizeSearchText(c.details.nationalId) === query
    );
  }, [companies, value]);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' && filtered.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((c) => Math.min(c + 1, filtered.length - 1));
    } else if (event.key === 'ArrowUp' && filtered.length > 0) {
      event.preventDefault();
      setActiveIndex((c) => Math.max(c - 1, 0));
    } else if (event.key === 'Enter' && open && filtered[activeIndex]) {
      event.preventDefault();
      onSelect(filtered[activeIndex]);
      setOpen(false);
    } else if (event.key === 'Enter' && open && canCreate && !exactMatch) {
      event.preventDefault();
      startCreate();
      setOpen(false);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return {
    open,
    setOpen,
    activeIndex,
    setActiveIndex,
    listboxId,
    filtered,
    exactMatch,
    handleKeyDown,
  };
}
