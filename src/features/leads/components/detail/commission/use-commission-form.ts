'use client';

import { useCallback, useMemo, useState, type ChangeEvent } from 'react';

import type {
  CommissionInvoiceInput,
  CommissionInvoiceRecord,
} from '@/features/leads/schemas/commission-invoices-schemas';
import {
  calculateCommissionShares,
  parseLocalizedAmount,
  percentageFromAmount,
  resolveCommissionAmounts,
  type CommissionAmountField,
  type CommissionAmounts,
} from '@/features/leads/utils/commission-invoice-utils';
import type { SavedInvoice } from '@/features/preinvoice/types/preinvoice';
import { calculateInvoiceTotals } from '@/features/preinvoice/utils/calculations';

import { DEFAULT_FORM, DEFAULT_VAT_RATE } from './constants';
import {
  displayPercent,
  effectiveVatRate,
  formatMoneyInputWhileTyping,
  moneyInput,
  normalizeDecimal,
} from './formatters';

type PercentTexts = { total: string | null; company: string | null; our: string | null };
const EMPTY_PERCENT_TEXTS: PercentTexts = { total: null, company: null, our: null };

export function useCommissionForm() {
  const [form, setForm] = useState<CommissionInvoiceInput>(DEFAULT_FORM);
  const [beforeText, setBeforeText] = useState('');
  const [afterText, setAfterText] = useState('');
  const [vatRate, setVatRate] = useState(DEFAULT_VAT_RATE);
  const [vatRateText, setVatRateText] = useState(String(DEFAULT_VAT_RATE));
  const [calculatedField, setCalculatedField] = useState<CommissionAmountField>('our');
  const [manuallyEdited, setManuallyEdited] = useState(false);
  const [totalText, setTotalText] = useState('');
  const [companyText, setCompanyText] = useState('');
  const [ourText, setOurText] = useState('');
  const [amountSource, setAmountSource] = useState<'before' | 'after'>('before');
  const [percentTexts, setPercentTexts] = useState<PercentTexts>(EMPTY_PERCENT_TEXTS);

  const commissionAmounts = useMemo<CommissionAmounts>(
    () => ({
      total: parseLocalizedAmount(totalText),
      company: parseLocalizedAmount(companyText),
      our: parseLocalizedAmount(ourText),
    }),
    [totalText, companyText, ourText]
  );

  const preview = useMemo(() => {
    const base = form.amountBeforeVat;
    return {
      totalAmount: commissionAmounts.total,
      companyAmount: commissionAmounts.company,
      ourAmount: commissionAmounts.our,
      totalPercent: percentageFromAmount(commissionAmounts.total, base),
      companyPercent: percentageFromAmount(commissionAmounts.company, base),
      ourPercent: percentageFromAmount(commissionAmounts.our, base),
      isSplitValid: commissionAmounts.total === commissionAmounts.company + commissionAmounts.our,
      isWithinBase: commissionAmounts.total <= base,
    };
  }, [commissionAmounts, form.amountBeforeVat]);

  const resetPercentTexts = useCallback(() => setPercentTexts(EMPTY_PERCENT_TEXTS), []);

  const setAmountTexts = (amounts: CommissionAmounts) => {
    setTotalText(moneyInput(amounts.total));
    setCompanyText(moneyInput(amounts.company));
    setOurText(moneyInput(amounts.our));
  };

  const initializeShares = (base: number) => {
    if (base <= 0) return;
    const shares = calculateCommissionShares(
      base,
      DEFAULT_FORM.totalCommissionPercent,
      DEFAULT_FORM.companyCommissionPercent
    );
    setTotalText(moneyInput(shares.totalAmount));
    setCompanyText(moneyInput(shares.companyAmount));
    setOurText(moneyInput(shares.ourAmount));
  };

  const updateBefore = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = formatMoneyInputWhileTyping(e, setBeforeText);
    const before = raw ? parseLocalizedAmount(raw) : 0;
    const after = before > 0 ? Math.round(before * (1 + vatRate / 100)) : 0;
    if (!manuallyEdited && before > 0) initializeShares(before);
    setAmountSource('before');
    setAfterText(moneyInput(after));
    setForm((c) => ({ ...c, amountBeforeVat: before, amountAfterVat: after }));
    resetPercentTexts();
  };

  const updateAfter = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = formatMoneyInputWhileTyping(e, setAfterText);
    const after = raw ? parseLocalizedAmount(raw) : 0;
    const before = after > 0 ? Math.round(after / (1 + vatRate / 100)) : 0;
    if (!manuallyEdited && before > 0) initializeShares(before);
    setAmountSource('after');
    setBeforeText(moneyInput(before));
    setForm((c) => ({ ...c, amountBeforeVat: before, amountAfterVat: after }));
    resetPercentTexts();
  };

  const recalculateForVat = (nextRate: number) => {
    if (amountSource === 'after') {
      const after = form.amountAfterVat;
      const before = after > 0 ? Math.round(after / (1 + nextRate / 100)) : 0;
      if (!manuallyEdited && before > 0) initializeShares(before);
      setBeforeText(moneyInput(before));
      setForm((c) => ({ ...c, amountBeforeVat: before }));
    } else {
      const before = form.amountBeforeVat;
      const after = before > 0 ? Math.round(before * (1 + nextRate / 100)) : 0;
      if (!manuallyEdited && before > 0) initializeShares(before);
      setAfterText(moneyInput(after));
      setForm((c) => ({ ...c, amountAfterVat: after }));
    }
    resetPercentTexts();
  };

  const updateVat = (value: string) => {
    const normalized = normalizeDecimal(value);
    setVatRateText(normalized);
    if (normalized === '') {
      setVatRate(0);
      recalculateForVat(0);
      return;
    }
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return;
    setVatRate(parsed);
    recalculateForVat(parsed);
  };

  const updateAmount = (key: CommissionAmountField, e: ChangeEvent<HTMLInputElement>) => {
    if (key === calculatedField) return;
    setManuallyEdited(true);
    resetPercentTexts();
    const setText =
      key === 'total' ? setTotalText : key === 'company' ? setCompanyText : setOurText;
    const raw = formatMoneyInputWhileTyping(e, setText);
    const amount = raw ? parseLocalizedAmount(raw) : 0;
    const next = resolveCommissionAmounts({ ...commissionAmounts, [key]: amount }, calculatedField);
    setAmountTexts(next);
  };

  const updatePercent = (field: CommissionAmountField, value: string) => {
    setPercentTexts((p) => ({ ...p, [field]: value }));
    if (field === calculatedField) return;
    const percent = parseFloat(value);
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) return;
    const amount = Math.round((form.amountBeforeVat * percent) / 100);
    setManuallyEdited(true);
    const next = resolveCommissionAmounts(
      { ...commissionAmounts, [field]: amount },
      calculatedField
    );
    setAmountTexts(next);
  };

  const clearPercentText = (field: CommissionAmountField) => {
    setPercentTexts((p) => ({ ...p, [field]: null }));
  };

  const changeCalculatedField = (field: string) => {
    const next = field as CommissionAmountField;
    setCalculatedField(next);
    setAmountTexts(resolveCommissionAmounts(commissionAmounts, next));
    resetPercentTexts();
  };

  const updateForm = <K extends keyof CommissionInvoiceInput>(
    key: K,
    value: CommissionInvoiceInput[K]
  ) => setForm((c) => ({ ...c, [key]: value }));

  const reset = () => {
    setForm(DEFAULT_FORM);
    setBeforeText('');
    setAfterText('');
    setVatRate(DEFAULT_VAT_RATE);
    setVatRateText(String(DEFAULT_VAT_RATE));
    setCalculatedField('our');
    setManuallyEdited(false);
    setTotalText('');
    setCompanyText('');
    setOurText('');
    setAmountSource('before');
    setPercentTexts(EMPTY_PERCENT_TEXTS);
  };

  const loadFromRecord = (record: CommissionInvoiceRecord) => {
    const next = {
      performingCompany: record.performingCompany,
      clientCompany: record.clientCompany,
      invoiceDate: record.invoiceDate,
      currency: record.currency,
      amountBeforeVat: Number(record.amountBeforeVat),
      amountAfterVat: Number(record.amountAfterVat),
      totalCommissionPercent: record.totalCommissionPercent,
      companyCommissionPercent: record.companyCommissionPercent,
      totalCommissionAmount: Number(record.totalCommissionAmount),
      companyCommissionAmount: Number(record.companyCommissionAmount),
      ourCommissionAmount: Number(record.ourCommissionAmount),
      notes: record.notes ?? '',
    } satisfies CommissionInvoiceInput;
    const rate = effectiveVatRate(next.amountBeforeVat, next.amountAfterVat);
    setForm(next);
    setVatRate(rate);
    setVatRateText(displayPercent(rate));
    setTotalText(moneyInput(next.totalCommissionAmount));
    setCompanyText(moneyInput(next.companyCommissionAmount));
    setOurText(moneyInput(next.ourCommissionAmount));
    setBeforeText(moneyInput(next.amountBeforeVat));
    setAfterText(moneyInput(next.amountAfterVat));
    setCalculatedField('our');
    setManuallyEdited(true);
    setAmountSource('before');
    setPercentTexts(EMPTY_PERCENT_TEXTS);
  };

  const loadFromPreInvoice = (invoice: SavedInvoice, leadName: string) => {
    const totals = calculateInvoiceTotals(invoice.draft);
    const before = Math.round(totals.net);
    const after = Math.round(totals.total);
    const rate = effectiveVatRate(before, after);
    setVatRate(rate);
    setVatRateText(displayPercent(rate));
    setBeforeText(moneyInput(before));
    setAfterText(moneyInput(after));
    const shares = calculateCommissionShares(
      before,
      DEFAULT_FORM.totalCommissionPercent,
      DEFAULT_FORM.companyCommissionPercent
    );
    setTotalText(moneyInput(shares.totalAmount));
    setCompanyText(moneyInput(shares.companyAmount));
    setOurText(moneyInput(shares.ourAmount));
    setCalculatedField('our');
    setManuallyEdited(false);
    setAmountSource('before');
    setPercentTexts(EMPTY_PERCENT_TEXTS);
    setForm((c) => ({
      ...c,
      performingCompany: invoice.draft.seller.name || c.performingCompany,
      clientCompany: invoice.draft.buyer.name || leadName,
      invoiceDate: invoice.draft.issueDate || c.invoiceDate,
      currency: 'RIAL',
      amountBeforeVat: before,
      amountAfterVat: after,
    }));
  };

  return {
    form,
    updateForm,
    beforeText,
    afterText,
    vatRate,
    vatRateText,
    updateBefore,
    updateAfter,
    updateVat,
    calculatedField,
    changeCalculatedField,
    totalText,
    companyText,
    ourText,
    updateAmount,
    updatePercent,
    clearPercentText,
    percentTexts,
    preview,
    reset,
    loadFromRecord,
    loadFromPreInvoice,
  };
}
