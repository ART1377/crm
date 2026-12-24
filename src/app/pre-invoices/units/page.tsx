import { redirect } from 'next/navigation';

export default function PreInvoiceUnitsRedirect() {
  redirect('/pre-invoices/master-data?tab=units');
}
