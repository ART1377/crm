import type { CommissionInvoiceInput } from '@/features/leads/schemas/commission-invoices-schemas';

export const DEFAULT_VAT_RATE = 10;
export const NO_PREINVOICE = '__none__';
export const MAX_COMPANIES = 500;

export const DEFAULT_FORM: CommissionInvoiceInput = {
  performingCompany: '',
  clientCompany: '',
  invoiceDate: '',
  currency: 'TOMAN',
  amountBeforeVat: 0,
  amountAfterVat: 0,
  totalCommissionPercent: 3,
  companyCommissionPercent: 1.2,
  totalCommissionAmount: 0,
  companyCommissionAmount: 0,
  ourCommissionAmount: 0,
  notes: '',
};
