import apiClient from '@/config/axios';

export interface InvoiceMonthlyStats {
  month: string;
  count: number;
  total: number;
}

export interface TopBuyer {
  name: string;
  count: number;
  total: number;
}

export interface ProfitByLead {
  leadId: string | null;
  displayName: string;
  count: number;
  profit: number;
}

export interface TopProfitableInvoice {
  id: string;
  leadId: string | null;
  leadName: string;
  clientCompany: string;
  performingCompany: string;
  invoiceDate: string;
  currency: 'TOMAN' | 'RIAL';
  ourCommissionAmount: number;
  ourCommissionPercent: number;
}

export interface InvoiceAnalytics {
  // Pre-invoice (converted)
  totalCount: number;
  totalSales: number;
  totalTax: number;
  avgInvoice: number;
  monthly: InvoiceMonthlyStats[];
  topBuyers: TopBuyer[];
  // Commission (our profit)
  commissionCount: number;
  totalProfit: number;
  avgProfit: number;
  currency: 'TOMAN' | 'RIAL';
  mixedCurrencies: boolean;
  profitByLead: ProfitByLead[];
  topProfitableInvoices: TopProfitableInvoice[];
}

export const invoiceAnalyticsService = {
  async getAnalytics() {
    return apiClient.get('/pre-invoices/analytics') as Promise<InvoiceAnalytics>;
  },
};
