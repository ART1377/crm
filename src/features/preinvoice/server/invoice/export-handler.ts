import { invoiceDraftSchema } from '@/features/preinvoice/schemas/invoice.schema';
import type { ExportFormat } from '@/features/preinvoice/types/preinvoice';
import { convertWorkbookToPdf, LibreOfficeUnavailableError } from './pdf-converter';
import { buildInvoiceWorkbook } from './template-writer';

const MAX_REQUEST_BYTES = 64 * 1024;

function fileResponse(bytes: Uint8Array, format: ExportFormat, fileName: string): Response {
  const extension = format === 'excel' ? 'xlsx' : 'pdf';
  const contentType =
    format === 'excel'
      ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : 'application/pdf';

  const encodedName = encodeURIComponent(`${fileName}.${extension}`);
  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${fileName}.${extension}"; filename*=UTF-8''${encodedName}`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function safeFileName(invoiceNumber: string): string {
  const latinDigits = invoiceNumber.replace(/[۰-۹]/g, (digit) =>
    String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))
  );
  const cleaned = latinDigits
    .normalize('NFKC')
    .replace(/[^a-zA-Z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return cleaned ? `pre-invoice-${cleaned}` : 'pre-invoice';
}

export async function handleInvoiceExport(
  request: Request,
  format: ExportFormat
): Promise<Response> {
  try {
    const contentLength = Number(request.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
      return Response.json({ message: 'حجم اطلاعات ارسالی بیش از حد مجاز است.' }, { status: 413 });
    }

    const requestBody = await request.text();
    if (Buffer.byteLength(requestBody, 'utf8') > MAX_REQUEST_BYTES) {
      return Response.json({ message: 'حجم اطلاعات ارسالی بیش از حد مجاز است.' }, { status: 413 });
    }

    let payload: unknown;
    try {
      payload = JSON.parse(requestBody) as unknown;
    } catch {
      return Response.json({ message: 'اطلاعات ارسالی قابل خواندن نیست.' }, { status: 400 });
    }

    const parsed = invoiceDraftSchema.safeParse(payload);
    if (!parsed.success) {
      return Response.json(
        {
          message: parsed.error.issues[0]?.message ?? 'اطلاعات پیش‌فاکتور معتبر نیست.',
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
        { status: 422 }
      );
    }

    const workbook = await buildInvoiceWorkbook(parsed.data);
    const fileName = safeFileName(parsed.data.invoiceNumber);

    if (format === 'excel') return fileResponse(workbook, 'excel', fileName);

    const pdf = await convertWorkbookToPdf(workbook, fileName, request.signal);
    return fileResponse(pdf, 'pdf', fileName);
  } catch (error) {
    if (request.signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
      return new Response(null, { status: 499 });
    }
    if (error instanceof LibreOfficeUnavailableError) {
      return Response.json(
        {
          message:
            'برای خروجی PDF باید LibreOffice روی سیستم نصب باشد. راهنمای نصب در فایل README پروژه آمده است.',
          code: 'LIBREOFFICE_REQUIRED',
        },
        { status: 503 }
      );
    }

    console.error('Invoice export failed:', error);
    return Response.json(
      {
        message:
          error instanceof Error ? error.message : 'ساخت خروجی با خطای غیرمنتظره روبه‌رو شد.',
      },
      { status: 500 }
    );
  }
}
