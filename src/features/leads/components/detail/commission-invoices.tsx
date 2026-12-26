'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calculator, FilePlus2, Pencil, ReceiptText, Trash2 } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import toast from 'react-hot-toast';

import { DeleteConfirmDialog } from '@/components/shared/delete-dialog';
import { PersianDatePicker } from '@/components/shared/persian-date-picker';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { preInvoiceDataClient } from '@/features/preinvoice/api/collections-client';
import { AmountInWords } from '@/features/preinvoice/components/amount-in-words';
import { Select, type SelectOption } from '@/features/preinvoice/components/ui/select';
import { CompanyAutocomplete } from '@/features/preinvoice/invoice/components/company-autocomplete';
import {
  findDuplicateCompany,
  loadSavedCompanies,
  saveCompanies,
} from '@/features/preinvoice/repositories/company-registry';
import type {
  CompanyRole,
  PartyDetails,
  SavedCompany,
  SavedInvoice,
} from '@/features/preinvoice/types/preinvoice';
import { calculateInvoiceTotals } from '@/features/preinvoice/utils/calculations';
import {
  gregorianInputToJalaliDate,
  jalaliDateToGregorianInput,
} from '@/features/preinvoice/utils/persian-date';

import { commissionInvoicesService } from '@/features/leads/api/commission-invoices.api';
import type {
  CommissionInvoiceInput,
  CommissionInvoiceRecord,
} from '@/features/leads/schemas/commission-invoices-schemas';
import {
  calculateCommissionShares,
  formatCommissionAmount,
  parseLocalizedAmount,
  percentageFromAmount,
  resolveCommissionAmounts,
  type CommissionAmountField,
  type CommissionAmounts,
} from '@/features/leads/utils/commission-invoice-utils';
import { sortByJalaliIssueDate } from '@/features/leads/utils/issue-date-sorting';
import { PREINVOICE_QUERY_KEY } from '@/lib/query-keys';

const DEFAULT_VAT_RATE = 10;
const NO_PREINVOICE = '__none__';
const PREINVOICE_COMPANIES_QUERY_KEY = [PREINVOICE_QUERY_KEY, 'companies'] as const;

const DEFAULT_FORM: CommissionInvoiceInput = {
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

function moneyInput(value: number) {
  return value > 0 ? Math.round(value).toLocaleString('en-US') : '';
}

function formatMoneyText(value: string) {
  const digits = numberInputValue(value);
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatMoneyInputWhileTyping(
  event: ChangeEvent<HTMLInputElement>,
  setText: (value: string) => void
) {
  const input = event.currentTarget;
  const rawValue = input.value;
  const cursor = input.selectionStart ?? rawValue.length;
  const digitsBeforeCursor = numberInputValue(rawValue.slice(0, cursor)).length;
  const rawDigits = numberInputValue(rawValue);
  const formatted = formatMoneyText(rawValue);

  setText(formatted);

  requestAnimationFrame(() => {
    if (!input.isConnected) return;
    let position = 0;
    let digitsSeen = 0;
    while (position < formatted.length && digitsSeen < digitsBeforeCursor) {
      if (/\d/.test(formatted[position])) digitsSeen += 1;
      position += 1;
    }
    input.setSelectionRange(position, position);
  });

  return rawDigits;
}

function numberInputValue(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[٬,\s]/g, '')
    .replace(/[^0-9]/g, '');
}

function normalizeDecimalInput(value: string) {
  const normalized = value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[٫،,]/g, '.')
    .replace(/[^0-9.]/g, '');
  const [rawWhole = '', ...fraction] = normalized.split('.');
  if (fraction.length === 0) return rawWhole;
  const whole = rawWhole || '0';
  const decimalPart = fraction.join('').slice(0, 3);
  // Preserve a trailing decimal separator while the user is still typing.
  return `${whole}.${decimalPart}`;
}

function displayPercent(value: number) {
  return String(Number(value.toFixed(3)));
}

function roundCommissionPercent(value: number) {
  return Number(value.toFixed(3));
}

function displayCommissionPercent(value: number) {
  if (!Number.isFinite(value)) return '0';
  return roundCommissionPercent(value).toString();
}

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label className="text-xs font-semibold">{label}</Label>
      {children}
      {hint ? <p className="text-muted-foreground text-[10px] leading-5">{hint}</p> : null}
    </div>
  );
}

function effectiveVatRate(before: number, after: number) {
  if (before <= 0 || after < before) return DEFAULT_VAT_RATE;
  return Number((((after - before) / before) * 100).toFixed(3));
}

function preInvoiceOption(invoice: SavedInvoice): SelectOption {
  const totals = calculateInvoiceTotals(invoice.draft);
  const number = invoice.draft.invoiceNumber.trim();
  return {
    value: invoice.id,
    label: number ? `پیش‌فاکتور ${number}` : invoice.customerName,
    description: `${invoice.draft.issueDate || 'بدون تاریخ'} · ${formatCommissionAmount(totals.total, 'RIAL')}`,
  };
}

export function CommissionInvoicesCard({
  leadId,
  leadName,
  pendingPreInvoice = null,
  onPrefillHandled,
}: {
  leadId: string;
  leadName: string;
  pendingPreInvoice?: SavedInvoice | null;
  onPrefillHandled?: () => void;
}) {
  const queryClient = useQueryClient();
  const queryKey = ['commission-invoices', leadId];
  const [dialogOpen, setDialogOpen] = useState(false);
  const { data: invoices = [], isLoading } = useQuery({
    queryKey,
    queryFn: () => commissionInvoicesService.getByLead(leadId),
  });
  const { data: savedCompanies = [] } = useQuery({
    queryKey: PREINVOICE_COMPANIES_QUERY_KEY,
    queryFn: loadSavedCompanies,
  });
  const { data: preInvoices = [], isLoading: preInvoicesLoading } = useQuery({
    queryKey: ['lead-pre-invoices', leadId],
    queryFn: () => preInvoiceDataClient.invoices.byLead(leadId),
    enabled: dialogOpen,
  });

  const [editing, setEditing] = useState<CommissionInvoiceRecord | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<CommissionInvoiceInput>(DEFAULT_FORM);
  const [beforeText, setBeforeText] = useState('');
  const [afterText, setAfterText] = useState('');
  const [vatRate, setVatRate] = useState(DEFAULT_VAT_RATE);
  const [vatRateText, setVatRateText] = useState(String(DEFAULT_VAT_RATE));
  const [calculatedCommissionField, setCalculatedCommissionField] =
    useState<CommissionAmountField>('our');
  const [commissionAmountsManuallyEdited, setCommissionAmountsManuallyEdited] = useState(false);
  const [totalCommissionAmountText, setTotalCommissionAmountText] = useState('');
  const [companyCommissionAmountText, setCompanyCommissionAmountText] = useState('');
  const [ourCommissionAmountText, setOurCommissionAmountText] = useState('');
  const [amountSource, setAmountSource] = useState<'before' | 'after'>('before');
  const [selectedPreInvoiceId, setSelectedPreInvoiceId] = useState('');

  const totalBase = useMemo(
    () => formatTotalsByCurrency(invoices, (item) => item.amountBeforeVat),
    [invoices]
  );
  const totalOurShare = useMemo(
    () => formatTotalsByCurrency(invoices, (item) => item.ourCommissionAmount),
    [invoices]
  );
  const commissionAmounts = useMemo<CommissionAmounts>(
    () => ({
      total: parseLocalizedAmount(totalCommissionAmountText),
      company: parseLocalizedAmount(companyCommissionAmountText),
      our: parseLocalizedAmount(ourCommissionAmountText),
    }),
    [companyCommissionAmountText, ourCommissionAmountText, totalCommissionAmountText]
  );
  const preview = useMemo(() => {
    const totalPercent = percentageFromAmount(commissionAmounts.total, form.amountBeforeVat);
    const companyPercent = percentageFromAmount(commissionAmounts.company, form.amountBeforeVat);
    return {
      totalAmount: commissionAmounts.total,
      companyAmount: commissionAmounts.company,
      ourAmount: commissionAmounts.our,
      totalPercent,
      companyPercent,
      ourPercent: percentageFromAmount(commissionAmounts.our, form.amountBeforeVat),
      isSplitValid: commissionAmounts.total === commissionAmounts.company + commissionAmounts.our,
      isWithinBase: commissionAmounts.total <= form.amountBeforeVat,
    };
  }, [commissionAmounts, form.amountBeforeVat]);
  const sortedInvoices = useMemo(
    () =>
      sortByJalaliIssueDate(
        invoices,
        (invoice) => invoice.invoiceDate,
        (invoice) => invoice.createdAt
      ),
    [invoices]
  );
  const preInvoiceOptions = useMemo(
    () => [
      { value: NO_PREINVOICE, label: 'بدون انتخاب پیش‌فاکتور' },
      ...sortByJalaliIssueDate(
        preInvoices,
        (invoice) => invoice.draft.issueDate,
        (invoice) => invoice.createdAt
      ).map(preInvoiceOption),
    ],
    [preInvoices]
  );

  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const saveMutation = useMutation({
    mutationFn: (payload: CommissionInvoiceInput) =>
      editing
        ? commissionInvoicesService.update(editing.id, payload)
        : commissionInvoicesService.create(leadId, payload),
    onSuccess: () => {
      refresh();
      setDialogOpen(false);
      setEditing(null);
      toast.success(editing ? 'فاکتور با موفقیت ویرایش شد.' : 'فاکتور به مشتری اضافه شد.');
    },
    onError: (error: Error) => toast.error(error.message || 'ذخیره فاکتور انجام نشد.'),
  });
  const deleteMutation = useMutation({
    mutationFn: commissionInvoicesService.delete,
    onSuccess: () => {
      refresh();
      setDeleteId(null);
      toast.success('فاکتور حذف شد.');
    },
    onError: (error: Error) => toast.error(error.message || 'حذف فاکتور انجام نشد.'),
  });

  const applyPreInvoice = useCallback(
    (invoice: SavedInvoice) => {
      const totals = calculateInvoiceTotals(invoice.draft);
      const before = Math.round(totals.net);
      const after = Math.round(totals.total);
      const rate = effectiveVatRate(before, after);
      setSelectedPreInvoiceId(invoice.id);
      setAmountSource('before');
      setVatRate(rate);
      setVatRateText(displayPercent(rate));
      setBeforeText(moneyInput(before));
      setAfterText(moneyInput(after));
      const initialShares = calculateCommissionShares(
        before,
        DEFAULT_FORM.totalCommissionPercent,
        DEFAULT_FORM.companyCommissionPercent
      );
      setTotalCommissionAmountText(moneyInput(initialShares.totalAmount));
      setCompanyCommissionAmountText(moneyInput(initialShares.companyAmount));
      setOurCommissionAmountText(moneyInput(initialShares.ourAmount));
      setCalculatedCommissionField('our');
      setCommissionAmountsManuallyEdited(false);
      setForm((current) => ({
        ...current,
        performingCompany: invoice.draft.seller.name || current.performingCompany,
        clientCompany: invoice.draft.buyer.name || leadName,
        invoiceDate: invoice.draft.issueDate || current.invoiceDate,
        currency: 'RIAL',
        amountBeforeVat: before,
        amountAfterVat: after,
      }));
    },
    [leadName]
  );

  const openNew = useCallback(
    (sourceInvoice?: SavedInvoice) => {
      setEditing(null);
      setSelectedPreInvoiceId('');
      setAmountSource('before');
      setVatRate(DEFAULT_VAT_RATE);
      setVatRateText(String(DEFAULT_VAT_RATE));
      setCalculatedCommissionField('our');
      setCommissionAmountsManuallyEdited(false);
      setTotalCommissionAmountText('');
      setCompanyCommissionAmountText('');
      setOurCommissionAmountText('');
      setBeforeText('');
      setAfterText('');
      setForm({ ...DEFAULT_FORM, clientCompany: leadName });
      if (sourceInvoice) applyPreInvoice(sourceInvoice);
      setDialogOpen(true);
    },
    [applyPreInvoice, leadName]
  );

  useEffect(() => {
    if (!pendingPreInvoice) return;
    openNew(pendingPreInvoice);
    onPrefillHandled?.();
  }, [onPrefillHandled, openNew, pendingPreInvoice]);

  const openEdit = (record: CommissionInvoiceRecord) => {
    setEditing(record);
    setSelectedPreInvoiceId('');
    setCalculatedCommissionField('our');
    setCommissionAmountsManuallyEdited(true);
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
    setTotalCommissionAmountText(moneyInput(next.totalCommissionAmount));
    setCompanyCommissionAmountText(moneyInput(next.companyCommissionAmount));
    setOurCommissionAmountText(moneyInput(next.ourCommissionAmount));
    setBeforeText(moneyInput(next.amountBeforeVat));
    setAfterText(moneyInput(next.amountAfterVat));
    setAmountSource('before');
    setDialogOpen(true);
  };

  const updateForm = <K extends keyof CommissionInvoiceInput>(
    key: K,
    value: CommissionInvoiceInput[K]
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const createCompany = useCallback(
    async (details: PartyDetails, role: CompanyRole): Promise<SavedCompany | null> => {
      const currentCompanies =
        queryClient.getQueryData<SavedCompany[]>(PREINVOICE_COMPANIES_QUERY_KEY) ??
        (await queryClient.fetchQuery({
          queryKey: PREINVOICE_COMPANIES_QUERY_KEY,
          queryFn: loadSavedCompanies,
        })) ??
        [];
      const duplicate = findDuplicateCompany(currentCompanies, details);
      if (!duplicate && currentCompanies.length >= 500)
        throw new Error('حداکثر ۵۰۰ شرکت در دفترچه قابل نگهداری است.');
      let company: SavedCompany;
      let nextCompanies: SavedCompany[];
      if (duplicate) {
        const mergedDetails = { ...duplicate.details };
        (Object.keys(details) as (keyof PartyDetails)[]).forEach((key) => {
          if (!mergedDetails[key].trim() && details[key].trim())
            mergedDetails[key] = details[key].trim();
        });
        company = {
          ...duplicate,
          role: duplicate.role === role || duplicate.role === 'both' ? duplicate.role : 'both',
          details: mergedDetails,
        };
        nextCompanies = currentCompanies.map((item) => (item.id === duplicate.id ? company : item));
      } else {
        company = { id: crypto.randomUUID(), role, details };
        nextCompanies = [...currentCompanies, company];
      }

      await saveCompanies(nextCompanies);
      queryClient.setQueryData(PREINVOICE_COMPANIES_QUERY_KEY, nextCompanies);
      toast.success(
        duplicate
          ? `«${company.details.name}» از قبل ثبت شده بود؛ اطلاعات آن به‌روزرسانی شد.`
          : 'شرکت جدید به دفترچه اضافه شد.'
      );
      return company;
    },
    [queryClient]
  );

  const initializeCommissionAmounts = (base: number) => {
    if (base <= 0) return;
    const initialShares = calculateCommissionShares(
      base,
      DEFAULT_FORM.totalCommissionPercent,
      DEFAULT_FORM.companyCommissionPercent
    );
    setTotalCommissionAmountText(moneyInput(initialShares.totalAmount));
    setCompanyCommissionAmountText(moneyInput(initialShares.companyAmount));
    setOurCommissionAmountText(moneyInput(initialShares.ourAmount));
  };

  const updateBeforeAmount = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = formatMoneyInputWhileTyping(event, setBeforeText);
    const before = raw ? parseLocalizedAmount(raw) : 0;
    const after = before > 0 ? Math.round(before * (1 + vatRate / 100)) : 0;
    if (!commissionAmountsManuallyEdited && before > 0) initializeCommissionAmounts(before);
    setAmountSource('before');
    setAfterText(moneyInput(after));
    setForm((current) => ({ ...current, amountBeforeVat: before, amountAfterVat: after }));
  };

  const updateAfterAmount = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = formatMoneyInputWhileTyping(event, setAfterText);
    const after = raw ? parseLocalizedAmount(raw) : 0;
    const before = after > 0 ? Math.round(after / (1 + vatRate / 100)) : 0;
    if (!commissionAmountsManuallyEdited && before > 0) initializeCommissionAmounts(before);
    setAmountSource('after');
    setBeforeText(moneyInput(before));
    setForm((current) => ({ ...current, amountBeforeVat: before, amountAfterVat: after }));
  };

  const recalculateForVatRate = (nextRate: number) => {
    if (amountSource === 'after') {
      const after = form.amountAfterVat;
      const before = after > 0 ? Math.round(after / (1 + nextRate / 100)) : 0;
      if (!commissionAmountsManuallyEdited && before > 0) initializeCommissionAmounts(before);
      setBeforeText(moneyInput(before));
      setForm((current) => ({ ...current, amountBeforeVat: before }));
    } else {
      const before = form.amountBeforeVat;
      const after = before > 0 ? Math.round(before * (1 + nextRate / 100)) : 0;
      if (!commissionAmountsManuallyEdited && before > 0) initializeCommissionAmounts(before);
      setAfterText(moneyInput(after));
      setForm((current) => ({ ...current, amountAfterVat: after }));
    }
  };

  const updateVatRate = (value: string) => {
    const normalized = normalizeDecimalInput(value);
    setVatRateText(normalized);
    if (normalized === '') {
      setVatRate(0);
      recalculateForVatRate(0);
      return;
    }
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return;
    setVatRate(parsed);
    recalculateForVatRate(parsed);
  };

  const setCommissionAmountTexts = (amounts: CommissionAmounts) => {
    setTotalCommissionAmountText(moneyInput(amounts.total));
    setCompanyCommissionAmountText(moneyInput(amounts.company));
    setOurCommissionAmountText(moneyInput(amounts.our));
  };

  const changeCalculatedCommissionField = (field: string) => {
    const nextField = field as CommissionAmountField;
    setCalculatedCommissionField(nextField);
    setCommissionAmountTexts(resolveCommissionAmounts(commissionAmounts, nextField));
  };

  const updateCommissionAmount = (
    key: CommissionAmountField,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    if (key === calculatedCommissionField) return;
    setCommissionAmountsManuallyEdited(true);

    const setText =
      key === 'total'
        ? setTotalCommissionAmountText
        : key === 'company'
          ? setCompanyCommissionAmountText
          : setOurCommissionAmountText;
    const raw = formatMoneyInputWhileTyping(event, setText);
    const amount = raw ? parseLocalizedAmount(raw) : 0;
    const nextAmounts = resolveCommissionAmounts(
      { ...commissionAmounts, [key]: amount },
      calculatedCommissionField
    );
    setCommissionAmountTexts(nextAmounts);
  };

  const handleSelectPreInvoice = (value: string) => {
    if (value === NO_PREINVOICE) {
      setSelectedPreInvoiceId('');
      return;
    }
    const selected = preInvoices.find((invoice) => invoice.id === value);
    if (selected) applyPreInvoice(selected);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.performingCompany.trim() || !form.clientCompany.trim()) {
      toast.error('نام هر دو شرکت را وارد کن.');
      return;
    }
    if (!form.amountBeforeVat || !form.amountAfterVat) {
      toast.error('مبلغ فاکتور قبل و بعد از ارزش افزوده باید بیشتر از صفر باشد.');
      return;
    }
    if (preview.totalAmount <= 0) {
      toast.error('مبلغ کل کمیسیون باید بیشتر از صفر باشد.');
      return;
    }
    if (!preview.isSplitValid) {
      toast.error(
        'مجموع کمیسیون باید دقیقاً برابر مجموع سهم شرکت و سهم ما باشد. دو مبلغ ورودی را بررسی کن.'
      );
      return;
    }
    if (!preview.isWithinBase) {
      toast.error('مجموع کمیسیون نمی‌تواند از مبلغ پایه فاکتور بیشتر باشد.');
      return;
    }
    if (!Number.isFinite(vatRate) || vatRate < 0 || vatRate > 100) {
      toast.error('نرخ ارزش افزوده باید بین صفر تا ۱۰۰ درصد باشد.');
      return;
    }
    saveMutation.mutate({
      ...form,
      totalCommissionPercent: preview.totalPercent,
      companyCommissionPercent: preview.companyPercent,
      totalCommissionAmount: preview.totalAmount,
      companyCommissionAmount: preview.companyAmount,
      ourCommissionAmount: preview.ourAmount,
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
            <ReceiptText className="size-4" />
          </span>
          <div>
            <CardTitle>فاکتورها و کمیسیون‌ها</CardTitle>
            <p className="text-muted-foreground mt-1 text-xs">
              ثبت فاکتورهای صادرشده و محاسبه سهم شرکت و سهم شما
            </p>
          </div>
        </div>
        <Button size="sm" onClick={() => openNew()}>
          <FilePlus2 className="size-4" /> ثبت فاکتور
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="bg-muted/50 rounded-xl p-3">
            <p className="text-muted-foreground text-[11px]">تعداد فاکتورها</p>
            <p className="mt-1 text-lg font-bold tabular-nums">
              {invoices.length.toLocaleString('fa-IR')}
            </p>
          </div>
          <div className="bg-muted/50 rounded-xl p-3">
            <p className="text-muted-foreground text-[11px]">جمع مبلغ قبل از ارزش افزوده</p>
            <p className="mt-1 text-sm font-bold tabular-nums">{totalBase}</p>
          </div>
          <div className="bg-primary/5 rounded-xl p-3">
            <p className="text-muted-foreground text-[11px]">جمع سهم ما</p>
            <p className="text-primary mt-1 text-sm font-bold tabular-nums">{totalOurShare}</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[1, 2].map((item) => (
              <div key={item} className="bg-muted/50 h-24 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : invoices.length ? (
          <div className="space-y-3">
            {sortedInvoices.map((invoice) => (
              <article key={invoice.id} className="rounded-xl border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-bold">
                      {invoice.performingCompany}{' '}
                      <span className="text-muted-foreground font-normal">برای</span>{' '}
                      {invoice.clientCompany}
                    </h3>
                    <p className="text-muted-foreground text-[11px]">
                      {invoice.invoiceDate || 'بدون تاریخ ثبت‌شده'} ·{' '}
                      {invoice.currency === 'TOMAN' ? 'تومان' : 'ریال'}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => openEdit(invoice)}
                      aria-label="ویرایش فاکتور"
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleteId(invoice.id)}
                      aria-label="حذف فاکتور"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <Metric
                    label="مبلغ قبل از ارزش افزوده"
                    value={invoice.amountBeforeVat}
                    currency={invoice.currency}
                  />
                  <Metric
                    label="مبلغ بعد از ارزش افزوده"
                    value={invoice.amountAfterVat}
                    currency={invoice.currency}
                  />
                  <Metric
                    label={`درصد کل · ${invoice.totalCommissionPercent.toLocaleString('fa-IR')}٪`}
                    value={invoice.totalCommissionAmount}
                    currency={invoice.currency}
                  />
                  <Metric
                    label={`سهم ما · ${invoice.ourCommissionPercent.toLocaleString('fa-IR')}٪`}
                    value={invoice.ourCommissionAmount}
                    currency={invoice.currency}
                    accent
                  />
                </div>
                <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                  <span>
                    سهم شرکت: {invoice.companyCommissionPercent.toLocaleString('fa-IR')}٪ (
                    {formatCommissionAmount(invoice.companyCommissionAmount, invoice.currency)})
                  </span>
                  <span>درصد ما: {invoice.ourCommissionPercent.toLocaleString('fa-IR')}٪</span>
                </div>
                {invoice.notes ? (
                  <p className="text-muted-foreground mt-3 border-t pt-2 text-xs leading-6">
                    {invoice.notes}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <Calculator className="text-muted-foreground/60 mx-auto size-7" />
            <p className="mt-3 text-sm font-semibold">هنوز فاکتور کمیسیونی ثبت نشده است</p>
            <p className="text-muted-foreground mt-1 text-xs">
              فاکتورهای مرتبط با {leadName} را ثبت کن تا سهم شرکت و سهم شما محاسبه شود.
            </p>
            <Button className="mt-4" variant="outline" size="sm" onClick={() => openNew()}>
              <FilePlus2 className="size-4" /> ثبت اولین فاکتور
            </Button>
          </div>
        )}
      </CardContent>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) setDialogOpen(false);
        }}
      >
        <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl! md:max-w-4xl!">
          <DialogHeader className="bg-muted/20 shrink-0 border-b px-5 py-4 sm:px-6">
            <DialogTitle>{editing ? 'ویرایش فاکتور کمیسیونی' : 'ثبت فاکتور کمیسیونی'}</DialogTitle>
            <DialogDescription className="max-w-3xl text-xs leading-6">
              اطلاعات را از پیش‌فاکتور مشتری وارد کن یا دستی تکمیل کن. محاسبه کمیسیون بر مبلغ قبل از
              ارزش افزوده انجام می‌شود.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              {!editing ? (
                <div className="border-primary/15 bg-primary/[0.03] rounded-xl border p-3 sm:p-4">
                  <Field label="تکمیل سریع از پیش‌فاکتور" hint="اطلاعات واردشده قابل ویرایش هستند.">
                    <Select
                      value={selectedPreInvoiceId || NO_PREINVOICE}
                      options={preInvoiceOptions}
                      onChange={handleSelectPreInvoice}
                      disabled={preInvoicesLoading}
                      placeholder={
                        preInvoicesLoading ? 'در حال دریافت پیش‌فاکتورها...' : 'انتخاب پیش‌فاکتور'
                      }
                      ariaLabel="انتخاب پیش‌فاکتور برای تکمیل فرم فاکتور"
                    />
                  </Field>
                  {!preInvoicesLoading && preInvoices.length === 0 ? (
                    <p className="text-muted-foreground mt-2 text-[11px]">
                      برای این مشتری پیش‌فاکتوری ثبت نشده است.
                    </p>
                  ) : null}
                </div>
              ) : null}

              <section className="bg-card rounded-xl border p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold">اطلاعات طرفین فاکتور</h3>
                    <p className="text-muted-foreground mt-1 text-[11px]">
                      شرکت صادرکننده، مشتری نهایی و اطلاعات ثبت
                    </p>
                  </div>
                  <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-[10px] font-semibold">
                    ۱
                  </span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="شرکتی که فاکتور را با آن زدیم *">
                    <CompanyAutocomplete
                      label="شرکت صادرکننده / همکار"
                      value={form.performingCompany}
                      field="name"
                      companies={savedCompanies.filter(
                        (company) => company.role === 'seller' || company.role === 'both'
                      )}
                      onChange={(value) => updateForm('performingCompany', value)}
                      onSelect={(company) => updateForm('performingCompany', company.details.name)}
                      onCreateCompany={createCompany}
                      createRole="seller"
                      placeholder="جست‌وجو، انتخاب یا افزودن شرکت صادرکننده"
                    />
                  </Field>
                  <Field label="برای چه شرکتی؟ *">
                    <CompanyAutocomplete
                      label="شرکت خریدار / مشتری نهایی"
                      value={form.clientCompany}
                      field="name"
                      companies={savedCompanies.filter(
                        (company) => company.role === 'buyer' || company.role === 'both'
                      )}
                      onChange={(value) => updateForm('clientCompany', value)}
                      onSelect={(company) => updateForm('clientCompany', company.details.name)}
                      onCreateCompany={createCompany}
                      createRole="buyer"
                      placeholder="جست‌وجو، انتخاب یا افزودن شرکت خریدار"
                    />
                  </Field>
                  <Field label="تاریخ فاکتور">
                    <PersianDatePicker
                      value={jalaliDateToGregorianInput(form.invoiceDate ?? '')}
                      onChange={(value) =>
                        updateForm('invoiceDate', gregorianInputToJalaliDate(value))
                      }
                      placeholder="انتخاب تاریخ فاکتور"
                      className="w-full"
                    />
                  </Field>
                  <Field label="واحد پول">
                    <Select
                      value={form.currency}
                      options={[
                        { value: 'TOMAN', label: 'تومان' },
                        { value: 'RIAL', label: 'ریال' },
                      ]}
                      onChange={(value) => updateForm('currency', value as 'TOMAN' | 'RIAL')}
                      ariaLabel="واحد پول فاکتور"
                    />
                  </Field>
                </div>
              </section>

              <section className="bg-card rounded-xl border p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold">مبالغ فاکتور</h3>
                    <p className="text-muted-foreground mt-1 text-[11px]">
                      مبالغ به‌صورت خودکار با نرخ ارزش افزوده محاسبه می‌شوند.
                    </p>
                  </div>
                  <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-[10px] font-semibold">
                    ۲
                  </span>
                </div>
                <div className="mb-4 max-w-[240px]">
                  <Field
                    label="نرخ ارزش افزوده"
                    hint="پیش‌فرض ۱۰٪ است و می‌توانی آن را تغییر بدهی."
                  >
                    <div className="relative">
                      <Input
                        type="text"
                        inputMode="decimal"
                        dir="ltr"
                        value={vatRateText}
                        onChange={(event) => updateVatRate(event.target.value)}
                        onBlur={() => setVatRateText(displayPercent(vatRate))}
                        className="pl-9"
                        aria-label="درصد ارزش افزوده"
                      />
                      <span className="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2">
                        ٪
                      </span>
                    </div>
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label={`مبلغ کل قبل از ارزش افزوده (${form.currency === 'TOMAN' ? 'تومان' : 'ریال'}) *`}
                  >
                    <Input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={beforeText}
                      onChange={updateBeforeAmount}
                      placeholder="10,000,000,000"
                      autoComplete="off"
                    />
                    <AmountInWords
                      amount={form.amountBeforeVat}
                      currency={form.currency === 'TOMAN' ? 'تومان' : 'ریال'}
                    />
                  </Field>
                  <Field
                    label={`مبلغ کل با ارزش افزوده (${form.currency === 'TOMAN' ? 'تومان' : 'ریال'}) *`}
                  >
                    <Input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={afterText}
                      onChange={updateAfterAmount}
                      placeholder="11,000,000,000"
                      autoComplete="off"
                    />
                    <AmountInWords
                      amount={form.amountAfterVat}
                      currency={form.currency === 'TOMAN' ? 'تومان' : 'ریال'}
                    />
                  </Field>
                </div>
              </section>

              <section className="bg-card rounded-xl border p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold">تقسیم کمیسیون</h3>
                    <p className="text-muted-foreground mt-1 text-[11px]">
                      مبلغ‌ها مبنای اصلی هستند؛ دو مبلغ را وارد کن تا مبلغ سوم و درصدهای هر سه بخش
                      خودکار محاسبه شوند.
                    </p>
                  </div>
                  <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-[10px] font-semibold">
                    ۳
                  </span>
                </div>
                <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,240px)_1fr] sm:items-end">
                  <Field label="مقدار قابل محاسبه">
                    <Select
                      value={calculatedCommissionField}
                      onChange={changeCalculatedCommissionField}
                      ariaLabel="انتخاب مبلغی که خودکار محاسبه شود"
                      options={[
                        { value: 'total', label: 'مجموع کل کمیسیون' },
                        { value: 'company', label: 'سهم شرکت' },
                        { value: 'our', label: 'سهم ما' },
                      ]}
                    />
                  </Field>
                  <p className="text-muted-foreground text-[11px] leading-5">
                    دو مبلغ را وارد کن؛ مبلغ سوم به‌صورت خودکار از جمع یا تفاضل آن‌ها محاسبه می‌شود.
                    درصدها فقط از روی مبلغ هر سهم و مبلغ پایه فاکتور محاسبه می‌شوند.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="درصد کل کمیسیون">
                    <div className="relative">
                      <Input
                        type="text"
                        inputMode="decimal"
                        dir="ltr"
                        value={displayCommissionPercent(preview.totalPercent)}
                        readOnly
                        aria-label="درصد کل کمیسیون محاسبه‌شده"
                        className="bg-muted/40 pl-9"
                      />
                      <span className="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2">
                        ٪
                      </span>
                    </div>
                  </Field>
                  <Field label="درصد سهم شرکت">
                    <div className="relative">
                      <Input
                        type="text"
                        inputMode="decimal"
                        dir="ltr"
                        value={displayCommissionPercent(preview.companyPercent)}
                        readOnly
                        aria-label="درصد سهم شرکت محاسبه‌شده"
                        className="bg-muted/40 pl-9"
                      />
                      <span className="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2">
                        ٪
                      </span>
                    </div>
                  </Field>
                  <Field label="درصد سهم ما">
                    <div className="relative">
                      <Input
                        type="text"
                        inputMode="decimal"
                        dir="ltr"
                        value={displayCommissionPercent(preview.ourPercent)}
                        readOnly
                        aria-label="درصد سهم ما محاسبه‌شده"
                        className="bg-muted/40 pl-9"
                      />
                      <span className="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2">
                        ٪
                      </span>
                    </div>
                  </Field>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  <div className="bg-muted/50 min-w-0 rounded-lg p-3">
                    <p className="text-muted-foreground text-[10px]">
                      مبلغ کل کمیسیون ({displayCommissionPercent(preview.totalPercent)}٪)
                    </p>
                    <Input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={totalCommissionAmountText}
                      onChange={(event) => updateCommissionAmount('total', event)}
                      onBlur={() => setTotalCommissionAmountText(moneyInput(preview.totalAmount))}
                      disabled={form.amountBeforeVat <= 0 || calculatedCommissionField === 'total'}
                      placeholder="مبلغ کمیسیون"
                      autoComplete="off"
                      aria-label="مبلغ کل کمیسیون"
                      className="mt-2 text-sm font-extrabold tabular-nums"
                    />
                    <p className="text-muted-foreground mt-1 text-[10px]">
                      {form.currency === 'TOMAN' ? 'تومان' : 'ریال'}
                    </p>
                    <AmountInWords
                      amount={preview.totalAmount}
                      currency={form.currency === 'TOMAN' ? 'تومان' : 'ریال'}
                      className="text-[9px]"
                    />
                  </div>
                  <div className="min-w-0 rounded-lg bg-amber-500/10 p-3">
                    <p className="text-muted-foreground text-[10px]">
                      مبلغ سهم شرکت ({displayCommissionPercent(preview.companyPercent)}٪)
                    </p>
                    <Input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={companyCommissionAmountText}
                      onChange={(event) => updateCommissionAmount('company', event)}
                      onBlur={() =>
                        setCompanyCommissionAmountText(moneyInput(preview.companyAmount))
                      }
                      disabled={
                        form.amountBeforeVat <= 0 || calculatedCommissionField === 'company'
                      }
                      placeholder="مبلغ سهم شرکت"
                      autoComplete="off"
                      aria-label="مبلغ سهم شرکت"
                      className="mt-2 text-sm font-extrabold tabular-nums"
                    />
                    <p className="text-muted-foreground mt-1 text-[10px]">
                      {form.currency === 'TOMAN' ? 'تومان' : 'ریال'}
                    </p>
                    <AmountInWords
                      amount={preview.companyAmount}
                      currency={form.currency === 'TOMAN' ? 'تومان' : 'ریال'}
                      className="text-[9px]"
                    />
                  </div>
                  <div className="bg-primary/10 min-w-0 rounded-lg p-3">
                    <p className="text-muted-foreground text-[10px]">
                      مبلغ سهم ما ({displayCommissionPercent(preview.ourPercent)}٪)
                    </p>
                    <Input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={ourCommissionAmountText}
                      onChange={(event) => updateCommissionAmount('our', event)}
                      onBlur={() => setOurCommissionAmountText(moneyInput(preview.ourAmount))}
                      disabled={form.amountBeforeVat <= 0 || calculatedCommissionField === 'our'}
                      placeholder="مبلغ سهم ما"
                      autoComplete="off"
                      aria-label="مبلغ سهم ما"
                      className="text-primary mt-2 text-sm font-extrabold tabular-nums"
                    />
                    <p className="text-muted-foreground mt-1 text-[10px]">
                      {form.currency === 'TOMAN' ? 'تومان' : 'ریال'}
                    </p>
                    <AmountInWords
                      amount={preview.ourAmount}
                      currency={form.currency === 'TOMAN' ? 'تومان' : 'ریال'}
                      className="text-[9px]"
                    />
                  </div>
                </div>
                {!preview.isSplitValid || !preview.isWithinBase ? (
                  <p className="bg-destructive/5 text-destructive mt-3 rounded-lg px-3 py-2 text-xs">
                    {!preview.isSplitValid
                      ? 'مجموع کمیسیون باید دقیقاً برابر مجموع سهم شرکت و سهم ما باشد.'
                      : 'مجموع کمیسیون نمی‌تواند از مبلغ پایه فاکتور بیشتر شود.'}
                  </p>
                ) : null}
              </section>

              <section className="bg-card rounded-xl border p-4 sm:p-5">
                <h3 className="mb-3 text-sm font-bold">
                  توضیحات تکمیلی{' '}
                  <span className="text-muted-foreground font-normal">(اختیاری)</span>
                </h3>
                <textarea
                  className="border-input bg-background focus-visible:ring-ring/40 min-h-20 w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:ring-2"
                  value={form.notes ?? ''}
                  onChange={(event) => updateForm('notes', event.target.value)}
                  placeholder="شرایط پرداخت یا توضیحات مرتبط..."
                  maxLength={2000}
                />
              </section>
            </div>
            <DialogFooter className="bg-background mx-0 mb-0 shrink-0 border-t px-4 py-3 sm:px-5">
              <Button
                type="submit"
                disabled={
                  saveMutation.isPending ||
                  !form.performingCompany.trim() ||
                  !form.clientCompany.trim()
                }
              >
                {saveMutation.isPending
                  ? 'در حال ذخیره...'
                  : editing
                    ? 'ذخیره تغییرات'
                    : 'ثبت فاکتور'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                انصراف
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <DeleteConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => {
          if (!deleteMutation.isPending) setDeleteId(null);
        }}
        onConfirm={() => {
          if (deleteId) deleteMutation.mutate(deleteId);
        }}
        title="حذف فاکتور مشتری"
        description={`فاکتور «${invoices.find((invoice) => invoice.id === deleteId)?.performingCompany ?? ''} برای ${invoices.find((invoice) => invoice.id === deleteId)?.clientCompany ?? ''}» حذف شود؟`}
        isPending={deleteMutation.isPending}
      />
    </Card>
  );
}

function Metric({
  label,
  value,
  currency,
  accent = false,
}: {
  label: string;
  value: string;
  currency: 'TOMAN' | 'RIAL';
  accent?: boolean;
}) {
  return (
    <div className="bg-muted/40 rounded-lg px-3 py-2">
      <p className="text-muted-foreground text-[10px]">{label}</p>
      <p className={`mt-1 truncate text-xs font-bold tabular-nums ${accent ? 'text-primary' : ''}`}>
        {formatCommissionAmount(value, currency)}
      </p>
    </div>
  );
}

function formatTotalsByCurrency(
  records: CommissionInvoiceRecord[],
  getValue: (record: CommissionInvoiceRecord) => string | number
) {
  const currencies = ['TOMAN', 'RIAL'] as const;
  const totals = currencies
    .map((currency) => ({
      currency,
      amount: records
        .filter((record) => record.currency === currency)
        .reduce((sum, record) => sum + Number(getValue(record)), 0),
    }))
    .filter((item) => item.amount > 0);

  return totals.length
    ? totals.map((item) => formatCommissionAmount(item.amount, item.currency)).join(' · ')
    : '۰';
}
