'use client';

import { useState } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { DeleteConfirmDialog } from '@/components/shared/delete-dialog';
import { MultiSelect } from '@/components/shared/multi-select';
import { PersianDatePicker } from '@/components/shared/persian-date-picker';

import { AppNavigation } from '@/features/preinvoice/components/app-navigation';
import { Button } from '@/features/preinvoice/components/ui/button';
import { Input } from '@/features/preinvoice/components/ui/input';
import { Select, type SelectOption } from '@/features/preinvoice/components/ui/select';
import {
  getMultiSelectValues,
  useInvoiceFilters,
} from '@/features/preinvoice/hooks/use-invoice-filters';
import {
  useDeleteInvoice,
  useDuplicateInvoice,
  useExportInvoice,
  useInvoices,
  useToggleConverted,
} from '@/features/preinvoice/hooks/use-invoices';
import type { ExportFormat, SavedInvoice } from '@/features/preinvoice/types/preinvoice';
import { calculateInvoiceTotals, formatRial } from '@/features/preinvoice/utils/calculations';
import {
  gregorianInputToJalaliDate,
  jalaliDateToGregorianInput,
} from '@/features/preinvoice/utils/persian-date';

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

export function SavedInvoicesPage() {
  const router = useRouter();

  // Data layer (React Query)
  const { data: invoices = [], isLoading } = useInvoices();
  const deleteInvoice = useDeleteInvoice();
  const duplicateInvoice = useDuplicateInvoice();
  const toggleConverted = useToggleConverted();
  const exportInvoice = useExportInvoice();

  // Filtering logic (URL-synced)
  const {
    filters,
    setFilter,
    advancedOpen,
    advancedFilterOptions,
    filteredInvoices,
    totalSum,
    handleFromDateChange,
    handleToDateChange,
    resetAdvancedFilters,
    setSort,
  } = useInvoiceFilters(invoices);

  // UI state
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleDelete = () => {
    if (!deleteId) return;
    deleteInvoice.mutate(deleteId, {
      onSuccess: () => setDeleteId(null),
    });
  };

  const handleExport = (invoice: SavedInvoice, format: ExportFormat) => {
    setBusyId(`${invoice.id}:${format}`);
    exportInvoice.mutate(
      { format, draft: invoice.draft, label: invoice.customerName },
      { onSettled: () => setBusyId(null) }
    );
  };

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
              onChange={setSort}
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

        {isLoading ? (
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
                onDuplicate={() => duplicateInvoice.mutate(invoice)}
                onToggleConverted={() => toggleConverted.mutate(invoice)}
                onDeleteStart={() => setDeleteId(invoice.id)}
                onExport={(format) => handleExport(invoice, format)}
              />
            ))}
          </div>
        ) : (
          <div className="app-panel border-dashed px-5 py-16 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <FileX2 size={25} />
            </span>
            <h2 className="mt-4 text-base font-extrabold text-slate-800">
              {invoices.length === 0 ? 'هنوز پیش‌فاکتوری ذخیره نشده است' : 'نتیجه‌ای پیدا نشد'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-slate-400">
              {invoices.length === 0
                ? 'بعد از تکمیل فرم صدور، روی «ذخیره پیش‌فاکتور» بزن و نام مشتری را ثبت کن. سند در همین صفحه نمایش داده می‌شود.'
                : 'فیلترها را تغییر بده یا عبارت جست‌وجو را کوتاه‌تر کن.'}
            </p>
            {invoices.length === 0 ? (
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
          if (!deleteInvoice.isPending) setDeleteId(null);
        }}
        onConfirm={handleDelete}
        title="حذف پیش‌فاکتور"
        description={`پیش‌فاکتور «${invoices.find((invoice) => invoice.id === deleteId)?.customerName ?? ''}» حذف شود؟ این عملیات قابل بازگشت نیست.`}
        isPending={deleteInvoice.isPending}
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
