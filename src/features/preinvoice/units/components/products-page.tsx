'use client';

import { DeleteConfirmDialog } from '@/components/shared/delete-dialog';
import { Button } from '@/features/preinvoice/components/ui/button';
import { Input } from '@/features/preinvoice/components/ui/input';
import { Select } from '@/features/preinvoice/components/ui/select';
import { useUrlSyncedFilters } from '@/features/preinvoice/hooks/use-url-synced-filters';
import { Field } from '@/features/preinvoice/invoice/components/field';
import {
  findDuplicateProduct,
  loadSavedProducts,
  normalizeProductText,
  saveProducts,
} from '@/features/preinvoice/repositories/product-registry';
import type { ProductKind, SavedProduct } from '@/features/preinvoice/types/preinvoice';
import { Bookmark, Check, CirclePlus, Pencil, Search, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

const DEFAULT_FILTERS = { q: '', kind: 'all' };
const KIND_OPTIONS = [
  { value: 'all', label: 'همه کالاها و خدمات' },
  { value: 'goods', label: 'کالا' },
  { value: 'service', label: 'خدمت' },
];
const EMPTY_FORM = { title: '', code: '', unit: '', kind: 'goods' as ProductKind };

export function ProductsPage() {
  const { filters, setFilter } = useUrlSyncedFilters(DEFAULT_FILTERS, 'products_');
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    let active = true;
    void loadSavedProducts()
      .then((items) => {
        if (active) setProducts(items);
      })
      .catch((error) =>
        toast.error(error instanceof Error ? error.message : 'بارگذاری کاتالوگ انجام نشد.')
      )
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const query = normalizeProductText(filters.q);
    return products
      .filter(
        (product) =>
          (filters.kind === 'all' || product.kind === filters.kind) &&
          (!query ||
            normalizeProductText(`${product.title} ${product.code} ${product.unit}`).includes(
              query
            ))
      )
      .sort((a, b) => a.title.localeCompare(b.title, 'fa'));
  }, [filters.kind, filters.q, products]);

  const persist = async (next: SavedProduct[]) => {
    try {
      await saveProducts(next);
      setProducts(next);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ذخیره کاتالوگ انجام نشد.');
      return false;
    }
  };

  const reset = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const candidate = {
      title: form.title.trim().replace(/\s+/g, ' '),
      code: form.code.trim().replace(/\s/g, ''),
      unit: form.unit.trim().replace(/\s+/g, ' '),
      kind: form.kind,
    };
    if (!candidate.title) {
      toast.error('نام کالا یا خدمت را وارد کن.');
      return;
    }
    const duplicate = findDuplicateProduct(products, candidate, editingId);
    if (duplicate) {
      toast.error(`«${duplicate.title}» با همین شناسه یا نام و واحد قبلاً در کاتالوگ ثبت شده است.`);
      return;
    }

    const now = new Date().toISOString();
    if (editingId) {
      const next = products.map((product) =>
        product.id === editingId ? { ...product, ...candidate, updatedAt: now } : product
      );
      if (!(await persist(next))) return;
      toast.success('اطلاعات کالا یا خدمت ویرایش شد.');
    } else {
      if (products.length >= 5000) {
        toast.error('ظرفیت کاتالوگ به ۵۰۰۰ مورد رسیده است.');
        return;
      }
      const next = [
        ...products,
        { id: crypto.randomUUID(), ...candidate, createdAt: now, updatedAt: now },
      ];
      if (!(await persist(next))) return;
      toast.success('به کاتالوگ داخلی اضافه شد.');
    }
    reset();
  };

  const remove = async (id: string) => {
    setDeletePending(true);
    try {
      if (!(await persist(products.filter((product) => product.id !== id)))) return;
      setDeleteId(null);
      if (editingId === id) reset();
      toast.success('مورد از کاتالوگ حذف شد.');
    } finally {
      setDeletePending(false);
    }
  };

  return (
    <main className="mx-auto min-h-full w-full max-w-[1400px] px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
      <div className="page-header mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="page-eyebrow mb-2 flex items-center gap-2">
            <Bookmark size={14} /> اطلاعات پایه و کالاها
          </p>
          <h1 className="page-title">کاتالوگ کالاها و خدمات</h1>
          <p className="page-description mt-2 max-w-2xl">
            کالاها و خدمات پرکاربردت را همراه شناسه و واحد ذخیره کن تا هنگام صدور پیش‌فاکتور از همین
            فهرست انتخاب شوند.
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/pre-invoices">
            <CirclePlus size={16} /> صدور پیش‌فاکتور
          </Link>
        </Button>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(330px,0.65fr)]">
        <section className="app-panel min-w-0 p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">فهرست کالاها و خدمات</h2>
              <p className="mt-1 text-xs text-slate-400">
                شناسه کالا یکتا است؛ موارد بدون شناسه با نام و واحد کنترل می‌شوند.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600 tabular-nums">
              {filteredProducts.length.toLocaleString('fa-IR')} مورد
            </span>
          </div>
          <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_190px]">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-slate-400"
              />
              <Input
                value={filters.q}
                onChange={(event) => setFilter('q', event.target.value)}
                placeholder="جست‌وجوی نام، شناسه یا واحد..."
                className="pr-10"
              />
            </div>
            <Select
              value={filters.kind}
              options={KIND_OPTIONS}
              onChange={(value) => setFilter('kind', value)}
              ariaLabel="نوع مورد"
            />
          </div>
          {!loaded ? (
            <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
          ) : filteredProducts.length ? (
            <div className="space-y-2">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className="catalog-row flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 transition hover:border-slate-300 hover:bg-slate-50/60"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <Bookmark size={15} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-bold text-slate-800">{product.title}</p>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                          {product.kind === 'service' ? 'خدمت' : 'کالا'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400" dir="auto">
                        {[product.code || 'بدون شناسه', product.unit || 'بدون واحد'].join(' · ')}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setEditingId(product.id);
                        setForm({
                          title: product.title,
                          code: product.code,
                          unit: product.unit,
                          kind: product.kind,
                        });
                      }}
                      aria-label={`ویرایش ${product.title}`}
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      onClick={() => setDeleteId(product.id)}
                      aria-label={`حذف ${product.title}`}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 px-5 py-12 text-center text-xs leading-6 text-slate-400">
              هنوز کالایی ذخیره نشده یا نتیجه‌ای با این عبارت پیدا نشد. می‌توانی از فرم کنار صفحه
              مورد جدیدی اضافه کنی.
            </div>
          )}
        </section>

        <section className="app-panel p-4 sm:p-6">
          <div className="mb-5">
            <h2 className="text-base font-extrabold text-slate-900">
              {editingId ? 'ویرایش کالا یا خدمت' : 'افزودن به کاتالوگ'}
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              شناسه و واحد اختیاری‌اند؛ نام کالا یا خدمت الزامی است.
            </p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <Field label="نام کالا یا خدمت" required>
              <Input
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({ ...current, title: event.target.value }))
                }
                placeholder="مثلاً پنل LED سقفی"
                maxLength={80}
              />
            </Field>
            <Field label="شناسه کالا / خدمات">
              <Input
                value={form.code}
                onChange={(event) =>
                  setForm((current) => ({ ...current, code: event.target.value }))
                }
                placeholder="شناسه ۱۳ رقمی یا کد داخلی"
                maxLength={16}
                dir="ltr"
              />
            </Field>
            <Field label="واحد پیش‌فرض">
              <Input
                value={form.unit}
                onChange={(event) =>
                  setForm((current) => ({ ...current, unit: event.target.value }))
                }
                placeholder="مثلاً عدد، دستگاه یا سرویس"
                maxLength={20}
              />
            </Field>
            <Field label="نوع مورد">
              <Select
                value={form.kind}
                options={[
                  { value: 'goods', label: 'کالا' },
                  { value: 'service', label: 'خدمت' },
                ]}
                onChange={(value) =>
                  setForm((current) => ({ ...current, kind: value as ProductKind }))
                }
                ariaLabel="نوع کالا یا خدمت"
              />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1">
                {editingId ? <Check size={15} /> : <CirclePlus size={15} />}
                {editingId ? 'ذخیره تغییرات' : 'افزودن به کاتالوگ'}
              </Button>
              {editingId ? (
                <Button type="button" variant="secondary" onClick={reset}>
                  <X size={14} /> انصراف
                </Button>
              ) : null}
            </div>
          </form>
          <div className="mt-5 rounded-xl bg-slate-50 px-3.5 py-3 text-[11px] leading-6 text-slate-500">
            این کاتالوگ در حافظه محلی همین مرورگر ذخیره می‌شود. برای انتقال اطلاعات به دستگاه دیگر،
            از نسخه پشتیبان مرورگر یا خروجی داده استفاده کن.
          </div>
        </section>
      </div>
      <DeleteConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => {
          if (!deletePending) setDeleteId(null);
        }}
        onConfirm={() => {
          if (deleteId) void remove(deleteId);
        }}
        title="حذف کالا یا خدمت"
        description={`«${products.find((product) => product.id === deleteId)?.title ?? ''}» از کاتالوگ حذف شود؟`}
        isPending={deletePending}
      />
    </main>
  );
}
