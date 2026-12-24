import { handleInvoiceExport } from '@/features/preinvoice/server/invoice/export-handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  return handleInvoiceExport(request, 'excel');
}
