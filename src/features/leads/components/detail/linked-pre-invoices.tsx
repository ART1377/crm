'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  LoaderCircle,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { DeleteConfirmDialog } from '@/components/shared/delete-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { sortByJalaliIssueDate } from '@/features/leads/utils/issue-date-sorting';
import { preInvoiceDataClient } from '@/features/preinvoice/api/collections-client';
import { downloadInvoice } from '@/features/preinvoice/api/export-client';
import type { ExportFormat, SavedInvoice } from '@/features/preinvoice/types/preinvoice';
import { calculateInvoiceTotals } from '@/features/preinvoice/utils/calculations';
import { InvoiceColorButton } from './invoice-color-button';

function formatMoney(value: number) {
  return `${Math.round(value).toLocaleString('fa-IR')} ریال`;
}

export function LinkedPreInvoicesCard({
  leadId,
  leadName,
  onCreateCommissionInvoice,
}: {
  leadId: string;
  leadName: string;
  onCreateCommissionInvoice?: (invoice: SavedInvoice) => void;
}) {
  const queryClient = useQueryClient();
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState<SavedInvoice | null>(null);
  const [deleting, setDeleting] = useState(false);
  const {
    data: invoices = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['lead-pre-invoices', leadId],
    queryFn: () => preInvoiceDataClient.invoices.byLead(leadId),
  });

  const sortedInvoices = useMemo(
    () =>
      sortByJalaliIssueDate(
        invoices,
        (invoice) => invoice.draft.issueDate,
        (invoice) => invoice.createdAt
      ),
    [invoices]
  );

  const exportInvoice = async (invoice: SavedInvoice, format: ExportFormat) => {
    if (exportingKey) return;
    const key = `${invoice.id}:${format}`;
    setExportingKey(key);
    const toastId = toast.loading(`در حال ساخت فایل ${format === 'excel' ? 'Excel' : 'PDF'}...`);
    try {
      await downloadInvoice(format, invoice.draft);
      toast.success(`فایل ${format === 'excel' ? 'Excel' : 'PDF'} پیش‌فاکتور آماده و دانلود شد.`, {
        id: toastId,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ساخت فایل پیش‌فاکتور انجام نشد.', {
        id: toastId,
      });
    } finally {
      setExportingKey(null);
    }
  };

  const confirmDeleteInvoice = async () => {
    if (!invoiceToDelete || deleting) return;
    setDeleting(true);
    try {
      await preInvoiceDataClient.invoices.remove(invoiceToDelete.id);
      await queryClient.invalidateQueries({ queryKey: ['lead-pre-invoices', leadId] });
      toast.success('پیش‌فاکتور حذف شد.');
      setInvoiceToDelete(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'حذف پیش‌فاکتور انجام نشد.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
            <FileText className="size-4" />
          </span>
          <div>
            <CardTitle>پیش‌فاکتورهای مرتبط</CardTitle>
            <p className="text-muted-foreground mt-1 text-xs">
              پیش‌فاکتورهای ذخیره‌شده برای {leadName} · جدیدترین تاریخ صدور در ابتدا
            </p>
          </div>
        </div>
        <Button size="sm" asChild>
          <Link href={`/pre-invoices?leadId=${encodeURIComponent(leadId)}`}>
            <FilePlus2 className="size-4" /> ثبت پیش‌فاکتور
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="bg-muted/50 h-20 animate-pulse rounded-xl" />
        ) : isError ? (
          <p className="bg-destructive/5 text-destructive rounded-lg p-3 text-xs">
            دریافت پیش‌فاکتورهای مرتبط انجام نشد.
          </p>
        ) : invoices.length ? (
          <div className="space-y-2">
            {sortedInvoices.map((invoice: SavedInvoice) => {
              const totals = calculateInvoiceTotals(invoice.draft);
              return (
                <div
                  key={invoice.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                    invoice.isConvertedToInvoice
                      ? 'border-emerald-500/30 bg-emerald-500/[0.025]'
                      : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold">{invoice.customerName}</p>
                      <InvoiceColorButton
                        invoice={invoice}
                        onUpdated={() =>
                          queryClient.invalidateQueries({ queryKey: ['lead-pre-invoices', leadId] })
                        }
                      />
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${
                          invoice.isConvertedToInvoice
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : 'bg-sky-500/10 text-sky-700 dark:text-sky-400'
                        }`}
                      >
                        {invoice.isConvertedToInvoice ? <CheckCircle2 className="size-3" /> : null}
                        {invoice.isConvertedToInvoice ? 'تبدیل‌شده به فاکتور' : 'پیش‌فاکتور'}
                      </span>
                    </div>
                    <p className="text-muted-foreground mt-1 text-[11px]">
                      {invoice.draft.issueDate} · خریدار: {invoice.draft.buyer.name || 'ثبت نشده'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold tabular-nums">
                      {formatMoney(totals.total)}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={exportingKey !== null || deleting}
                      onClick={() => void exportInvoice(invoice, 'excel')}
                    >
                      {exportingKey === `${invoice.id}:excel` ? (
                        <LoaderCircle className="size-3.5 animate-spin" />
                      ) : (
                        <FileSpreadsheet className="size-3.5" />
                      )}
                      Excel
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={exportingKey !== null || deleting}
                      onClick={() => void exportInvoice(invoice, 'pdf')}
                    >
                      {exportingKey === `${invoice.id}:pdf` ? (
                        <LoaderCircle className="size-3.5 animate-spin" />
                      ) : (
                        <FileText className="size-3.5" />
                      )}
                      PDF
                    </Button>
                    {onCreateCommissionInvoice ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onCreateCommissionInvoice(invoice)}
                      >
                        <FilePlus2 className="size-3.5" /> ثبت فاکتور از این پیش‌فاکتور
                      </Button>
                    ) : null}
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/pre-invoices/invoice/${invoice.id}`}>
                        ویرایش <ExternalLink className="size-3.5" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`حذف پیش‌فاکتور ${invoice.draft.invoiceNumber || invoice.customerName}`}
                      title="حذف پیش‌فاکتور"
                      disabled={deleting || exportingKey !== null}
                      onClick={() => setInvoiceToDelete(invoice)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed p-6 text-center">
            <FileText className="text-muted-foreground/60 mx-auto size-6" />
            <p className="mt-2 text-sm font-semibold">
              هنوز پیش‌فاکتوری به این مشتری متصل نشده است
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              با ثبت پیش‌فاکتور از همین بخش، ارتباط آن با این سرنخ به‌صورت خودکار ذخیره می‌شود.
            </p>
          </div>
        )}
      </CardContent>
      <DeleteConfirmDialog
        open={invoiceToDelete !== null}
        onClose={() => {
          if (!deleting) setInvoiceToDelete(null);
        }}
        onConfirm={() => {
          void confirmDeleteInvoice();
        }}
        title="حذف پیش‌فاکتور"
        description={
          invoiceToDelete
            ? `آیا از حذف ${invoiceToDelete.draft.invoiceNumber ? `پیش‌فاکتور ${invoiceToDelete.draft.invoiceNumber}` : invoiceToDelete.customerName} اطمینان داری؟ این عملیات قابل بازگشت نیست.`
            : 'آیا از حذف این پیش‌فاکتور اطمینان داری؟'
        }
        isPending={deleting}
      />
    </Card>
  );
}
