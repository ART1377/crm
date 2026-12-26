'use client';

import { useMemo, useState } from 'react';

import toast from 'react-hot-toast';

import type { CrossCheckFilter, CrossCheckPerson } from '../types/contacts-cross-check';
import { filterCrossCheckItems, searchCrossCheckItems } from '../utils/cross-check-filter';
import { downloadPersonsVCard } from '../utils/vcard-export';

export function useCrossCheckResults(items: CrossCheckPerson[]) {
  const [filter, setFilter] = useState<CrossCheckFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const visibleItems = useMemo(
    () => searchCrossCheckItems(filterCrossCheckItems(items, filter), search),
    [items, filter, search]
  );

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    setSelectedIds((prev) => {
      const allVisible = visibleItems.length > 0 && visibleItems.every((i) => prev.has(i.id));
      const next = new Set(prev);
      for (const item of visibleItems) allVisible ? next.delete(item.id) : next.add(item.id);
      return next;
    });
  };

  const exportPersons = (persons: CrossCheckPerson[]) => {
    if (persons.length === 0) return;
    const totalPhones = persons.reduce((sum, p) => sum + p.phones.length, 0);
    downloadPersonsVCard(persons);
    toast.success(
      `${persons.length.toLocaleString('fa-IR')} مخاطب (${totalPhones.toLocaleString('fa-IR')} شماره) به vCard ذخیره شد`
    );
  };

  return {
    filter,
    setFilter,
    search,
    setSearch,
    visibleItems,
    selectedIds,
    toggleOne,
    toggleAllVisible,
    clearSelection: () => setSelectedIds(new Set()),
    exportSelected: () => exportPersons(items.filter((i) => selectedIds.has(i.id))),
    exportAllVisible: () => exportPersons(visibleItems),
  };
}
