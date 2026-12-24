'use client';

import { DeleteConfirmDialog } from '@/components/shared/delete-dialog';
import { Button } from '@/features/preinvoice/components/ui/button';
import { Input } from '@/features/preinvoice/components/ui/input';
import { useUrlSyncedFilters } from '@/features/preinvoice/hooks/use-url-synced-filters';
import { Field } from '@/features/preinvoice/invoice/components/field';
import {
  findDuplicateTemplate,
  loadInvoiceTemplates,
  normalizeTemplateName,
  saveInvoiceTemplates,
} from '@/features/preinvoice/repositories/template-registry';
import type { SavedInvoiceTemplate } from '@/features/preinvoice/types/preinvoice';
import { Bookmark, CalendarClock, Check, FilePlus2, Pencil, Search, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

const DEFAULT_FILTERS = { q: '' };

export function InvoiceTemplatesPage() {
  const { filters, setFilter } = useUrlSyncedFilters(DEFAULT_FILTERS, 'templates_');
  const [templates, setTemplates] = useState<SavedInvoiceTemplate[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  useEffect(() => {
    let active = true;
    void loadInvoiceTemplates()
      .then((items) => {
        if (active) setTemplates(items);
      })
      .catch((error) =>
        toast.error(error instanceof Error ? error.message : 'بارگذاری الگوها انجام نشد.')
      )
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = normalizeTemplateName(filters.q);
    return templates
      .filter((template) => !q || normalizeTemplateName(template.name).includes(q))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [filters.q, templates]);

  const persist = async (next: SavedInvoiceTemplate[]) => {
    try {
      await saveInvoiceTemplates(next);
      setTemplates(next);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ذخیره الگو انجام نشد.');
      return false;
    }
  };

  const rename = async (template: SavedInvoiceTemplate) => {
    const clean = editingName.trim().replace(/\s+/g, ' ');
    if (!clean) {
      toast.error('نام الگو را وارد کن.');
      return;
    }
    const duplicate = findDuplicateTemplate(templates, clean, template.id);
    if (duplicate) {
      toast.error('الگویی با این نام از قبل وجود دارد.');
      return;
    }
    const next = templates.map((item) =>
      item.id === template.id ? { ...item, name: clean, updatedAt: new Date().toISOString() } : item
    );
    if (!(await persist(next))) return;
    setEditingId(null);
    setEditingName('');
    toast.success('نام الگو تغییر کرد.');
  };

  const remove = async (id: string) => {
    setDeletePending(true);
    try {
      if (!(await persist(templates.filter((template) => template.id !== id)))) return;
      setDeleteId(null);
      toast.success('الگو حذف شد.');
    } finally {
      setDeletePending(false);
    }
  };

  return (
    <main className="mx-auto min-h-full w-full max-w-[1400px] px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
      <div className="page-header mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="page-eyebrow mb-2 flex items-center gap-2">
            <Bookmark size={14} /> الگوهای آماده
          </p>
          <h1 className="page-title">الگوهای پیش‌فاکتور</h1>
          <p className="page-description mt-2 max-w-2xl">
            الگوها از روی پیش‌فاکتورهای فعلی ذخیره می‌شوند. از صفحه صدور می‌توانی یک الگو را برای
            پیش‌فاکتور جدید اعمال کنی.
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/pre-invoices">
            <FilePlus2 size={16} /> ساخت پیش‌فاکتور از الگو
          </Link>
        </Button>
      </div>

      <section className="app-panel p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">فهرست الگوها</h2>
            <p className="mt-1 text-xs text-slate-400">
              شماره و تاریخ پیش‌فاکتور هنگام استفاده از الگو حفظ می‌شوند.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600">
            {filtered.length.toLocaleString('fa-IR')} الگو
          </span>
        </div>
        <div className="relative mb-4 max-w-lg">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-slate-400"
          />
          <Input
            value={filters.q}
            onChange={(event) => setFilter('q', event.target.value)}
            placeholder="جست‌وجوی نام الگو..."
            className="pr-10"
          />
        </div>
        {!loaded ? (
          <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
        ) : filtered.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((template) => (
              <article
                key={template.id}
                className="template-row min-w-0 rounded-xl border border-slate-200 p-4 transition hover:border-slate-300 hover:bg-slate-50/50"
              >
                {editingId === template.id ? (
                  <div className="space-y-3">
                    <Field label="نام جدید الگو">
                      <Input
                        value={editingName}
                        onChange={(event) => setEditingName(event.target.value)}
                        maxLength={60}
                        autoFocus
                      />
                    </Field>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        className="flex-1"
                        onClick={() => rename(template)}
                      >
                        <Check size={14} /> ذخیره
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setEditingId(null)}
                      >
                        <X size={14} /> انصراف
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-extrabold text-slate-900">
                          {template.name}
                        </h3>
                        <p className="mt-1 truncate text-[11px] text-slate-500">
                          {template.draft.buyer.name || 'بدون خریدار ثبت‌شده'}
                        </p>
                      </div>
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                        <Bookmark size={16} />
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2 text-[10px] text-slate-500">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1">
                        {template.draft.items.length.toLocaleString('fa-IR')} قلم
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1">
                        {template.draft.paymentCondition === 'cash'
                          ? 'نقدی'
                          : template.draft.paymentCondition === 'non-cash'
                            ? 'غیرنقدی'
                            : 'شرایط پرداخت نامشخص'}
                      </span>
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-400">
                      <CalendarClock size={12} /> آخرین تغییر:{' '}
                      {new Date(template.updatedAt).toLocaleDateString('fa-IR')}
                    </p>
                    <div className="mt-3 flex items-center justify-end gap-1 border-t border-slate-100 pt-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingId(template.id);
                          setEditingName(template.name);
                        }}
                      >
                        <Pencil size={13} /> تغییر نام
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-rose-600 hover:bg-rose-50"
                        onClick={() => setDeleteId(template.id)}
                      >
                        <Trash2 size={13} /> حذف
                      </Button>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 px-5 py-12 text-center">
            <p className="text-sm font-bold text-slate-700">هنوز الگویی ذخیره نشده است</p>
            <p className="mt-2 text-xs leading-6 text-slate-400">
              به صفحه صدور برو، اطلاعات و اقلام را آماده کن و گزینه «ذخیره به‌عنوان الگو» را بزن.
            </p>
            <Link
              href="/pre-invoices"
              className="mt-4 inline-flex text-xs font-bold text-sky-700 hover:text-sky-900"
            >
              رفتن به صدور پیش‌فاکتور
            </Link>
          </div>
        )}
      </section>
      <DeleteConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => {
          if (!deletePending) setDeleteId(null);
        }}
        onConfirm={() => {
          if (deleteId) void remove(deleteId);
        }}
        title="حذف الگوی پیش‌فاکتور"
        description={`الگوی «${templates.find((template) => template.id === deleteId)?.name ?? ''}» حذف شود؟ پیش‌فاکتورهای قبلی تغییر نمی‌کنند.`}
        isPending={deletePending}
      />
    </main>
  );
}
