'use client';

import { DeleteConfirmDialog } from '@/components/shared/delete-dialog';
import { MultiSelect } from '@/components/shared/multi-select';
import { PersianDatePicker } from '@/components/shared/persian-date-picker';
import { preInvoiceDataClient } from '@/features/preinvoice/api/collections-client';
import { downloadInvoice } from '@/features/preinvoice/api/export-client';
import { AppNavigation } from '@/features/preinvoice/components/app-navigation';
import { Button } from '@/features/preinvoice/components/ui/button';
import { Input } from '@/features/preinvoice/components/ui/input';
import { Select, type SelectOption } from '@/features/preinvoice/components/ui/select';
import { useUrlSyncedFilters } from '@/features/preinvoice/hooks/use-url-synced-filters';
import { normalizeSearchText } from '@/features/preinvoice/repositories/company-registry';
import type { ExportFormat, SavedInvoice } from '@/features/preinvoice/types/preinvoice';
import { calculateInvoiceTotals, formatRial } from '@/features/preinvoice/utils/calculations';
import {
  gregorianInputToJalaliDate,
  jalaliDateToGregorianInput,
  parseJalaliDate,
} from '@/features/preinvoice/utils/persian-date';
import { useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  FileText,
  FileX2,
  Filter,
  Pencil,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

const DEFAULT_FILTERS = {
  q: '',
  customer: '',
  number: '',
  seller: '',
  buyer: '',
  nationalId: '',
  from: '',
  to: '',
  sort: 'updated-desc',
  advanced: '',
};

const SORT_OPTIONS: SelectOption[] = [
  { value: 'updated-desc', label: 'آخرین تغییر' },
  { value: 'created-desc', label: 'تازه‌ترین ثبت' },
  { value: 'created-asc', label: 'قدیمی‌ترین' },
  { value: 'total-desc', label: 'بیشترین مبلغ' },
  { value: 'total-asc', label: 'کمترین مبلغ' },
];

function dateLabel(value: string): string {
  if (!value) return 'تاریخ ثبت نشده';
  return value.replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)] ?? digit);
}

function buildFilterOptions(values: string[]) {
  const unique = new Map<string, string>();
  values.forEach((value) => {
    const clean = value.trim();
    const key = normalizeSearchText(clean);
    if (clean && key && !unique.has(key)) unique.set(key, clean);
  });

  return Array.from(unique.values())
    .sort((a, b) => a.localeCompare(b, 'fa'))
    .map((label) => ({ value: encodeURIComponent(label), label }));
}

function buildNationalIdOptions(invoices: SavedInvoice[]) {
  const ids = new Map<string, Set<string>>();
  invoices.forEach((invoice) => {
    const parties = [invoice.draft.seller, invoice.draft.buyer];
    parties.forEach((party) => {
      const id = (party.nationalId || '').trim();
      if (!id) return;
      if (!ids.has(id)) ids.set(id, new Set());
      if (party.name?.trim()) ids.get(id)?.add(party.name.trim());
    });
  });

  return Array.from(ids.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'fa'))
    .map(([id, names]) => ({
      value: encodeURIComponent(id),
      label: names.size ? `${id} · ${Array.from(names).join(' / ')}` : id,
    }));
}

function getMultiSelectValues(value: string) {
  return value
    .split(',')
    .filter(Boolean)
    .map((item) => {
      try {
        const decoded = decodeURIComponent(item);
        return encodeURIComponent(decoded) === item ? item : encodeURIComponent(item);
      } catch {
        return encodeURIComponent(item);
      }
    });
}

function decodeFilterValues(value: string) {
  return value
    .split(',')
    .filter(Boolean)
    .map((item) => {
      try {
        return normalizeSearchText(decodeURIComponent(item));
      } catch {
        return normalizeSearchText(item);
      }
    })
    .filter(Boolean);
}

function matchesMultiFilter(value: string | null | undefined, filter: string) {
  const selected = decodeFilterValues(filter);
  if (!selected.length) return true;
  const candidate = normalizeSearchText(value || '');
  return selected.some((item) => candidate === item || candidate.includes(item));
}

export function SavedInvoicesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [invoices, setInvoices] = useState<SavedInvoice[]>([]);
  const [loaded, setLoaded] = useState(false);
  const { filters, setFilter, resetFilters, initialized } = useUrlSyncedFilters(DEFAULT_FILTERS);
  const advancedOpen = filters.advanced === '1';
  const advancedFilterOptions = useMemo(
    () => ({
      customers: buildFilterOptions(invoices.map((invoice) => invoice.customerName)),
      numbers: buildFilterOptions(invoices.map((invoice) => invoice.draft.invoiceNumber)),
      sellers: buildFilterOptions(invoices.map((invoice) => invoice.draft.seller.name)),
      buyers: buildFilterOptions(invoices.map((invoice) => invoice.draft.buyer.name)),
      nationalIds: buildNationalIdOptions(invoices),
    }),
    [invoices]
  );
  const fromDate = useMemo(() => parseJalaliDate(filters.from), [filters.from]);
  const toDate = useMemo(() => parseJalaliDate(filters.to), [filters.to]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void preInvoiceDataClient.invoices
      .list()
      .then((items) => {
        if (active) setInvoices(items);
      })
      .catch((error) =>
        toast.error(error instanceof Error ? error.message : 'دریافت آرشیو پیش‌فاکتورها انجام نشد.')
      )
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Keep the date interval valid, including when filters are restored from the URL.
  useEffect(() => {
    if (!initialized || !fromDate || !toDate || toDate >= fromDate) return;
    setFilter('to', filters.from);
  }, [filters.from, fromDate, initialized, setFilter, toDate]);

  const handleFromDateChange = (value: string) => {
    setFilter('from', value);
    if (!value) return;
    const nextFrom = parseJalaliDate(value);
    const currentTo = parseJalaliDate(filters.to);
    if (nextFrom && currentTo && currentTo < nextFrom) setFilter('to', value);
  };

  const resetAdvancedFilters = () => {
    resetFilters();
    // Keep the advanced panel open after clearing its values, matching the CRM filter panel behavior.
    setFilter('advanced', '1');
  };

  const handleToDateChange = (value: string) => {
    if (value && filters.from) {
      const currentFrom = parseJalaliDate(filters.from);
      const nextTo = parseJalaliDate(value);
      if (currentFrom && nextTo && nextTo < currentFrom) {
        setFilter('to', filters.from);
        return;
      }
    }
    setFilter('to', value);
  };

  const filteredInvoices = useMemo(() => {
    const generalQuery = normalizeSearchText(filters.q.trim());
    const customerFilter = filters.customer;
    const numberFilter = filters.number;
    const sellerFilter = filters.seller;
    const buyerFilter = filters.buyer;
    const nationalIdFilter = filters.nationalId;

    return invoices
      .filter((invoice) => {
        const searchable = [
          invoice.customerName,
          invoice.draft.invoiceNumber,
          invoice.draft.issueDate,
          invoice.draft.seller.name,
          invoice.draft.seller.nationalId,
          invoice.draft.buyer.name,
          invoice.draft.buyer.nationalId,
        ];
        return (
          !generalQuery ||
          searchable.some((value) => normalizeSearchText(value).includes(generalQuery))
        );
      })
      .filter((invoice) => matchesMultiFilter(invoice.customerName, customerFilter))
      .filter((invoice) => matchesMultiFilter(invoice.draft.invoiceNumber, numberFilter))
      .filter((invoice) => matchesMultiFilter(invoice.draft.seller.name, sellerFilter))
      .filter((invoice) => matchesMultiFilter(invoice.draft.buyer.name, buyerFilter))
      .filter(
        (invoice) =>
          !decodeFilterValues(nationalIdFilter).length ||
          [invoice.draft.seller.nationalId, invoice.draft.buyer.nationalId].some((value) =>
            matchesMultiFilter(value, nationalIdFilter)
          )
      )
      .filter(
        (invoice) =>
          !filters.from ||
          normalizeSearchText(invoice.draft.issueDate) >= normalizeSearchText(filters.from)
      )
      .filter(
        (invoice) =>
          !filters.to ||
          normalizeSearchText(invoice.draft.issueDate) <= normalizeSearchText(filters.to)
      )
      .sort((a, b) => {
        if (filters.sort === 'created-asc') return a.createdAt.localeCompare(b.createdAt);
        if (filters.sort === 'created-desc') return b.createdAt.localeCompare(a.createdAt);
        if (filters.sort === 'total-desc')
          return calculateInvoiceTotals(b.draft).total - calculateInvoiceTotals(a.draft).total;
        if (filters.sort === 'total-asc')
          return calculateInvoiceTotals(a.draft).total - calculateInvoiceTotals(b.draft).total;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [filters, invoices]);

  const removeInvoice = async (id: string) => {
    setDeletePending(true);
    try {
      const existing = invoices.find((invoice) => invoice.id === id);
      await preInvoiceDataClient.invoices.remove(id);
      if (existing?.leadId)
        void queryClient.invalidateQueries({ queryKey: ['lead-pre-invoices', existing.leadId] });
      setInvoices((current) => current.filter((invoice) => invoice.id !== id));
      setDeleteId(null);
      toast.success('پیش‌فاکتور حذف شد.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'حذف پیش‌فاکتور انجام نشد.');
    } finally {
      setDeletePending(false);
    }
  };

  const duplicateInvoice = async (invoice: SavedInvoice) => {
    const now = new Date().toISOString();
    const clone: SavedInvoice = {
      ...invoice,
      id: crypto.randomUUID(),
      customerName: `${invoice.customerName} - نسخه کپی`,
      draft: { ...invoice.draft, invoiceNumber: '' },
      leadId: null,
      isConvertedToInvoice: false,
      createdAt: now,
      updatedAt: now,
    };
    try {
      const created = await preInvoiceDataClient.invoices.create(clone);
      setInvoices((current) => [created, ...current]);
      toast.success('نسخه کپی پیش‌فاکتور در پایگاه‌داده ذخیره شد. شماره سند در نسخه کپی خالی است.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ساخت نسخه کپی انجام نشد.');
    }
  };

  const toggleConvertedStatus = async (invoice: SavedInvoice) => {
    const nextStatus = !Boolean(invoice.isConvertedToInvoice);
    try {
      const response = await fetch(`/api/pre-invoices/${invoice.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isConvertedToInvoice: nextStatus }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'تغییر وضعیت سند انجام نشد.');
      setInvoices((current) =>
        current.map((item) =>
          item.id === invoice.id ? { ...item, isConvertedToInvoice: nextStatus } : item
        )
      );
      toast.success(
        nextStatus
          ? 'این پیش‌فاکتور به‌عنوان فاکتور‌شده علامت خورد.'
          : 'وضعیت سند به پیش‌فاکتور برگشت.'
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تغییر وضعیت سند انجام نشد.');
    }
  };

  const exportSaved = async (invoice: SavedInvoice, format: ExportFormat) => {
    setBusyId(`${invoice.id}:${format}`);
    const toastId = toast.loading(
      `در حال ساخت ${format === 'excel' ? 'فایل Excel' : 'فایل PDF'}...`
    );
    try {
      await downloadInvoice(format, invoice.draft);
      toast.success(
        `${format === 'excel' ? 'فایل Excel' : 'فایل PDF'} «${invoice.customerName}» آماده شد.`,
        { id: toastId }
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'خروجی گرفتن با خطا روبه‌رو شد.', {
        id: toastId,
      });
    } finally {
      setBusyId(null);
    }
  };

  const totalSum = filteredInvoices.reduce(
    (sum, invoice) => sum + calculateInvoiceTotals(invoice.draft).total,
    0
  );

  return (
    <>
      <AppNavigation active="invoices" />
      <main className="mx-auto min-h-full w-full max-w-[1400px] px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
        <div className="page-header mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="page-eyebrow mb-2 flex items-center gap-2">
              <FileText size={14} /> آرشیو اسناد فروش
            </p>
            <h1 className="page-title">پیش‌فاکتورهای ذخیره‌شده</h1>
            <p className="page-description mt-2 max-w-2xl">
              همه پیش‌فاکتورها را در یک صفحه پیدا کن، ویرایش کن، کپی بگیر یا دوباره Excel و PDF
              آن‌ها را دریافت کن.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/pre-invoices">
              <FileText size={16} /> پیش‌فاکتور جدید
            </Link>
          </Button>
        </div>

        <section className="app-panel mb-5 p-4 sm:p-6">
          <div className="grid items-center gap-3 lg:grid-cols-[minmax(0,1fr)_200px_auto]">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-slate-400"
              />
              <Input
                value={filters.q}
                onChange={(event) => setFilter('q', event.target.value)}
                placeholder="جست‌وجو در مشتری، شماره، خریدار، فروشنده و شناسه ملی..."
                className="pr-10"
              />
            </div>
            <Select
              value={filters.sort}
              options={SORT_OPTIONS}
              onChange={(value) => setFilter('sort', value)}
              ariaLabel="مرتب‌سازی پیش‌فاکتورها"
            />
            <Button
              type="button"
              variant={advancedOpen ? 'primary' : 'secondary'}
              onClick={() => setFilter('advanced', advancedOpen ? '' : '1')}
              aria-expanded={advancedOpen}
              aria-controls="advanced-invoice-filters"
            >
              <SlidersHorizontal size={15} /> جست‌وجوی پیشرفته <Filter size={13} />
            </Button>
          </div>

          {advancedOpen ? (
            <div id="advanced-invoice-filters" className="mt-4 border-t border-slate-100 pt-4">
              <div className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <MultiSelect
                    label="مشتری"
                    placeholder="انتخاب مشتری"
                    options={advancedFilterOptions.customers}
                    selectedValues={getMultiSelectValues(filters.customer)}
                    onChange={(value) => setFilter('customer', value)}
                    searchable
                    className="flex-1"
                  />
                  <MultiSelect
                    label="شماره پیش‌فاکتور"
                    placeholder="انتخاب شماره سند"
                    options={advancedFilterOptions.numbers}
                    selectedValues={getMultiSelectValues(filters.number)}
                    onChange={(value) => setFilter('number', value)}
                    searchable
                    className="flex-1"
                  />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <MultiSelect
                    label="فروشنده"
                    placeholder="انتخاب فروشنده"
                    options={advancedFilterOptions.sellers}
                    selectedValues={getMultiSelectValues(filters.seller)}
                    onChange={(value) => setFilter('seller', value)}
                    searchable
                    className="flex-1"
                  />
                  <MultiSelect
                    label="خریدار"
                    placeholder="انتخاب خریدار"
                    options={advancedFilterOptions.buyers}
                    selectedValues={getMultiSelectValues(filters.buyer)}
                    onChange={(value) => setFilter('buyer', value)}
                    searchable
                    className="flex-1"
                  />
                </div>

                <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                  <MultiSelect
                    label="شناسه ملی"
                    placeholder="انتخاب شناسه ملی فروشنده یا خریدار"
                    options={advancedFilterOptions.nationalIds}
                    selectedValues={getMultiSelectValues(filters.nationalId)}
                    onChange={(value) => setFilter('nationalId', value)}
                    searchable
                    className="w-full sm:flex-1"
                  />
                  <div className="flex w-full min-w-0 items-center gap-1.5 sm:flex-1">
                    <div className="relative min-w-0 flex-1">
                      <PersianDatePicker
                        value={jalaliDateToGregorianInput(filters.from)}
                        onChange={(value) =>
                          handleFromDateChange(value ? gregorianInputToJalaliDate(value) : '')
                        }
                        placeholder="از تاریخ"
                        className="w-full"
                      />
                      {filters.from ? (
                        <button
                          type="button"
                          onClick={() => handleFromDateChange('')}
                          aria-label="پاک‌کردن تاریخ شروع"
                          className="text-muted-foreground hover:text-foreground absolute top-1/2 left-1 -translate-y-1/2 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      ) : null}
                    </div>
                    <span className="text-muted-foreground shrink-0 text-xs">تا</span>
                    <div className="relative min-w-0 flex-1">
                      <PersianDatePicker
                        value={jalaliDateToGregorianInput(filters.to)}
                        onChange={(value) =>
                          handleToDateChange(value ? gregorianInputToJalaliDate(value) : '')
                        }
                        placeholder="تا تاریخ"
                        className="w-full"
                      />
                      {filters.to ? (
                        <button
                          type="button"
                          onClick={() => handleToDateChange('')}
                          aria-label="پاک‌کردن تاریخ پایان"
                          className="text-muted-foreground hover:text-foreground absolute top-1/2 left-1 -translate-y-1/2 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="danger"
                  size="lg"
                  className="w-full gap-1.5"
                  onClick={resetAdvancedFilters}
                >
                  <RotateCcw size={14} /> بازنشانی همه فیلترها
                </Button>
              </div>
            </div>
          ) : null}
        </section>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-bold text-slate-900 tabular-nums">
              {filteredInvoices.length.toLocaleString('fa-IR')}
            </span>{' '}
            پیش‌فاکتور نمایش داده می‌شود
          </div>
          <div className="text-xs text-slate-500">
            جمع مبلغ نتایج:{' '}
            <span className="font-bold text-slate-800 tabular-nums">
              {formatRial(totalSum)} ریال
            </span>
          </div>
        </div>

        {!loaded ? (
          <div
            className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3"
            aria-label="در حال بارگذاری پیش‌فاکتورها"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center gap-3">
                  <span className="size-10 rounded-xl bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-2/3 rounded bg-slate-100" />
                    <div className="h-2.5 w-1/3 rounded bg-slate-100" />
                  </div>
                </div>
                <div className="my-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
                  <div className="h-8 rounded bg-slate-100" />
                  <div className="h-8 rounded bg-slate-100" />
                </div>
                <div className="space-y-3">
                  <div className="h-2.5 rounded bg-slate-100" />
                  <div className="h-2.5 rounded bg-slate-100" />
                  <div className="h-2.5 w-2/3 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredInvoices.length ? (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {filteredInvoices.map((invoice) => (
              <SavedInvoiceCard
                key={invoice.id}
                invoice={invoice}
                busyId={busyId}
                onEdit={() => router.push(`/pre-invoices/invoice/${invoice.id}`)}
                onDuplicate={() => duplicateInvoice(invoice)}
                onToggleConverted={() => void toggleConvertedStatus(invoice)}
                onDeleteStart={() => setDeleteId(invoice.id)}
                onExport={(format) => exportSaved(invoice, format)}
              />
            ))}
          </div>
        ) : (
          <div className="app-panel border-dashed px-5 py-16 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <FileX2 size={25} />
            </span>
            <h2 className="mt-4 text-base font-extrabold text-slate-800">
              {loaded && invoices.length === 0
                ? 'هنوز پیش‌فاکتوری ذخیره نشده است'
                : 'نتیجه‌ای پیدا نشد'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-slate-400">
              {loaded && invoices.length === 0
                ? 'بعد از تکمیل فرم صدور، روی «ذخیره پیش‌فاکتور» بزن و نام مشتری را ثبت کن. سند در همین صفحه نمایش داده می‌شود.'
                : 'فیلترها را تغییر بده یا عبارت جست‌وجو را کوتاه‌تر کن.'}
            </p>
            {loaded && invoices.length === 0 ? (
              <Button asChild size="sm" className="mt-5">
                <Link href="/pre-invoices">ایجاد اولین پیش‌فاکتور</Link>
              </Button>
            ) : null}
          </div>
        )}
      </main>
      <DeleteConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => {
          if (!deletePending) setDeleteId(null);
        }}
        onConfirm={() => {
          if (deleteId) void removeInvoice(deleteId);
        }}
        title="حذف پیش‌فاکتور"
        description={`پیش‌فاکتور «${invoices.find((invoice) => invoice.id === deleteId)?.customerName ?? ''}» حذف شود؟ این عملیات قابل بازگشت نیست.`}
        isPending={deletePending}
      />
    </>
  );
}

interface SavedInvoiceCardProps {
  invoice: SavedInvoice;
  busyId: string | null;
  onEdit: () => void;
  onDuplicate: () => void;
  onToggleConverted: () => void;
  onDeleteStart: () => void;
  onExport: (format: ExportFormat) => void;
}

function SavedInvoiceCard({
  invoice,
  busyId,
  onEdit,
  onDuplicate,
  onToggleConverted,
  onDeleteStart,
  onExport,
}: SavedInvoiceCardProps) {
  const totals = calculateInvoiceTotals(invoice.draft);
  const excelBusy = busyId === `${invoice.id}:excel`;
  const pdfBusy = busyId === `${invoice.id}:pdf`;

  return (
    <article className="invoice-row app-panel app-panel-hover flex min-w-0 flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <FileText size={18} />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-extrabold text-slate-900">
              {invoice.customerName}
            </h2>
            <p className="mt-1 truncate text-[11px] text-slate-500">
              {invoice.draft.invoiceNumber
                ? `شماره ${invoice.draft.invoiceNumber}`
                : 'بدون شماره پیش‌فاکتور'}
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            invoice.isConvertedToInvoice
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-sky-50 text-sky-700'
          }`}
        >
          {invoice.isConvertedToInvoice ? 'فاکتور شده' : 'پیش‌فاکتور'}
        </span>
      </div>

      <div className="my-4 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3">
        <div>
          <p className="text-[11px] text-slate-500">تاریخ صدور</p>
          <p className="mt-1 text-xs font-semibold text-slate-700 tabular-nums">
            {dateLabel(invoice.draft.issueDate)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-slate-500">مبلغ نهایی</p>
          <p className="mt-1 truncate text-xs font-extrabold text-slate-900 tabular-nums">
            {formatRial(totals.total)} <span className="font-normal text-slate-400">ریال</span>
          </p>
        </div>
      </div>

      <div className="space-y-2 text-[11px]">
        <div className="flex items-start justify-between gap-3">
          <span className="shrink-0 text-slate-400">فروشنده</span>
          <span className="truncate text-left font-semibold text-slate-700">
            {invoice.draft.seller.name || '—'}
          </span>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="shrink-0 text-slate-400">خریدار</span>
          <span className="truncate text-left font-semibold text-slate-700">
            {invoice.draft.buyer.name || '—'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-slate-400">اقلام</span>
          <span className="font-semibold text-slate-700 tabular-nums">
            {invoice.draft.items.length.toLocaleString('fa-IR')} قلم
          </span>
        </div>
      </div>

      <div className="mt-auto pt-5">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="mb-2 w-full"
          onClick={onToggleConverted}
        >
          {invoice.isConvertedToInvoice ? <Undo2 size={14} /> : <CheckCircle2 size={14} />}
          {invoice.isConvertedToInvoice
            ? 'بازگرداندن به پیش‌فاکتور'
            : 'علامت‌گذاری به‌عنوان فاکتور شده'}
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" onClick={onEdit}>
            <Pencil size={14} /> ویرایش پیش‌فاکتور
          </Button>
          <Button type="button" variant="secondary" onClick={onDuplicate}>
            <Copy size={14} /> ساخت نسخه کپی
          </Button>
        </div>
        <div className="mt-2 grid grid-cols-[1fr_1fr_auto] gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onExport('excel')}
            disabled={busyId !== null}
          >
            <FileSpreadsheet size={14} /> {excelBusy ? 'در حال ساخت' : 'Excel'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onExport('pdf')}
            disabled={busyId !== null}
          >
            <FileText size={14} /> {pdfBusy ? 'در حال ساخت' : 'PDF'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onDeleteStart}
            aria-label="حذف پیش‌فاکتور"
          >
            <Trash2 size={15} />
          </Button>
        </div>
      </div>
    </article>
  );
}
