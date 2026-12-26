'use client';

import { useCallback, useMemo, useState } from 'react';

import toast from 'react-hot-toast';

import type {
  CrossCheckPerson,
  CrossCheckSourceFile,
  CrossCheckStats,
} from '../types/contacts-cross-check';
import { compareContacts } from '../utils/contacts-compare';
import { parseVCardWithNames } from '../utils/vcard-parser';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export function useContactsCrossCheck() {
  const [sourceA, setSourceA] = useState<CrossCheckSourceFile | null>(null);
  const [sourceB, setSourceB] = useState<CrossCheckSourceFile | null>(null);

  const loadFile = useCallback(async (file: File, target: 'A' | 'B') => {
    if (file.size > MAX_FILE_SIZE) return toast.error('حجم فایل بیشتر از ۱۰ مگابایت است');
    try {
      const contacts = parseVCardWithNames(await file.text());
      if (contacts.length === 0) return toast.error('هیچ شماره‌ای در فایل پیدا نشد');
      const source: CrossCheckSourceFile = { fileName: file.name, contacts, loadedAt: Date.now() };
      if (target === 'A') setSourceA(source);
      else setSourceB(source);
      toast.success(`${contacts.length.toLocaleString('fa-IR')} شماره از فایل استخراج شد`);
    } catch {
      toast.error('خطا در خواندن فایل');
    }
  }, []);

  const clearFile = useCallback((target: 'A' | 'B') => {
    if (target === 'A') setSourceA(null);
    else setSourceB(null);
  }, []);

  const reset = useCallback(() => {
    setSourceA(null);
    setSourceB(null);
  }, []);

  const items = useMemo<CrossCheckPerson[]>(
    () => (sourceA && sourceB ? compareContacts(sourceA.contacts, sourceB.contacts) : []),
    [sourceA, sourceB]
  );

  const stats = useMemo<CrossCheckStats>(
    () => ({
      totalA: sourceA?.contacts.length ?? 0,
      totalB: sourceB?.contacts.length ?? 0,
      shared: items.filter((i) => i.inA && i.inB).length,
      onlyA: items.filter((i) => i.inA && !i.inB).length,
      onlyB: items.filter((i) => !i.inA && i.inB).length,
      totalUnique: items.length,
    }),
    [items, sourceA, sourceB]
  );

  return {
    sourceA,
    sourceB,
    items,
    stats,
    bothLoaded: Boolean(sourceA && sourceB),
    loadFile,
    clearFile,
    reset,
  };
}
