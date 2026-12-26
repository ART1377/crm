'use client';

import { useRef, useState } from 'react';

import { FileText, Upload, X } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface FileDropzoneProps {
  label: string;
  fileName?: string;
  count?: number;
  onFile: (file: File) => void;
  onClear: () => void;
  badge: string;
  badgeColor: string;
}

export function FileDropzone(props: FileDropzoneProps) {
  const { label, fileName, count, onFile, onClear, badge, badgeColor } = props;
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File | null | undefined) => {
    if (file) onFile(file);
  };

  return (
    <div>
      {fileName ? (
        <div className="border-primary/30 bg-primary/5 flex items-center justify-between gap-3 rounded-xl border p-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="bg-primary/10 flex size-9 shrink-0 items-center justify-center rounded-lg">
              <FileText className="text-primary size-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{fileName}</p>
              <p className="text-muted-foreground text-xs">
                {count?.toLocaleString('fa-IR')} شماره
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Badge variant="outline" className={badgeColor}>
              {badge}
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onClear}
              aria-label="حذف فایل"
            >
              <X size={16} />
            </Button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors',
            dragging
              ? 'border-primary bg-primary/5'
              : 'border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30'
          )}
        >
          <Upload className={cn('h-6 w-6', dragging ? 'text-primary' : 'text-muted-foreground')} />
          <p className="text-sm font-medium">{label}</p>
          <p className="text-muted-foreground text-xs">کلیک کنید یا فایل را اینجا رها کنید</p>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".vcf,.vcard,text/vcard,text/x-vcard,*/*"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
