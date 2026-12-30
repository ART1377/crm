'use client';

import { Download, X } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { CrossCheckPerson } from '../../types/contacts-cross-check';
import { ExportDialog } from './export-dialog';

interface BulkActionsProps {
  selectedCount: number;
  totalCount: number;
  visibleItems: CrossCheckPerson[];
  allItems: CrossCheckPerson[];
  selectedItems: CrossCheckPerson[];
  onExportSelected: () => void;
  onExportAll: () => void;
  onClearSelection: () => void;
}

export function BulkActions(props: BulkActionsProps) {
  const {
    selectedCount,
    visibleItems,
    allItems,
    selectedItems,
    onExportSelected,
    onExportAll,
    onClearSelection,
  } = props;

  return (
    <div className="bg-primary/5 border-primary/20 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">
          {selectedCount.toLocaleString('fa-IR')} مخاطب انتخاب شد
        </span>
        {selectedCount > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearSelection}
            className="h-7 gap-1 text-xs"
          >
            <X size={14} />
            لغو انتخاب
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ExportDialog
          visibleItems={visibleItems}
          allItems={allItems}
          selectedItems={selectedItems}
          trigger={
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={allItems.length === 0}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              خروجی ({visibleItems.length.toLocaleString('fa-IR')})
            </Button>
          }
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onExportAll}
          disabled={allItems.length === 0}
          className="gap-2"
        >
          <Download className="h-4 w-4" />
          ذخیره همه ({allItems.length.toLocaleString('fa-IR')})
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={onExportSelected}
          disabled={selectedCount === 0}
          className="gap-2"
        >
          <Download className="h-4 w-4" />
          ذخیره مخاطبین ({selectedCount.toLocaleString('fa-IR')})
        </Button>
      </div>
    </div>
  );
}
