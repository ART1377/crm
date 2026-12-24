'use client';

import { DeleteConfirmDialog } from '@/components/shared/delete-dialog';
import { AppNavigation } from '@/features/preinvoice/components/app-navigation';
import { Button } from '@/features/preinvoice/components/ui/button';
import { Input, Textarea } from '@/features/preinvoice/components/ui/input';
import { Select, type SelectOption } from '@/features/preinvoice/components/ui/select';
import { useUrlSyncedFilters } from '@/features/preinvoice/hooks/use-url-synced-filters';
import { Field } from '@/features/preinvoice/invoice/components/field';
import {
  findDuplicateCompany,
  loadSavedCompanies,
  normalizeSearchText,
  saveCompanies,
} from '@/features/preinvoice/repositories/company-registry';
import type {
  CompanyRole,
  PartyDetails,
  SavedCompany,
} from '@/features/preinvoice/types/preinvoice';
import {
  ArrowDownUp,
  Building2,
  Check,
  CirclePlus,
  ClipboardList,
  MapPin,
  Pencil,
  Phone,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import toast from 'react-hot-toast';

const EMPTY_DETAILS: PartyDetails = {
  name: '',
  economicNumber: '',
  registrationNumber: '',
  postalCode: '',
  nationalId: '',
  address: '',
  phone: '',
};

const ROLE_OPTIONS: SelectOption[] = [
  { value: 'both', label: 'فروشنده و خریدار' },
  { value: 'seller', label: 'فروشنده' },
  { value: 'buyer', label: 'خریدار' },
];

const DEFAULT_FILTERS = { q: '', role: 'all' };

const FILTER_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'همه شرکت‌ها' },
  { value: 'seller', label: 'فروشنده‌ها' },
  { value: 'buyer', label: 'خریدارها' },
  { value: 'both', label: 'مشترک' },
];

function roleLabel(role: CompanyRole): string {
  if (role === 'seller') return 'فروشنده';
  if (role === 'buyer') return 'خریدار';
  return 'فروشنده و خریدار';
}

function normalize(value: string): string {
  return normalizeSearchText(value);
}

export function CompaniesPage({ embedded = false }: { embedded?: boolean }) {
  const [companies, setCompanies] = useState<SavedCompany[]>([]);
  const [loaded, setLoaded] = useState(false);
  const { filters, setFilter } = useUrlSyncedFilters(DEFAULT_FILTERS, 'companies_');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [role, setRole] = useState<CompanyRole>('both');
  const [details, setDetails] = useState<PartyDetails>({ ...EMPTY_DETAILS });

  useEffect(() => {
    let active = true;
    void loadSavedCompanies()
      .then((items) => {
        if (active) setCompanies(items);
      })
      .catch((loadError) =>
        toast.error(
          loadError instanceof Error ? loadError.message : 'بارگذاری دفترچه شرکت‌ها انجام نشد.'
        )
      )
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistCompanies = async (nextCompanies: SavedCompany[]): Promise<boolean> => {
    try {
      await saveCompanies(nextCompanies);
      setCompanies(nextCompanies);
      return true;
    } catch (storageError) {
      toast.error(
        storageError instanceof Error ? storageError.message : 'ذخیره اطلاعات انجام نشد.'
      );
      return false;
    }
  };

  const filteredCompanies = useMemo(() => {
    const query = normalize(filters.q.trim());
    return companies
      .filter(
        (company) =>
          filters.role === 'all' ||
          (filters.role === 'seller' && company.role !== 'buyer') ||
          (filters.role === 'buyer' && company.role !== 'seller') ||
          company.role === filters.role
      )
      .filter((company) => {
        if (!query) return true;
        const searchable = [
          company.details.name,
          company.details.nationalId,
          company.details.economicNumber,
          company.details.registrationNumber,
          company.details.postalCode,
          company.details.address,
          company.details.phone,
        ];
        return searchable.some((value) => normalize(value).includes(query));
      })
      .sort((a, b) => a.details.name.localeCompare(b.details.name, 'fa'));
  }, [companies, filters.role, filters.q]);

  const resetForm = () => {
    setEditingId(null);
    setRole('both');
    setDetails({ ...EMPTY_DETAILS });
  };

  const updateDetail = (field: keyof PartyDetails, value: string) => {
    setDetails((current) => ({ ...current, [field]: value }));
  };

  const saveCompany = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextDetails: PartyDetails = {
      name: details.name.trim(),
      economicNumber: details.economicNumber.trim(),
      registrationNumber: details.registrationNumber.trim(),
      postalCode: details.postalCode.trim(),
      nationalId: details.nationalId.trim(),
      address: details.address.trim(),
      phone: details.phone.trim(),
    };

    if (!nextDetails.name) {
      toast.error('نام شخص حقیقی یا حقوقی را وارد کنید.');
      return;
    }

    const duplicate = findDuplicateCompany(companies, nextDetails, editingId);
    if (duplicate) {
      const matchField =
        normalize(nextDetails.nationalId) &&
        normalize(nextDetails.nationalId) === normalize(duplicate.details.nationalId)
          ? 'شناسه ملی'
          : normalize(nextDetails.economicNumber) &&
              normalize(nextDetails.economicNumber) === normalize(duplicate.details.economicNumber)
            ? 'شماره اقتصادی'
            : 'نام شرکت';
      toast.error(
        `این شرکت با همین ${matchField} قبلاً با نام «${duplicate.details.name}» ثبت شده است. همان مورد را ویرایش کن؛ ثبت نسخه‌ی تکراری مجاز نیست.`
      );
      return;
    }
    if (editingId) {
      const nextCompanies = companies.map((company) =>
        company.id === editingId ? { ...company, role, details: nextDetails } : company
      );
      if (!(await persistCompanies(nextCompanies))) return;
      toast.success('تغییرات شرکت ذخیره شد.');
    } else {
      if (companies.length >= 500) {
        toast.error('حداکثر ۵۰۰ شرکت در دفترچه قابل نگهداری است.');
        return;
      }
      if (
        !(await persistCompanies([
          ...companies,
          { id: crypto.randomUUID(), role, details: nextDetails },
        ]))
      )
        return;
      toast.success('شرکت جدید به دفترچه اضافه شد.');
    }
    resetForm();
  };

  const beginEdit = (company: SavedCompany) => {
    setEditingId(company.id);
    setRole(company.role);
    setDetails({ ...company.details });
  };

  const removeCompany = async (id: string) => {
    setDeletePending(true);
    try {
      if (!(await persistCompanies(companies.filter((company) => company.id !== id)))) return;
      setDeleteId(null);
      if (editingId === id) resetForm();
      toast.success('شرکت از دفترچه حذف شد.');
    } finally {
      setDeletePending(false);
    }
  };

  const sellerCount = companies.filter((company) => company.role !== 'buyer').length;
  const buyerCount = companies.filter((company) => company.role !== 'seller').length;

  return (
    <>
      {!embedded ? <AppNavigation active="master-data" /> : null}
      <main className="mx-auto min-h-full w-full max-w-[1400px] px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
        <div className="page-header mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="page-eyebrow mb-2 flex items-center gap-2">
              <Building2 size={14} /> دفترچه اطلاعات تجاری
            </p>
            <h1 className="page-title">شرکت‌های ذخیره‌شده</h1>
            <p className="page-description mt-2 max-w-2xl">
              اطلاعات کامل اشخاص حقیقی و حقوقی را یک‌بار ثبت کن و در هر پیش‌فاکتور با نام یا شناسه
              ملی فراخوانی کن.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/pre-invoices">
              <CirclePlus size={16} /> صدور پیش‌فاکتور جدید
            </Link>
          </Button>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <MetricCard label="کل شرکت‌ها" value={companies.length} icon={<Building2 size={17} />} />
          <MetricCard
            label="قابل استفاده به‌عنوان فروشنده"
            value={sellerCount}
            icon={<ClipboardList size={17} />}
          />
          <MetricCard
            label="قابل استفاده به‌عنوان خریدار"
            value={buyerCount}
            icon={<ShieldCheck size={17} />}
          />
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(370px,0.75fr)]">
          <section className="app-panel min-w-0 p-4 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">فهرست شرکت‌ها</h2>
                <p className="mt-1 text-xs text-slate-400">
                  جست‌وجو در نام، شناسه ملی، شماره اقتصادی، نشانی و تلفن
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600 tabular-nums">
                {filteredCompanies.length.toLocaleString('fa-IR')} مورد
              </span>
            </div>

            <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
              <div className="relative">
                <Search
                  size={16}
                  className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-slate-400"
                />
                <Input
                  value={filters.q}
                  onChange={(event) => setFilter('q', event.target.value)}
                  placeholder="نام شرکت یا شناسه ملی را جست‌وجو کن..."
                  className="pr-10"
                />
              </div>
              <Select
                value={filters.role}
                options={FILTER_OPTIONS}
                onChange={(value) => setFilter('role', value)}
                ariaLabel="فیلتر نوع شرکت"
              />
            </div>

            {!loaded ? (
              <div className="grid gap-3 md:grid-cols-2" aria-label="در حال بارگذاری شرکت‌ها">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="animate-pulse rounded-2xl border border-slate-200 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="size-10 rounded-xl bg-slate-100" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-2/3 rounded bg-slate-100" />
                        <div className="h-2.5 w-1/3 rounded bg-slate-100" />
                      </div>
                    </div>
                    <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                      <div className="h-2.5 rounded bg-slate-100" />
                      <div className="h-2.5 rounded bg-slate-100" />
                      <div className="h-2.5 w-4/5 rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredCompanies.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredCompanies.map((company) => (
                  <article
                    key={company.id}
                    className="company-row group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-[0_16px_34px_-24px_rgba(15,23,42,0.38)]"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-sky-100 bg-gradient-to-br from-sky-50 to-indigo-50 text-sky-700">
                        <Building2 size={19} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3
                          className="line-clamp-2 min-h-5 text-sm leading-6 font-extrabold text-slate-900"
                          title={company.details.name}
                        >
                          {company.details.name}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-sky-100 bg-sky-50 px-2.5 py-1 text-[10px] font-semibold text-sky-700">
                            {roleLabel(company.role)}
                          </span>
                          {company.details.nationalId ? (
                            <span
                              className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[10px] text-slate-500"
                              dir="ltr"
                            >
                              {company.details.nationalId}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="min-w-0 rounded-xl bg-slate-50 px-3 py-2.5">
                        <p className="text-[10px] font-medium text-slate-400">شماره اقتصادی</p>
                        <p className="mt-1 truncate text-xs font-semibold text-slate-700" dir="ltr">
                          {company.details.economicNumber || '—'}
                        </p>
                      </div>
                      <div className="min-w-0 rounded-xl bg-slate-50 px-3 py-2.5">
                        <p className="text-[10px] font-medium text-slate-400">شماره ثبت</p>
                        <p className="mt-1 truncate text-xs font-semibold text-slate-700" dir="ltr">
                          {company.details.registrationNumber || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 min-h-[58px] space-y-2 rounded-xl border border-slate-100 px-3 py-2.5">
                      <div className="flex items-start gap-2.5">
                        <MapPin size={14} className="mt-0.5 shrink-0 text-slate-400" />
                        <p className="line-clamp-2 text-[11px] leading-5 text-slate-600">
                          {company.details.address || 'نشانی ثبت نشده'}
                        </p>
                      </div>
                      {company.details.phone ? (
                        <div className="flex items-center gap-2.5">
                          <Phone size={13} className="shrink-0 text-slate-400" />
                          <span className="text-[11px] font-medium text-slate-600" dir="ltr">
                            {company.details.phone}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => beginEdit(company)}
                      >
                        <Pencil size={14} /> ویرایش اطلاعات
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        onClick={() => setDeleteId(company.id)}
                        aria-label={`حذف ${company.details.name}`}
                        title="حذف شرکت"
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 px-5 py-14 text-center">
                <Building2 size={30} className="mx-auto text-slate-300" />
                <h3 className="mt-3 text-sm font-bold text-slate-700">
                  {companies.length ? 'شرکتی با این مشخصات پیدا نشد' : 'دفترچه شرکت‌ها خالی است'}
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-400">
                  {companies.length
                    ? 'عبارت جست‌وجو یا فیلتر را تغییر بده.'
                    : 'از فرم کنار صفحه اولین شخص حقیقی یا حقوقی را ثبت کن. دو شرکت نمونه موجود در فایل مرجع به‌صورت اولیه ثبت شده‌اند؛ می‌توانی آن‌ها را ویرایش یا حذف کنی.'}
                </p>
              </div>
            )}
          </section>

          <section className="app-panel p-4 sm:p-6 xl:sticky xl:top-24">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold text-sky-700">
                  {editingId ? 'ویرایش اطلاعات' : 'ثبت اطلاعات جدید'}
                </p>
                <h2 className="mt-1 text-base font-extrabold text-slate-900">
                  {editingId ? 'ویرایش شرکت' : 'افزودن شرکت'}
                </h2>
              </div>
              {editingId ? (
                <Button type="button" size="sm" variant="ghost" onClick={resetForm}>
                  <X size={14} /> لغو ویرایش
                </Button>
              ) : (
                <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <CirclePlus size={17} />
                </span>
              )}
            </div>

            <form onSubmit={saveCompany} aria-busy={!loaded}>
              <fieldset disabled={!loaded} className="space-y-4">
                <Field label="نوع استفاده در پیش‌فاکتور" required>
                  <Select
                    value={role}
                    options={ROLE_OPTIONS}
                    onChange={(value) => setRole(value as CompanyRole)}
                    ariaLabel="نوع استفاده شرکت"
                  />
                </Field>
                <Field label="نام شخص حقیقی / حقوقی" required>
                  <Input
                    value={details.name}
                    onChange={(event) => updateDetail('name', event.target.value)}
                    placeholder="نام کامل شرکت یا شخص"
                    maxLength={50}
                  />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="شناسه ملی">
                    <Input
                      value={details.nationalId}
                      onChange={(event) => updateDetail('nationalId', event.target.value)}
                      dir="ltr"
                      inputMode="numeric"
                      placeholder="شناسه ملی"
                      maxLength={20}
                    />
                  </Field>
                  <Field label="شماره اقتصادی">
                    <Input
                      value={details.economicNumber}
                      onChange={(event) => updateDetail('economicNumber', event.target.value)}
                      dir="ltr"
                      inputMode="numeric"
                      placeholder="شماره اقتصادی"
                      maxLength={20}
                    />
                  </Field>
                  <Field label="شماره ثبت">
                    <Input
                      value={details.registrationNumber}
                      onChange={(event) => updateDetail('registrationNumber', event.target.value)}
                      dir="ltr"
                      inputMode="numeric"
                      maxLength={12}
                    />
                  </Field>
                  <Field label="کد پستی">
                    <Input
                      value={details.postalCode}
                      onChange={(event) => updateDetail('postalCode', event.target.value)}
                      dir="ltr"
                      inputMode="numeric"
                      maxLength={12}
                    />
                  </Field>
                </div>
                <Field label="نشانی کامل">
                  <Textarea
                    value={details.address}
                    onChange={(event) => updateDetail('address', event.target.value)}
                    rows={3}
                    maxLength={120}
                    placeholder="استان، شهر، خیابان، پلاک و ..."
                  />
                </Field>
                <Field label="تلفن / فکس">
                  <Input
                    value={details.phone}
                    onChange={(event) => updateDetail('phone', event.target.value)}
                    dir="ltr"
                    inputMode="tel"
                    maxLength={20}
                    placeholder="شماره تماس"
                  />
                </Field>

                <div className="flex gap-2 pt-1">
                  <Button type="submit" size="lg" className="flex-1">
                    <Check size={16} /> {editingId ? 'ذخیره تغییرات' : 'ثبت شرکت در دفترچه'}
                  </Button>
                  {editingId ? (
                    <Button type="button" variant="secondary" size="lg" onClick={resetForm}>
                      انصراف
                    </Button>
                  ) : null}
                </div>
              </fieldset>
            </form>
            <div className="mt-5 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[10px] leading-5 text-slate-500">
              <ArrowDownUp size={14} className="mt-0.5 shrink-0 text-slate-400" />
              اطلاعات این دفترچه فقط در همین مرورگر ذخیره می‌شود. در فرم پیش‌فاکتور با جست‌وجوی نام
              یا شناسه ملی می‌توان همه اطلاعات ثبت‌شده را بازیابی کرد.
            </div>
          </section>
        </div>
      </main>
      <DeleteConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => {
          if (!deletePending) setDeleteId(null);
        }}
        onConfirm={() => {
          if (deleteId) void removeCompany(deleteId);
        }}
        title="حذف شرکت از دفترچه"
        description={`شرکت «${companies.find((company) => company.id === deleteId)?.details.name ?? ''}» از دفترچه شرکت‌ها حذف شود؟`}
        isPending={deletePending}
      />
    </>
  );
}

function MetricCard({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <div className="app-panel flex items-center gap-3 p-4">
      <span className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
        {icon}
      </span>
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#123650] tabular-nums">
          {value.toLocaleString('fa-IR')}
        </p>
      </div>
    </div>
  );
}
