'use client';

import { Download, RotateCcw } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

import type { ExportPart } from '../../utils/export-split';

interface OutputProps {
  generatedParts: ExportPart[] | null;
  onGenerate: () => void;
  onDownloadPart: (part: ExportPart) => void;
  onReset: () => void;
  canGenerate: boolean;
}

export function ExportDialogOutput(props: OutputProps) {
  const { generatedParts, onGenerate, onDownloadPart, onReset, canGenerate } = props;

  if (generatedParts) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-muted-foreground text-xs font-medium">آماده دانلود</Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-muted-foreground hover:text-foreground h-7 gap-1 rounded-lg text-[11px]"
          >
            <RotateCcw className="h-3 w-3" />
            تنظیم مجدد
          </Button>
        </div>
        <div className="space-y-2">
          {generatedParts.map((part) => (
            <Button
              key={part.name}
              type="button"
              onClick={() => onDownloadPart(part)}
              className="group border-muted hover:border-primary/30 hover:bg-primary/5 flex w-full cursor-pointer items-center gap-1.5 rounded-xl border-2 bg-white px-3 py-2 text-xs font-medium shadow-sm transition-all hover:shadow-md"
            >
              <Download className="text-primary h-3.5 w-3.5 shrink-0" />
              <span className="text-muted-foreground group-hover:text-foreground truncate">
                {part.name}
              </span>
              <Badge variant="secondary" className="shrink-0 text-[10px]">
                {part.items.length}
              </Badge>
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <Button
      type="button"
      className="shadow-primary/20 hover:shadow-primary/30 h-11 w-full shrink-0 rounded-xl text-sm font-semibold shadow-lg transition-all hover:shadow-xl"
      onClick={onGenerate}
      disabled={!canGenerate}
    >
      <Download className="ml-2 h-4 w-4" />
      آماده‌سازی فایل‌ها
    </Button>
  );
}
