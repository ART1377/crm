'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import type { FilePart, SplitMode } from '../../utils/export-split';
import { ExportDialogParts } from './export-dialog-parts';

interface SplitProps {
  mode: SplitMode;
  onModeChange: (mode: SplitMode) => void;
  splitCount: string;
  onSplitCountChange: (value: string) => void;
  parts: FilePart[];
  onPartsChange: (parts: FilePart[]) => void;
  totalCount: number;
}

export function ExportDialogSplit(props: SplitProps) {
  const { mode, onModeChange, splitCount, onSplitCountChange, parts, onPartsChange, totalCount } =
    props;
  const splitNumber = parseInt(splitCount) || 1;
  const perFile = Math.ceil(totalCount / splitNumber);

  return (
    <>
      <div className="space-y-2">
        <Label className="text-muted-foreground text-xs font-medium">حالت تقسیم</Label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onModeChange('auto')}
            className={`flex items-center justify-center gap-2 rounded-xl border-2 p-2.5 text-xs font-medium transition-all ${
              mode === 'auto'
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-muted text-muted-foreground hover:border-primary/30'
            }`}
          >
            تقسیم خودکار
          </button>
          <button
            type="button"
            onClick={() => onModeChange('custom')}
            className={`flex items-center justify-center gap-2 rounded-xl border-2 p-2.5 text-xs font-medium transition-all ${
              mode === 'custom'
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-muted text-muted-foreground hover:border-primary/30'
            }`}
          >
            تعداد اختصاصی
          </button>
        </div>
      </div>

      {mode === 'auto' && (
        <div className="space-y-2">
          <Label className="text-muted-foreground text-xs font-medium">تعداد فایل‌ها</Label>
          <Input
            type="number"
            min="1"
            max={totalCount}
            value={splitCount}
            onChange={(e) => onSplitCountChange(e.target.value || '1')}
            className="h-11 rounded-xl border-2 text-center text-sm"
          />
          {splitNumber > 1 && (
            <p className="text-muted-foreground text-center text-[11px]">
              ≈ {perFile} مخاطب در هر فایل
            </p>
          )}
        </div>
      )}

      {mode === 'custom' && (
        <ExportDialogParts parts={parts} onPartsChange={onPartsChange} totalCount={totalCount} />
      )}
    </>
  );
}
