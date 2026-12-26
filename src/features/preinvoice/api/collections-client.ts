import { INVOICES_STORAGE_KEY, tryWriteLocalList } from '../repositories/local-storage';
import type {
  SavedCompany,
  SavedInvoice,
  SavedInvoiceTemplate,
  SavedProduct,
  SavedUnit,
} from '../types/preinvoice';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    cache: 'no-store',
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'ارتباط با پایگاه داده انجام نشد.');
  return body as T;
}

async function refreshInvoiceBackup() {
  try {
    const invoices = await request<SavedInvoice[]>('/api/pre-invoices');
    tryWriteLocalList(INVOICES_STORAGE_KEY, invoices);
  } catch (error) {
    // The database remains the source of truth; an unavailable local backup must not undo a saved record.
    console.warn('Could not refresh the local pre-invoice backup:', error);
  }
}

export const preInvoiceDataClient = {
  invoices: {
    list: async () => {
      const invoices = await request<SavedInvoice[]>('/api/pre-invoices');
      tryWriteLocalList(INVOICES_STORAGE_KEY, invoices);
      return invoices;
    },
    byLead: (leadId: string) =>
      request<SavedInvoice[]>(`/api/pre-invoices?leadId=${encodeURIComponent(leadId)}`),
    create: async (invoice: SavedInvoice) => {
      const saved = await request<SavedInvoice>('/api/pre-invoices', {
        method: 'POST',
        body: JSON.stringify(invoice),
      });
      await refreshInvoiceBackup();
      return saved;
    },
    update: async (invoice: SavedInvoice) => {
      const saved = await request<SavedInvoice>(`/api/pre-invoices/${invoice.id}`, {
        method: 'PUT',
        body: JSON.stringify(invoice),
      });
      await refreshInvoiceBackup();
      return saved;
    },
    remove: async (id: string) => {
      const result = await request<{ success: boolean }>(`/api/pre-invoices/${id}`, {
        method: 'DELETE',
      });
      await refreshInvoiceBackup();
      return result;
    },
    setConverted: async (id: string, isConvertedToInvoice: boolean) => {
      const saved = await request<SavedInvoice>(`/api/pre-invoices/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isConvertedToInvoice }),
      });
      await refreshInvoiceBackup();
      return saved;
    },
  },
  companies: {
    list: () => request<SavedCompany[]>('/api/pre-invoices/data/companies'),
    replace: (items: SavedCompany[]) =>
      request('/api/pre-invoices/data/companies', {
        method: 'PUT',
        body: JSON.stringify({ items }),
      }),
  },
  products: {
    list: () => request<SavedProduct[]>('/api/pre-invoices/data/products'),
    replace: (items: SavedProduct[]) =>
      request('/api/pre-invoices/data/products', {
        method: 'PUT',
        body: JSON.stringify({ items }),
      }),
  },
  units: {
    list: () => request<SavedUnit[]>('/api/pre-invoices/data/units'),
    replace: (items: SavedUnit[]) =>
      request('/api/pre-invoices/data/units', { method: 'PUT', body: JSON.stringify({ items }) }),
  },
  templates: {
    list: () => request<SavedInvoiceTemplate[]>('/api/pre-invoices/data/templates'),
    replace: (items: SavedInvoiceTemplate[]) =>
      request('/api/pre-invoices/data/templates', {
        method: 'PUT',
        body: JSON.stringify({ items }),
      }),
  },
};
