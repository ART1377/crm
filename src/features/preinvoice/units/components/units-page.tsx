'use client';

import { DeleteConfirmDialog } from '@/components/shared/delete-dialog';
import { AppNavigation } from '@/features/preinvoice/components/app-navigation';
import { Button } from '@/features/preinvoice/components/ui/button';
import { Input } from '@/features/preinvoice/components/ui/input';
import { useSaveUnits, useUnits } from '@/features/preinvoice/hooks/use-units';
import { useUrlSyncedFilters } from '@/features/preinvoice/hooks/use-url-synced-filters';
import { findDuplicateUnit, normalizeUnit } from '@/features/preinvoice/repositories/unit-registry';
import type { SavedUnit } from '@/features/preinvoice/types/preinvoice';
import { Check, CirclePlus, Pencil, Ruler, Search, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

const DEFAULT_FILTERS = { q: '' };

export function UnitsPage({ embedded = false }: { embedded?: boolean }) {
  // Data layer (React Query): cache + dedup + localStorage backup handled by repository.
  const { data: units = [], isLoading } = useUnits();
  const saveUnits = useSaveUnits();

  // UI state
  const { filters, setFilter } = useUrlSyncedFilters(DEFAULT_FILTERS, 'units_');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [value, setValue] = useState('');

  const filteredUnits = useMemo(() => {
    const query = normalizeUnit(filters.q);
    return units
      .filter((unit) => !query || normalizeUnit(unit.value).includes(query))
      .sort((a, b) => a.value.localeCompare(b.value, 'fa'));
  }, [filters.q, units]);

  const reset = () => {
    setEditingId(null);
    setValue('');
  };

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = value.trim().replace(/\s+/g, ' ');
    if (!clean) {
      toast.error('نام واحد را وارد کن.');
      return;
    }

    const duplicate = findDuplicateUnit(units, clean, editingId);
    if (duplicate) {
      toast.error(`واحد «${duplicate.value}» از قبل وجود دارد؛ نسخه‌ی تکراری ثبت نمی‌شود.`);
      return;
    }

    if (editingId) {
      const next = units.map((unit) => (unit.id === editingId ? { ...unit, value: clean } : unit));
      saveUnits.mutate(next, {
        onSuccess: () => {
          toast.success('واحد با موفقیت ویرایش شد.');
          reset();
        },
      });
      return;
    }

    if (units.length >= 500) {
      toast.error('حداکثر ۵۰۰ واحد قابل ذخیره است.');
      return;
    }

    const next: SavedUnit[] = [...units, { id: crypto.randomUUID(), value: clean }];
    saveUnits.mutate(next, {
      onSuccess: () => {
        toast.success('واحد جدید به فهرست اضافه شد.');
        reset();
      },
    });
  };

  const remove = (id: string) => {
    const next = units.filter((unit) => unit.id !== id);
    saveUnits.mutate(next, {
      onSuccess: () => {
        setDeleteId(null);
        if (editingId === id) reset();
        toast.success('واحد از فهرست حذف شد.');
      },
    });
  };

  return (
    <>
      {!embedded ? <AppNavigation active="master-data" /> : null}
      <main className="mx-auto min-h-full w-full max-w-[1400px] px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
        <div className="page-header mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="page-eyebrow mb-2 flex items-center gap-2">
              <Ruler size={14} /> تنظیمات اقلام پیش‌فاکتور
            </p>
            <h1 className="page-title">مدیریت واحدهای کالا</h1>
            <p className="page-description mt-2 max-w-2xl">
              واحدهای پرکاربرد را ذخیره کن تا هنگام صدور پیش‌فاکتور سریع انتخاب شوند. امکان ورود
              واحد دلخواه در خود فرم هم همیشه وجود دارد.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/pre-invoices">
              <CirclePlus size={16} /> صدور پیش‌فاکتور جدید
            </Link>
          </Button>
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(330px,0.7fr)]">
          <section className="app-panel min-w-0 p-4 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">فهرست واحدها</h2>
                <p className="mt-1 text-xs text-slate-400">
                  واحدهای تکراری بر اساس شکل نوشتاری یکسان شناسایی می‌شوند.
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600 tabular-nums">
                {filteredUnits.length.toLocaleString('fa-IR')} مورد
              </span>
            </div>

            <div className="relative mb-4">
              <Search
                size={16}
                className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-slate-400"
              />
              <Input
                value={filters.q}
                onChange={(event) => setFilter('q', event.target.value)}
                placeholder="جست‌وجوی واحد..."
                className="pr-10"
              />
            </div>

            {isLoading ? (
              <div className="grid gap-2 sm:grid-cols-2" aria-label="در حال بارگذاری واحدها">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div key={index} className="h-14 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : filteredUnits.length ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {filteredUnits.map((unit) => (
                  <article
                    key={unit.id}
                    className="catalog-row flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 transition hover:border-slate-300 hover:bg-slate-50/60"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                        <Ruler size={15} />
                      </span>
                      <span className="truncate text-sm font-bold text-slate-800">
                        {unit.value}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingId(unit.id);
                          setValue(unit.value);
                        }}
                        aria-label={`ویرایش ${unit.value}`}
                        title="ویرایش"
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        onClick={() => setDeleteId(unit.id)}
                        aria-label={`حذف ${unit.value}`}
                        title="حذف"
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 px-5 py-12 text-center text-xs text-slate-400">
                واحدی با این عبارت پیدا نشد.
              </div>
            )}
          </section>

          <section className="app-panel p-4 sm:p-6">
            <div className="mb-5">
              <h2 className="text-base font-extrabold text-slate-900">
                {editingId ? 'ویرایش واحد' : 'افزودن واحد جدید'}
              </h2>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                نام واحد را وارد کن. شکل‌های نوشتاری تکراری پذیرفته نمی‌شوند.
              </p>
            </div>

            <form onSubmit={save} className="space-y-4" aria-busy={isLoading}>
              <fieldset disabled={isLoading} className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                    نام واحد <span className="text-rose-500">*</span>
                  </span>
                  <Input
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    placeholder="مثلاً عدد یا کیلوگرم"
                    maxLength={20}
                    autoFocus
                    dir="rtl"
                  />
                </label>

                <div className="flex gap-2">
                  <Button type="submit" className="flex-1" disabled={saveUnits.isPending}>
                    {editingId ? <Check size={15} /> : <CirclePlus size={15} />}
                    {editingId ? 'ذخیره تغییرات' : 'افزودن به فهرست'}
                  </Button>
                  {editingId ? (
                    <Button type="button" variant="secondary" onClick={reset}>
                      <X size={14} /> انصراف
                    </Button>
                  ) : null}
                </div>
              </fieldset>
            </form>

            <div className="mt-5 rounded-xl bg-slate-50 px-3.5 py-3 text-[11px] leading-6 text-slate-500">
              حذف یا ویرایش یک واحد، اطلاعات پیش‌فاکتورهای ذخیره‌شده‌ی قبلی را تغییر نمی‌دهد. مقدار
              هر قلم در زمان صدور داخل همان پیش‌فاکتور ذخیره می‌شود.
            </div>
          </section>
        </div>
      </main>

      <DeleteConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => {
          if (!saveUnits.isPending) setDeleteId(null);
        }}
        onConfirm={() => {
          if (deleteId) remove(deleteId);
        }}
        title="حذف واحد کالا"
        description={`واحد «${units.find((unit) => unit.id === deleteId)?.value ?? ''}» از فهرست واحدها حذف شود؟`}
        isPending={saveUnits.isPending}
      />
    </>
  );
}
