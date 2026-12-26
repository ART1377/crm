import type { CrossCheckFilter, CrossCheckPerson } from '../types/contacts-cross-check';

export function filterCrossCheckItems(
  items: CrossCheckPerson[],
  filter: CrossCheckFilter
): CrossCheckPerson[] {
  if (filter === 'shared') return items.filter((i) => i.inA && i.inB);
  if (filter === 'onlyA') return items.filter((i) => i.inA && !i.inB);
  if (filter === 'onlyB') return items.filter((i) => !i.inA && i.inB);
  return items;
}

export function searchCrossCheckItems(
  items: CrossCheckPerson[],
  query: string
): CrossCheckPerson[] {
  if (!query.trim()) return items;
  const q = query.trim().toLowerCase();
  return items.filter(
    (i) =>
      i.phones.some((p) => p.includes(q)) ||
      i.nameA.toLowerCase().includes(q) ||
      i.nameB.toLowerCase().includes(q)
  );
}
