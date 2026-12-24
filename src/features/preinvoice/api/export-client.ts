import type { ExportFormat, InvoiceDraft } from '../types/preinvoice';

interface ExportError {
  message?: string;
  code?: string;
}

export async function downloadInvoice(format: ExportFormat, draft: InvoiceDraft): Promise<void> {
  const response = await fetch(`/api/pre-invoices/export/${format}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  });

  if (!response.ok) {
    let errorMessage = 'ساخت فایل با خطا روبه‌رو شد.';
    try {
      const error = (await response.json()) as ExportError;
      if (error.message) errorMessage = error.message;
    } catch {
      // Keep the generic error when the server does not return JSON.
    }
    throw new Error(errorMessage);
  }

  const file = await response.blob();
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  const fileExtension = format === 'excel' ? 'xlsx' : 'pdf';
  const invoiceNumber = draft.invoiceNumber.trim().replace(/[^\p{L}\p{N}-]+/gu, '-');

  anchor.href = url;
  anchor.download = `pre-invoice-${invoiceNumber || 'draft'}.${fileExtension}`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
