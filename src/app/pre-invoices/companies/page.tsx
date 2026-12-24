import { redirect } from 'next/navigation';

export default function PreInvoiceCompaniesRedirect() {
  redirect('/pre-invoices/master-data?tab=companies');
}
