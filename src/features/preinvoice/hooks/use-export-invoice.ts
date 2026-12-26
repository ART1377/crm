'use client';

import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { downloadInvoice } from '../api/export-client';
import type { ExportFormat, InvoiceDraft } from '../types/preinvoice';

export function useExportInvoice() {
  return useMutation({
    mutationFn: ({ format, draft }: { format: ExportFormat; draft: InvoiceDraft }) =>
      downloadInvoice(format, draft),
    onSuccess: (_, { format }) => {
      toast.success(
        format === 'excel' ? 'فایل Excel آماده و دانلود شد.' : 'فایل PDF آماده و دانلود شد.'
      );
    },
    onError: (error: Error) => {
      toast.error(error.message || 'ساخت فایل با خطا روبه‌رو شد.');
    },
  });
}
