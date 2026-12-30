'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import { ALL_COLUMNS, type ColumnKey } from '../../utils/export-utils';

interface ColumnsProps {
  columns: ColumnKey[];
  onColumnsChange: (columns: ColumnKey[]) => void;
}

export function ExportDialogColumns({ columns, onColumnsChange }: ColumnsProps) {
  const allSelected = columns.length === ALL_COLUMNS.length;

  const toggleAll = () => onColumnsChange(allSelected ? [] : ALL_COLUMNS.map((c) => c.key));
  const toggleOne = (key: ColumnKey) =>
    onColumnsChange(columns.includes(key) ? columns.filter((k) => k !== key) : [...columns, key]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <Label className="text-muted-foreground text-xs font-medium">ستون‌ها</Label>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggleAll}
          className="text-muted-foreground hover:text-foreground h-7 gap-1 rounded-lg text-[11px]"
        >
          {allSelected ? 'حذف همه' : 'انتخاب همه'}
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {ALL_COLUMNS.map((col) => (
          <label
            key={col.key}
            className={`flex cursor-pointer items-center gap-2 rounded-lg border-2 p-2.5 transition-all ${
              columns.includes(col.key)
                ? 'border-primary/30 bg-primary/5'
                : 'bg-muted/30 hover:bg-muted/50 border-transparent'
            }`}
          >
            <Checkbox
              checked={columns.includes(col.key)}
              onCheckedChange={() => toggleOne(col.key)}
            />
            <span className="text-xs">{col.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
