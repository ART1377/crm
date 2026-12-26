'use client';

import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';

import { EMPTY_INVOICE } from '../constants/defaults';
import type {
  InvoiceDraft,
  PartyDetails,
  PaymentCondition,
  SavedCompany,
} from '../types/preinvoice';

function createEmptyDraft(): InvoiceDraft {
  return {
    ...EMPTY_INVOICE,
    seller: { ...EMPTY_INVOICE.seller },
    buyer: { ...EMPTY_INVOICE.buyer },
    items: [],
  };
}

export function useInvoiceDraft() {
  const [draft, setDraftState] = useState<InvoiceDraft>(createEmptyDraft);

  const setDraft = useCallback((next: InvoiceDraft) => setDraftState(next), []);

  const updateMeta = useCallback((field: 'invoiceNumber' | 'issueDate', value: string) => {
    setDraftState((current) => ({ ...current, [field]: value }));
  }, []);

  const updateColor = useCallback((color: string) => {
    setDraftState((current) => ({ ...current, color }));
  }, []);

  const updateParty = useCallback(
    (party: 'seller' | 'buyer', field: keyof PartyDetails, value: string) => {
      setDraftState((current) => ({
        ...current,
        [party]: { ...current[party], [field]: value },
      }));
    },
    []
  );

  const selectCompany = useCallback((party: 'seller' | 'buyer', company: SavedCompany) => {
    setDraftState((current) => ({ ...current, [party]: { ...company.details } }));
    toast.success(
      `تمام اطلاعات «${company.details.name}» در بخش ${party === 'seller' ? 'فروشنده' : 'خریدار'} قرار گرفت.`
    );
  }, []);

  const updatePaymentCondition = useCallback((paymentCondition: PaymentCondition) => {
    setDraftState((current) => ({ ...current, paymentCondition }));
  }, []);

  const updateNotes = useCallback((notes: string) => {
    setDraftState((current) => ({ ...current, notes }));
  }, []);

  const updateItems = useCallback((items: InvoiceDraft['items']) => {
    setDraftState((current) => ({ ...current, items }));
  }, []);

  return {
    draft,
    setDraft,
    updateMeta,
    updateColor,
    updateParty,
    selectCompany,
    updatePaymentCondition,
    updateNotes,
    updateItems,
  };
}
