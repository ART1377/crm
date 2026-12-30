'use client';

import { Plus, Trash2, Wand2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { usePartsEditor } from '../../hooks/use-parts-editor';
import type { FilePart } from '../../utils/export-split';

interface PartsProps {
  parts: FilePart[];
  onPartsChange: (parts: FilePart[]) => void;
  totalCount: number;
}

export function ExportDialogParts({ parts, onPartsChange, totalCount }: PartsProps) {
  const assigned = parts.reduce((s, p) => s + (p.count || 0), 0);
  const remaining = totalCount - assigned;
  const { addPart, removePart, setCount, fillRemaining, autoFill } = usePartsEditor(
    parts,
    onPartsChange,
    totalCount
  );

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <Label className="text-muted-foreground text-xs font-medium">
          فایل‌ها ({parts.length})
        </Label>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={autoFill}
            className="text-muted-foreground hover:text-foreground h-7 gap-1 rounded-lg text-[11px]"
          >
            تقسیم مساوی
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={addPart}
            className="text-primary hover:bg-primary/10 h-7 gap-1 rounded-lg text-[11px]"
          >
            <Plus className="h-3 w-3" />
            فایل جدید
          </Button>
        </div>
      </div>

      <div className="space-y-1.5">
        {parts.map((part, index) => (
          <div key={part.id} className="flex items-center gap-1.5">
            <span className="text-muted-foreground w-14 shrink-0 text-[11px]">
              فایل {index + 1}
            </span>
            <Input
              type="number"
              min="0"
              max={totalCount}
              value={part.count || ''}
              onChange={(e) => setCount(part.id, e.target.value)}
              placeholder="تعداد"
              className="h-9 rounded-lg border-2 text-center text-xs"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => fillRemaining(part.id)}
              className="h-8 w-8 shrink-0 border-amber-200 text-amber-600 hover:bg-amber-50 hover:text-amber-700"
              title="پر کردن با تعداد باقی‌مانده"
            >
              <Wand2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => removePart(part.id)}
              disabled={parts.length === 1}
              className="text-muted-foreground hover:text-destructive h-8 w-8 shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
      </div>

      <div className="bg-muted/30 flex items-center justify-between rounded-lg px-3 py-2 text-[11px]">
        <span className="text-muted-foreground">
          تخصیص: {assigned.toLocaleString('fa-IR')} از {totalCount.toLocaleString('fa-IR')}
        </span>
        {remaining > 0 && (
          <span className="text-amber-600">{remaining.toLocaleString('fa-IR')} باقی‌مانده</span>
        )}
        {remaining === 0 && assigned > 0 && <span className="text-emerald-600">✓ کامل</span>}
        {remaining < 0 && (
          <span className="text-red-600">
            ⚠️ {Math.abs(remaining).toLocaleString('fa-IR')} بیشتر
          </span>
        )}
      </div>
    </div>
  );
}
