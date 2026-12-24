import { InvoiceEditor } from '@/features/preinvoice/invoice/components/invoice-editor';

interface EditPreInvoicePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditPreInvoicePage({ params }: EditPreInvoicePageProps) {
  const { id } = await params;
  return <InvoiceEditor invoiceId={id} />;
}
