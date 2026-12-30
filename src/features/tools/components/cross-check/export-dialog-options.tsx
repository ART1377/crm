'use client';

import { FileSpreadsheet, FileText } from 'lucide-react';

import { Label } from '@/components/ui/label';

import type { Scope } from '../../utils/export-split';

interface OptionsProps {
  scope: Scope;
  scopeOptions: Array<{ value: Scope; label: string; count: number }>;
  onScopeChange: (scope: Scope) => void;
  format: 'txt' | 'csv';
  onFormatChange: (format: 'txt' | 'csv') => void;
}

export function ExportDialogOptions(props: OptionsProps) {
  const { scope, scopeOptions, onScopeChange, format, onFormatChange } = props;

  return (
    <>
      <div className="space-y-2">
        <Label className="text-muted-foreground text-xs font-medium">محدوده</Label>
        <div className="flex gap-2">
          {scopeOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onScopeChange(opt.value)}
              disabled={opt.count === 0}
              className={`flex flex-1 flex-col items-center gap-1 rounded-xl border-2 p-2.5 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                scope === opt.value
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-muted text-muted-foreground hover:border-primary/30'
              }`}
            >
              <span>{opt.label}</span>
              <span className="text-[10px] opacity-70">({opt.count.toLocaleString('fa-IR')})</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-muted-foreground text-xs font-medium">فرمت خروجی</Label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onFormatChange('txt')}
            className={`flex items-center justify-center gap-2 rounded-xl border-2 p-3 text-sm font-medium transition-all ${
              format === 'txt'
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-muted text-muted-foreground hover:border-primary/30'
            }`}
          >
            <FileText className="h-4 w-4" /> TXT
          </button>
          <button
            type="button"
            onClick={() => onFormatChange('csv')}
            className={`flex items-center justify-center gap-2 rounded-xl border-2 p-3 text-sm font-medium transition-all ${
              format === 'csv'
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-muted text-muted-foreground hover:border-primary/30'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" /> CSV
          </button>
        </div>
      </div>
    </>
  );
}
