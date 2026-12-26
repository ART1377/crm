'use client';

import { useCallback, useState } from 'react';

import { useRouter } from 'next/navigation';

import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import type { Lead } from '@/features/leads/types/leads-types';
import { PREINVOICE_QUERY_KEY } from '@/lib/query-keys';

import { leadArchiveName } from '../invoice/components/save-invoice-dialog';
import { invoiceDraftSchema } from '../schemas/invoice.schema';
import type { InvoiceDraft, SavedInvoice } from '../types/preinvoice';
import { useSaveInvoice } from './use-invoices';

interface UseInvoicePersistOptions {
  draft: InvoiceDraft;
  activeInvoiceId: string | null;
  savedInvoices: SavedInvoice[];
  invoiceId: string | undefined;
  onSaved: (id: string, leadId: string) => void;
}

export function useInvoicePersist({
  draft,
  activeInvoiceId,
  savedInvoices,
  invoiceId,
  onSaved,
}: UseInvoicePersistOptions) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const saveInvoice = useSaveInvoice();
  const [saving, setSaving] = useState(false);

  const persistInvoice = useCallback(
    async (lead: Lead) => {
      const parsed = invoiceDraftSchema.safeParse(draft);
      if (!parsed.success) {
        toast.error(
          parsed.error.issues[0]?.message ?? 'برای ذخیره، اطلاعات پیش‌فاکتور را کامل کن.'
        );
        return;
      }

      setSaving(true);
      try {
        const now = new Date().toISOString();
        const existing = savedInvoices.find((invoice) => invoice.id === activeInvoiceId);
        const id = activeInvoiceId ?? crypto.randomUUID();
        const record: SavedInvoice = {
          id,
          customerName: leadArchiveName(lead),
          draft: parsed.data,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          leadId: lead.id,
        };
        const saved = await saveInvoice.mutateAsync(record);
        if (existing?.leadId) {
          void queryClient.invalidateQueries({
            queryKey: [PREINVOICE_QUERY_KEY, 'invoices', 'by-lead', existing.leadId],
          });
        }
        void queryClient.invalidateQueries({
          queryKey: [PREINVOICE_QUERY_KEY, 'invoices', 'by-lead', lead.id],
        });
        onSaved(saved.id, lead.id);
        toast.success('پیش‌فاکتور در پایگاه‌داده CRM ذخیره شد.');
        if (!invoiceId) router.replace(`/pre-invoices/invoice/${id}`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'ذخیره پیش‌فاکتور انجام نشد.');
      } finally {
        setSaving(false);
      }
    },
    [activeInvoiceId, draft, invoiceId, onSaved, queryClient, router, saveInvoice, savedInvoices]
  );

  return { persistInvoice, saving };
}
