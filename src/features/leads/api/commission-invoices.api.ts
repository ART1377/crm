import type {
  CommissionInvoiceInput,
  CommissionInvoiceRecord,
} from '../schemas/commission-invoices-schemas';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'درخواست انجام نشد.');
  return body as T;
}

export const commissionInvoicesService = {
  getByLead: (leadId: string) =>
    request<CommissionInvoiceRecord[]>(`/api/leads/${leadId}/commission-invoices`),
  create: (leadId: string, data: CommissionInvoiceInput) =>
    request<CommissionInvoiceRecord>(`/api/leads/${leadId}/commission-invoices`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: CommissionInvoiceInput) =>
    request<CommissionInvoiceRecord>(`/api/commission-invoices/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    request<{ success: boolean }>(`/api/commission-invoices/${id}`, { method: 'DELETE' }),
};
