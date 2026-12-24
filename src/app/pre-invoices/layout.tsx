import { PreInvoiceDataProvider } from '@/features/preinvoice/providers/preinvoice-data-provider';
import type { ReactNode } from 'react';
import 'react-day-picker/style.css';
import './preinvoice.css';

export default function PreInvoicesLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <PreInvoiceDataProvider>
      <div className="crm-preinvoice-root h-full min-h-0 overflow-y-auto">{children}</div>
    </PreInvoiceDataProvider>
  );
}
