'use client';

import { useCallback } from 'react';

import type { FilePart } from '../utils/export-split';

export function usePartsEditor(
  parts: FilePart[],
  onPartsChange: (parts: FilePart[]) => void,
  totalCount: number
) {
  const addPart = useCallback(() => {
    onPartsChange([...parts, { id: crypto.randomUUID(), count: 0 }]);
  }, [parts, onPartsChange]);

  const removePart = useCallback(
    (id: string) => {
      onPartsChange(parts.length === 1 ? parts : parts.filter((p) => p.id !== id));
    },
    [parts, onPartsChange]
  );

  const setCount = useCallback(
    (id: string, value: string) => {
      const num = parseInt(value) || 0;
      onPartsChange(parts.map((p) => (p.id === id ? { ...p, count: num } : p)));
    },
    [parts, onPartsChange]
  );

  const fillRemaining = useCallback(
    (id: string) => {
      const others = parts.reduce((s, p) => (p.id === id ? s : s + (p.count || 0)), 0);
      const fill = Math.max(0, totalCount - others);
      onPartsChange(parts.map((p) => (p.id === id ? { ...p, count: fill } : p)));
    },
    [parts, onPartsChange, totalCount]
  );

  const autoFill = useCallback(() => {
    const per = Math.ceil(totalCount / parts.length);
    onPartsChange(
      parts.map((p, i) => {
        const start = i * per;
        const end = Math.min(start + per, totalCount);
        return { ...p, count: Math.max(0, end - start) };
      })
    );
  }, [parts, onPartsChange, totalCount]);

  return { addPart, removePart, setCount, fillRemaining, autoFill };
}
