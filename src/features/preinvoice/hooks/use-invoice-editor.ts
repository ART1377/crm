'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import toast from 'react-hot-toast';

import { invoiceDraftSchema } from '../schemas/invoice.schema';
import type { ExportFormat } from '../types/preinvoice';
import { calculateInvoiceTotals } from '../utils/calculations';
import { formatJalaliDate } from '../utils/persian-date';
import { numberToPersianWords } from '../utils/persian-words';
import { useCompanies } from './use-companies';
import { useCrmLeads } from './use-crm-leads';
import { useInvoiceCompanyCreate } from './use-invoice-company-create';
import { useInvoiceDraft } from './use-invoice-draft';
import { useInvoicePersist } from './use-invoice-persist';
import { useInvoiceProductSave } from './use-invoice-product-save';
import { useExportInvoice, useInvoices } from './use-invoices';
import { useProducts } from './use-products';
import { useUnits } from './use-units';

interface UseInvoiceEditorOptions {
  invoiceId?: string;
}

export function useInvoiceEditor({ invoiceId }: UseInvoiceEditorOptions) {
  const companiesQuery = useCompanies();
  const unitsQuery = useUnits();
  const productsQuery = useProducts();
  const invoicesQuery = useInvoices();
  const leadsQuery = useCrmLeads();
  const exportInvoice = useExportInvoice();

  const draftApi = useInvoiceDraft();
  const createCompany = useInvoiceCompanyCreate();
  const saveProductToCatalogue = useInvoiceProductSave();

  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(invoiceId ?? null);
  const [linkedLeadId, setLinkedLeadId] = useState('');
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const loadedContextRef = useRef<string | null>(null);

  const savedInvoices = invoicesQuery.data ?? [];
  const customerLeads = leadsQuery.data ?? [];
  const companies = companiesQuery.data ?? [];
  const units = unitsQuery.data ?? [];
  const products = productsQuery.data ?? [];

  const isInitializing =
    companiesQuery.isLoading ||
    unitsQuery.isLoading ||
    productsQuery.isLoading ||
    invoicesQuery.isLoading ||
    leadsQuery.isLoading;

  // Load existing invoice or initialize new draft, running once per route context.
  useEffect(() => {
    const context = invoiceId ?? 'new';
    if (loadedContextRef.current === context) return;

    if (invoiceId) {
      if (invoicesQuery.isLoading) return;
      loadedContextRef.current = context;
      const existing = savedInvoices.find((inv) => inv.id === invoiceId);
      if (existing) {
        draftApi.setDraft(existing.draft);
        setLinkedLeadId(existing.leadId ?? '');
        setActiveInvoiceId(existing.id);
      } else {
        setActiveInvoiceId(null);
        toast.error('پیش‌فاکتور موردنظر در فهرست ذخیره‌شده پیدا نشد.');
      }
      return;
    }

    if (leadsQuery.isLoading) return;
    loadedContextRef.current = context;
    const requestedLeadId = new URLSearchParams(window.location.search).get('leadId') ?? '';
    if (requestedLeadId) {
      const linkedLead = customerLeads.find((lead) => lead.id === requestedLeadId);
      if (linkedLead) setLinkedLeadId(linkedLead.id);
    }
    draftApi.setDraft({
      ...draftApi.draft,
      issueDate: draftApi.draft.issueDate || formatJalaliDate(new Date()),
    });
  }, [
    invoiceId,
    savedInvoices,
    customerLeads,
    invoicesQuery.isLoading,
    leadsQuery.isLoading,
    draftApi,
  ]);

  const { persistInvoice, saving } = useInvoicePersist({
    draft: draftApi.draft,
    activeInvoiceId,
    savedInvoices,
    invoiceId,
    onSaved: (id, leadId) => {
      setActiveInvoiceId(id);
      setLinkedLeadId(leadId);
      setSaveDialogOpen(false);
    },
  });

  const totals = useMemo(() => calculateInvoiceTotals(draftApi.draft), [draftApi.draft]);

  const amountInWords = useMemo(() => {
    // Invoice figures stay in Rial; only their written representation is converted to Toman.
    const roundedTomanTotal = Math.round(totals.total / 10);
    return Number.isSafeInteger(roundedTomanTotal) && roundedTomanTotal >= 0
      ? numberToPersianWords(roundedTomanTotal, 'تومان')
      : 'مبلغ از محدوده قابل محاسبه بیشتر است';
  }, [totals.total]);

  const exportFile = useCallback(
    async (format: ExportFormat) => {
      if (exporting || saving) return;
      const parsed = invoiceDraftSchema.safeParse(draftApi.draft);
      if (!parsed.success) {
        toast.error(parsed.error.issues[0]?.message ?? 'لطفاً اطلاعات پیش‌فاکتور را بررسی کن.');
        return;
      }
      setExporting(format);
      exportInvoice.mutate({ format, draft: parsed.data }, { onSettled: () => setExporting(null) });
    },
    [draftApi.draft, exporting, saving, exportInvoice]
  );

  return {
    companies,
    units,
    products,
    savedInvoices,
    customerLeads,
    ...draftApi,
    isInitializing,
    activeInvoiceId,
    linkedLeadId,
    saveDialogOpen,
    setSaveDialogOpen,
    totals,
    amountInWords,
    saving,
    exporting,
    createCompany,
    saveProductToCatalogue,
    persistInvoice,
    exportFile,
  };
}
