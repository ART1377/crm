'use client';

import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/features/preinvoice/components/ui/button';
import {
  Download,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  LoaderCircle,
  Save,
} from 'lucide-react';
import type { ExportFormat } from '../../types/preinvoice';

interface InvoiceHeaderProps {
  exporting: ExportFormat | null;
  saving: boolean;
  isSaved: boolean;
  onSave: () => void;
  onExport: (format: ExportFormat) => void;
}

export function InvoiceHeader({
  exporting,
  saving,
  isSaved,
  onSave,
  onExport,
}: InvoiceHeaderProps) {
  const title = isSaved ? 'ویرایش پیش‌فاکتور' : 'صدور پیش‌فاکتور جدید';

  return (
    <PageHeader
      title={title}
      description="مشخصات طرفین و اقلام را وارد کن؛ محاسبات به‌صورت خودکار انجام می‌شوند و می‌توانی خروجی Excel یا PDF بگیری."
      className="mt-3 mb-5 lg:mt-3"
      actions={
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="border-border bg-muted text-muted-foreground inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium">
            {isSaved ? <FileCheck2 className="size-3.5" /> : <FilePlus2 className="size-3.5" />}
            {isSaved ? 'سند ذخیره‌شده' : 'پیش‌نویس جدید'}
          </span>
          <Button
            type="button"
            size="md"
            onClick={onSave}
            disabled={saving || exporting !== null}
            className="min-w-[136px]"
          >
            {saving ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            {isSaved ? 'ذخیره تغییرات' : 'ذخیره پیش‌فاکتور'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => onExport('excel')}
            disabled={exporting !== null || saving}
          >
            {exporting === 'excel' ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="size-4" />
            )}
            خروجی اکسل
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => onExport('pdf')}
            disabled={exporting !== null || saving}
          >
            {exporting === 'pdf' ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <FileText className="size-4" />
            )}
            خروجی PDF
            <Download className="size-3.5 opacity-55" />
          </Button>
        </div>
      }
    />
  );
}
