'use client';

import { Download, X } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface BulkActionsProps {
  selectedCount: number;
  totalCount: number;
  onExportSelected: () => void;
  onExportAll: () => void;
  onClearSelection: () => void;
}

export function BulkActions(props: BulkActionsProps) {
  const { selectedCount, totalCount, onExportSelected, onExportAll, onClearSelection } = props;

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
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onExportAll}
          disabled={totalCount === 0}
        >
          <Download size={14} />
          خروجی همه ({totalCount.toLocaleString('fa-IR')})
        </Button>
        <Button type="button" size="sm" onClick={onExportSelected} disabled={selectedCount === 0}>
          <Download size={14} />
          خروجی انتخاب‌شده ({selectedCount.toLocaleString('fa-IR')})
        </Button>
      </div>
    </div>
  );
}
