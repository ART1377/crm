export type PaymentCondition = 'unspecified' | 'cash' | 'non-cash';

export type OutputTemplate = 'original';

export type CompanyRole = 'seller' | 'buyer' | 'both';

export interface PartyDetails {
  name: string;
  economicNumber: string;
  registrationNumber: string;
  postalCode: string;
  nationalId: string;
  address: string;
  phone: string;
}

export interface SavedCompany {
  id: string;
  role: CompanyRole;
  details: PartyDetails;
}

export interface SavedUnit {
  id: string;
  value: string;
}

export type ProductKind = 'goods' | 'service';

export interface SavedProduct {
  id: string;
  title: string;
  code: string;
  unit: string;
  kind: ProductKind;
  createdAt: string;
  updatedAt: string;
}

export interface SavedInvoice {
  id: string;
  customerName: string;
  draft: InvoiceDraft;
  leadId?: string | null;
  isConvertedToInvoice?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SavedInvoiceTemplate {
  id: string;
  name: string;
  draft: InvoiceDraft;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  code: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discount: number;
}

export interface InvoiceDraft {
  invoiceNumber: string;
  issueDate: string;
  color: string;
  outputTemplate: OutputTemplate;
  seller: PartyDetails;
  buyer: PartyDetails;
  items: InvoiceItem[];
  notes: string;
  paymentCondition: PaymentCondition;
}

export interface ItemTotals {
  gross: number;
  discount: number;
  net: number;
  tax: number;
  total: number;
}

export interface InvoiceTotals extends ItemTotals {
  items: ItemTotals[];
}

export type ExportFormat = 'excel' | 'pdf';
