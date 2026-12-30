import type { CrossCheckPerson } from '../types/contacts-cross-check';

export type SplitMode = 'auto' | 'custom';
export type Scope = 'visible' | 'all' | 'selected';

export interface FilePart {
  id: string;
  count: number;
}

export interface ExportPart {
  name: string;
  items: CrossCheckPerson[];
}

export function generateExportParts(
  items: CrossCheckPerson[],
  splitMode: SplitMode,
  splitCount: number,
  customParts: FilePart[]
): ExportPart[] {
  if (items.length === 0) return [];

  const dateStr = new Date().toLocaleDateString('fa-IR').replace(/[\/]/g, '-');
  const result: ExportPart[] = [];

  if (splitMode === 'auto') {
    const per = Math.ceil(items.length / splitCount);
    if (splitCount <= 1 || items.length <= per) {
      result.push({ name: `${dateStr}-قسمت-1-${items.length}`, items });
    } else {
      for (let i = 0; i < splitCount; i++) {
        const chunk = items.slice(i * per, (i + 1) * per);
        if (!chunk.length) break;
        result.push({ name: `${dateStr}-قسمت-${i + 1}-${chunk.length}`, items: chunk });
      }
    }
  } else {
    let cursor = 0;
    customParts.forEach((part, idx) => {
      if (part.count <= 0) return;
      const chunk = items.slice(cursor, cursor + part.count);
      if (!chunk.length) return;
      result.push({ name: `${dateStr}-قسمت-${idx + 1}-${chunk.length}`, items: chunk });
      cursor += part.count;
    });
  }

  return result;
}
