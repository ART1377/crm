import { z } from 'zod';
import { preInvoiceDataClient } from '../api/collections-client';
import type { SavedUnit } from '../types/preinvoice';
import { tryWriteLocalList } from './local-storage';

export const UNITS_STORAGE_KEY = 'preinvoice-studio:units:v1';
export const INITIAL_UNITS_SEEDED_KEY = 'preinvoice-studio:initial-units-seeded:v1';

const unitSchema = z.object({
  id: z.string().min(1).max(80),
  value: z.string().trim().min(1).max(20),
});

function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

export function normalizeUnit(value: string): string {
  return normalizeDigits(value)
    .normalize('NFKC')
    .toLocaleLowerCase('fa-IR')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200e\u200fـ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\p{M}/gu, '');
}

export function deduplicateUnits(units: SavedUnit[]): SavedUnit[] {
  const seen = new Set<string>();
  return units.filter((unit) => {
    const normalized = normalizeUnit(unit.value);
    if (!normalized || seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

export async function loadSavedUnits(): Promise<SavedUnit[]> {
  const units = deduplicateUnits(await preInvoiceDataClient.units.list());
  tryWriteLocalList(UNITS_STORAGE_KEY, units);
  return units;
}

export async function saveUnits(units: SavedUnit[]): Promise<void> {
  await preInvoiceDataClient.units.replace(deduplicateUnits(units));
  tryWriteLocalList(UNITS_STORAGE_KEY, units);
}

export function findDuplicateUnit(
  units: SavedUnit[],
  value: string,
  excludedId?: string | null
): SavedUnit | undefined {
  const key = normalizeUnit(value);
  if (!key) return undefined;
  return units.find((unit) => unit.id !== excludedId && normalizeUnit(unit.value) === key);
}
