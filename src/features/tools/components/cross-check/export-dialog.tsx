'use client';

import { useState } from 'react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

import type { CrossCheckPerson } from '../../types/contacts-cross-check';
import {
  type ExportPart,
  type FilePart,
  generateExportParts,
  type Scope,
  type SplitMode,
} from '../../utils/export-split';
import { type ColumnKey, exportToCsv, exportToText } from '../../utils/export-utils';

import { ExportDialogColumns } from './export-dialog-columns';
import { ExportDialogOptions } from './export-dialog-options';
import { ExportDialogOutput } from './export-dialog-output';
import { ExportDialogSplit } from './export-dialog-split';

interface ExportDialogProps {
  visibleItems: CrossCheckPerson[];
  allItems: CrossCheckPerson[];
  selectedItems?: CrossCheckPerson[];
  trigger: React.ReactNode;
}

export function ExportDialog(props: ExportDialogProps) {
  const { visibleItems, allItems, selectedItems = [], trigger } = props;
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<Scope>('visible');
  const [format, setFormat] = useState<'csv' | 'txt'>('txt');
  const [columns, setColumns] = useState<ColumnKey[]>(['phones', 'nameA', 'nameB', 'status']);
  const [splitMode, setSplitMode] = useState<SplitMode>('auto');
  const [splitCount, setSplitCount] = useState('1');
  const [parts, setParts] = useState<FilePart[]>([{ id: crypto.randomUUID(), count: 0 }]);
  const [generatedParts, setGeneratedParts] = useState<ExportPart[] | null>(null);

  const itemsByScope: Record<Scope, CrossCheckPerson[]> = {
    visible: visibleItems,
    all: allItems,
    selected: selectedItems,
  };
  const currentItems = itemsByScope[scope];
  const totalCount = currentItems.length;

  const scopeOptions: Array<{ value: Scope; label: string; count: number }> = [
    { value: 'visible', label: 'فیلتر شده', count: visibleItems.length },
    { value: 'all', label: 'همه', count: allItems.length },
    ...(selectedItems.length > 0
      ? [{ value: 'selected' as Scope, label: 'انتخاب‌شده', count: selectedItems.length }]
      : []),
  ];

  const resetSplitState = () => {
    setParts([{ id: crypto.randomUUID(), count: 0 }]);
    setSplitCount('1');
    setGeneratedParts(null);
  };

  const handleScopeChange = (next: Scope) => {
    setScope(next);
    resetSplitState();
  };

  const handleGenerate = () => {
    if (currentItems.length === 0) return;
    const splitNumber = parseInt(splitCount) || 1;
    setGeneratedParts(generateExportParts(currentItems, splitMode, splitNumber, parts));
  };

  const handleDownload = (part: ExportPart) => {
    if (format === 'txt') exportToText(part.items, columns, part.name);
    else exportToCsv(part.items, columns, part.name);
  };

  const assigned = parts.reduce((s, p) => s + (p.count || 0), 0);
  const canGenerate =
    columns.length > 0 &&
    totalCount > 0 &&
    (splitMode === 'auto' || (assigned > 0 && assigned <= totalCount));

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) resetSplitState();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] max-w-md! flex-col overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle className="text-lg font-bold">تنظیمات خروجی</DialogTitle>
        </DialogHeader>
        <div className="flex-1 space-y-5 overflow-y-auto px-1">
          <ExportDialogOptions
            scope={scope}
            scopeOptions={scopeOptions}
            onScopeChange={handleScopeChange}
            format={format}
            onFormatChange={setFormat}
          />
          <ExportDialogSplit
            mode={splitMode}
            onModeChange={setSplitMode}
            splitCount={splitCount}
            onSplitCountChange={setSplitCount}
            parts={parts}
            onPartsChange={setParts}
            totalCount={totalCount}
          />
          <ExportDialogColumns columns={columns} onColumnsChange={setColumns} />
          <ExportDialogOutput
            generatedParts={generatedParts}
            onGenerate={handleGenerate}
            onDownloadPart={handleDownload}
            onReset={() => setGeneratedParts(null)}
            canGenerate={canGenerate}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
