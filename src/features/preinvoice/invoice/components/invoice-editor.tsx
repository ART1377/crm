'use client';

import type { Lead } from '@/features/leads/types/leads-types';
import { AppNavigation } from '@/features/preinvoice/components/app-navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { preInvoiceDataClient } from '../../api/collections-client';
import { downloadInvoice } from '../../api/export-client';
import { EMPTY_INVOICE } from '../../constants/defaults';
import {
  findDuplicateCompany,
  loadSavedCompanies,
  saveCompanies,
} from '../../repositories/company-registry';
import {
  findDuplicateProduct,
  loadSavedProducts,
  saveProducts,
} from '../../repositories/product-registry';
import { loadSavedUnits } from '../../repositories/unit-registry';
import { invoiceDraftSchema } from '../../schemas/invoice.schema';
import type {
  CompanyRole,
  ExportFormat,
  InvoiceDraft,
  PartyDetails,
  PaymentCondition,
  SavedCompany,
  SavedInvoice,
  SavedProduct,
  SavedUnit,
} from '../../types/preinvoice';
import { calculateInvoiceTotals } from '../../utils/calculations';
import { formatJalaliDate } from '../../utils/persian-date';
import { numberToPersianWords } from '../../utils/persian-words';
import { InvoiceHeader } from './invoice-header';
import { InvoiceMetaCard } from './invoice-meta-card';
import { LineItemsEditor } from './line-items-editor';
import { PartyCard } from './party-card';
import { PaymentNotesCard } from './payment-notes-card';
import { leadArchiveName, SaveInvoiceDialog } from './save-invoice-dialog';
import { SummaryCard } from './summary-card';

interface InvoiceEditorProps {
  invoiceId?: string;
}

async function loadAllCrmLeads(): Promise<Lead[]> {
  // Use deterministic ordering while paginating so records sharing the same
  // createdAt value cannot drift across page boundaries.
  const leadsById = new Map<string, Lead>();
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await fetch(
      `/api/leads?page=${page}&limit=1000&sortBy=createdAt&sortOrder=desc&stablePagination=1`,
      { cache: 'no-store' }
    );
    if (!response.ok) throw new Error('فهرست سرنخ‌های CRM دریافت نشد.');
    const result = (await response.json()) as { leads?: Lead[]; hasMore?: boolean };
    for (const lead of result.leads ?? []) {
      if (lead?.id) leadsById.set(lead.id, lead);
    }
    hasMore = Boolean(result.hasMore);
    page += 1;
    if (page > 100) throw new Error('تعداد صفحات سرنخ‌ها از حد مجاز بیشتر است.');
  }

  return Array.from(leadsById.values());
}

export function InvoiceEditor({ invoiceId }: InvoiceEditorProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<InvoiceDraft>({
    ...EMPTY_INVOICE,
    seller: { ...EMPTY_INVOICE.seller },
    buyer: { ...EMPTY_INVOICE.buyer },
    items: [],
  });
  const [companies, setCompanies] = useState<SavedCompany[]>([]);
  const [units, setUnits] = useState<SavedUnit[]>([]);
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [savedInvoices, setSavedInvoices] = useState<SavedInvoice[]>([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(invoiceId ?? null);
  const [customerLeads, setCustomerLeads] = useState<Lead[]>([]);
  const [linkedLeadId, setLinkedLeadId] = useState<string>('');
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState<ExportFormat | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [companyItems, unitItems, productItems, invoices, customerResponse] =
          await Promise.all([
            loadSavedCompanies(),
            loadSavedUnits(),
            loadSavedProducts(),
            preInvoiceDataClient.invoices.list(),
            loadAllCrmLeads(),
          ]);
        if (!active) return;
        setCompanies(companyItems);
        setUnits(unitItems);
        setProducts(productItems);
        setSavedInvoices(invoices);
        const leads = customerResponse;
        setCustomerLeads(leads);
        if (!invoiceId) {
          const requestedLeadId = new URLSearchParams(window.location.search).get('leadId') ?? '';
          const linkedLead = leads.find((lead: Lead) => lead.id === requestedLeadId);
          if (linkedLead) {
            setLinkedLeadId(linkedLead.id);
          }
          setDraft((current) => ({
            ...current,
            issueDate: current.issueDate || formatJalaliDate(new Date()),
          }));
        } else {
          const existing = invoices.find((invoice) => invoice.id === invoiceId);
          if (existing) {
            setDraft(existing.draft);
            setLinkedLeadId(existing.leadId ?? '');
            setActiveInvoiceId(existing.id);
          } else {
            setActiveInvoiceId(null);
            toast.error('پیش‌فاکتور موردنظر در فهرست ذخیره‌شده پیدا نشد.');
          }
        }
      } catch (loadError) {
        if (active)
          toast.error(
            loadError instanceof Error ? loadError.message : 'بارگذاری اطلاعات ذخیره‌شده انجام نشد.'
          );
      } finally {
        if (active) setDataLoaded(true);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [invoiceId]);

  const totals = useMemo(() => calculateInvoiceTotals(draft), [draft]);
  const amountInWords = useMemo(() => {
    // Invoice figures stay in Rial; only their written representation is converted to Toman.
    const roundedTomanTotal = Math.round(totals.total / 10);
    return Number.isSafeInteger(roundedTomanTotal) && roundedTomanTotal >= 0
      ? numberToPersianWords(roundedTomanTotal, 'تومان')
      : 'مبلغ از محدوده قابل محاسبه بیشتر است';
  }, [totals.total]);

  const updateMeta = (field: 'invoiceNumber' | 'issueDate', value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const updateParty = (party: 'seller' | 'buyer', field: keyof PartyDetails, value: string) => {
    setDraft((current) => ({ ...current, [party]: { ...current[party], [field]: value } }));
  };

  const selectCompany = (party: 'seller' | 'buyer', company: SavedCompany) => {
    setDraft((current) => ({ ...current, [party]: { ...company.details } }));
    toast.success(
      `تمام اطلاعات «${company.details.name}» در بخش ${party === 'seller' ? 'فروشنده' : 'خریدار'} قرار گرفت.`
    );
  };

  const createCompany = async (
    details: PartyDetails,
    role: CompanyRole
  ): Promise<SavedCompany | null> => {
    const duplicate = findDuplicateCompany(companies, details);
    if (!duplicate && companies.length >= 500)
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
        role: duplicate.role === role ? duplicate.role : 'both',
        details: mergedDetails,
      };
      nextCompanies = companies.map((item) => (item.id === duplicate.id ? company : item));
    } else {
      company = { id: crypto.randomUUID(), role, details };
      nextCompanies = [...companies, company];
    }

    await saveCompanies(nextCompanies);
    setCompanies(nextCompanies);
    toast.success(
      duplicate
        ? `«${company.details.name}» از قبل ثبت شده بود؛ اطلاعات آن به‌روزرسانی شد.`
        : 'شرکت جدید به دفترچه اضافه شد.'
    );
    return company;
  };

  const updatePaymentCondition = (paymentCondition: PaymentCondition) => {
    setDraft((current) => ({ ...current, paymentCondition }));
  };

  const saveProductToCatalogue = async (
    candidate: Pick<SavedProduct, 'title' | 'code' | 'unit' | 'kind'>
  ) => {
    const duplicate = findDuplicateProduct(products, candidate);
    if (duplicate) {
      toast.error(`«${duplicate.title}» قبلاً در کاتالوگ وجود دارد.`);
      return;
    }
    if (products.length >= 5000) {
      toast.error('ظرفیت کاتالوگ به ۵۰۰۰ مورد رسیده است.');
      return;
    }
    const now = new Date().toISOString();
    const next = [
      ...products,
      { id: crypto.randomUUID(), ...candidate, createdAt: now, updatedAt: now },
    ];
    try {
      await saveProducts(next);
      setProducts(next);
      toast.success('کالا یا خدمت در کاتالوگ داخلی ذخیره شد.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ذخیره کالا در کاتالوگ انجام نشد.');
    }
  };

  const exportFile = async (format: ExportFormat) => {
    if (exporting || saving) return;
    const parsed = invoiceDraftSchema.safeParse(draft);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'لطفاً اطلاعات پیش‌فاکتور را بررسی کن.');
      return;
    }

    setExporting(format);
    const toastId = toast.loading(
      format === 'excel' ? 'در حال ساخت فایل Excel...' : 'در حال آماده‌سازی فایل PDF...'
    );
    try {
      await downloadInvoice(format, parsed.data);
      toast.success(
        format === 'excel' ? 'فایل Excel آماده و دانلود شد.' : 'فایل PDF آماده و دانلود شد.',
        { id: toastId }
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ساخت فایل با خطا روبه‌رو شد.', {
        id: toastId,
      });
    } finally {
      setExporting(null);
    }
  };

  const closeSaveDialog = useCallback(() => setSaveDialogOpen(false), []);

  const persistInvoice = useCallback(
    async (lead: Lead) => {
      const parsed = invoiceDraftSchema.safeParse(draft);
      if (!parsed.success) {
        toast.error(
          parsed.error.issues[0]?.message ?? 'برای ذخیره، اطلاعات پیش‌فاکتور را کامل کن.'
        );
        setSaveDialogOpen(false);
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
        };
        const linkedRecord = { ...record, leadId: lead.id };
        const saved = existing
          ? await preInvoiceDataClient.invoices.update(linkedRecord)
          : await preInvoiceDataClient.invoices.create(linkedRecord);
        if (existing?.leadId)
          void queryClient.invalidateQueries({ queryKey: ['lead-pre-invoices', existing.leadId] });
        void queryClient.invalidateQueries({ queryKey: ['lead-pre-invoices', lead.id] });
        const nextInvoices = [saved, ...savedInvoices.filter((invoice) => invoice.id !== id)];
        setSavedInvoices(nextInvoices);
        setActiveInvoiceId(id);
        setLinkedLeadId(lead.id);
        setSaveDialogOpen(false);
        toast.success('پیش‌فاکتور در پایگاه‌داده CRM ذخیره شد.');
        if (!invoiceId) router.replace(`/pre-invoices/invoice/${id}`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'ذخیره پیش‌فاکتور انجام نشد.');
      } finally {
        setSaving(false);
      }
    },
    [activeInvoiceId, draft, invoiceId, queryClient, router, savedInvoices]
  );

  return (
    <>
      <AppNavigation active="create" />
      <main className="mx-auto min-h-full w-full max-w-[1400px] px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
        <InvoiceHeader
          exporting={exporting}
          saving={saving || !dataLoaded}
          isSaved={Boolean(activeInvoiceId)}
          onSave={() => setSaveDialogOpen(true)}
          onExport={exportFile}
        />

        <div className="space-y-4">
          <div>
            <InvoiceMetaCard
              invoiceNumber={draft.invoiceNumber}
              issueDate={draft.issueDate}
              color={draft.color}
              onColorChange={(color) => setDraft((current) => ({ ...current, color }))}
              onChange={updateMeta}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <PartyCard
              title="مشخصات فروشنده"
              step="۰۲"
              party={draft.seller}
              companies={companies.filter(
                (company) => company.role === 'seller' || company.role === 'both'
              )}
              showPhone
              phoneNote="تلفن فروشنده در فایل مبنا نمایش داده نمی‌شود؛ شماره تماس خریدار مطابق قالب اصلی حفظ شده است."
              onChange={(field, value) => updateParty('seller', field, value)}
              onSelectCompany={(company) => selectCompany('seller', company)}
              createRole="seller"
              onCreateCompany={createCompany}
            />
            <PartyCard
              title="مشخصات خریدار"
              step="۰۳"
              party={draft.buyer}
              companies={companies.filter(
                (company) => company.role === 'buyer' || company.role === 'both'
              )}
              showPhone
              onChange={(field, value) => updateParty('buyer', field, value)}
              onSelectCompany={(company) => selectCompany('buyer', company)}
              createRole="buyer"
              onCreateCompany={createCompany}
            />
          </div>

          <LineItemsEditor
            items={draft.items}
            units={units}
            products={products}
            onSaveProduct={saveProductToCatalogue}
            onChange={(items) => setDraft((current) => ({ ...current, items }))}
          />

          <div className="grid items-stretch gap-4 xl:grid-cols-2">
            <PaymentNotesCard
              paymentCondition={draft.paymentCondition}
              notes={draft.notes}
              onPaymentChange={updatePaymentCondition}
              onNotesChange={(notes) => setDraft((current) => ({ ...current, notes }))}
            />
            <SummaryCard
              totals={totals}
              itemCount={draft.items.length}
              amountInWords={amountInWords}
            />
          </div>
        </div>

        {!dataLoaded ? (
          <span className="sr-only" role="status">
            در حال بارگذاری اطلاعات ذخیره‌شده
          </span>
        ) : null}
        <footer className="mt-8 border-t border-slate-200/80 pt-4 text-center text-[11px] leading-6 text-slate-400">
          برای مدیریت شرکت‌ها، واحدها، کاتالوگ کالاها، الگوها و پیش‌فاکتورهای قبلی از منوی اطلاعات
          پایه و آرشیو استفاده کن.
        </footer>
      </main>

      <SaveInvoiceDialog
        open={saveDialogOpen}
        onClose={closeSaveDialog}
        onSave={persistInvoice}
        isSaving={saving}
        leads={customerLeads}
        initialLeadId={linkedLeadId}
      />
    </>
  );
}
