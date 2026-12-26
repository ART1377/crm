'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { PREINVOICE_QUERY_KEY } from '@/lib/query-keys';

import { preInvoiceDataClient } from '../api/collections-client';
import { downloadInvoice } from '../api/export-client';
import type { ExportFormat, InvoiceDraft, SavedInvoice } from '../types/preinvoice';

const INVOICES_KEY = [PREINVOICE_QUERY_KEY, 'invoices'] as const;

export function useInvoices() {
  return useQuery({
    queryKey: INVOICES_KEY,
    queryFn: () => preInvoiceDataClient.invoices.list(),
    staleTime: 30 * 1000,
  });
}

export function useInvoicesByLead(leadId: string) {
  return useQuery({
    queryKey: [PREINVOICE_QUERY_KEY, 'invoices', 'by-lead', leadId],
    queryFn: () => preInvoiceDataClient.invoices.byLead(leadId),
    enabled: !!leadId,
    staleTime: 30 * 1000,
  });
}

export function useSaveInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invoice: SavedInvoice) => preInvoiceDataClient.invoices.update(invoice),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INVOICES_KEY });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'ذخیره پیش‌فاکتور انجام نشد.');
    },
  });
}

export function useDeleteInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => preInvoiceDataClient.invoices.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INVOICES_KEY });
      toast.success('پیش‌فاکتور حذف شد.');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'حذف پیش‌فاکتور انجام نشد.');
    },
  });
}

export function useToggleConverted() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invoice: SavedInvoice) =>
      preInvoiceDataClient.invoices.setConverted(
        invoice.id,
        !Boolean(invoice.isConvertedToInvoice)
      ),
    onSuccess: (_, invoice) => {
      queryClient.invalidateQueries({ queryKey: INVOICES_KEY });
      toast.success(
        !invoice.isConvertedToInvoice
          ? 'این پیش‌فاکتور به‌عنوان فاکتور‌شده علامت خورد.'
          : 'وضعیت سند به پیش‌فاکتور برگشت.'
      );
    },
    onError: (error: Error) => {
      toast.error(error.message || 'تغییر وضعیت سند انجام نشد.');
    },
  });
}

export function useDuplicateInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invoice: SavedInvoice) => {
      const now = new Date().toISOString();
      const clone: SavedInvoice = {
        ...invoice,
        id: crypto.randomUUID(),
        customerName: `${invoice.customerName} - نسخه کپی`,
        draft: { ...invoice.draft, invoiceNumber: '' },
        leadId: null,
        isConvertedToInvoice: false,
        createdAt: now,
        updatedAt: now,
      };
      return preInvoiceDataClient.invoices.create(clone);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INVOICES_KEY });
      toast.success('نسخه کپی پیش‌فاکتور در پایگاه‌داده ذخیره شد. شماره سند در نسخه کپی خالی است.');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'ساخت نسخه کپی انجام نشد.');
    },
  });
}

export function useExportInvoice() {
  return useMutation({
    mutationFn: ({
      format,
      draft,
    }: {
      format: ExportFormat;
      draft: InvoiceDraft;
      label?: string;
    }) => downloadInvoice(format, draft),
    onSuccess: (_, { format, label }) => {
      const prefix = format === 'excel' ? 'فایل Excel' : 'فایل PDF';
      toast.success(label ? `${prefix} «${label}» آماده شد.` : `${prefix} آماده و دانلود شد.`);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'خروجی گرفتن با خطا روبه‌رو شد.');
    },
  });
}
