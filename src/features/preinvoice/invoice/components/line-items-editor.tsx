'use client';

import { Button } from '@/features/preinvoice/components/ui/button';
import { Input } from '@/features/preinvoice/components/ui/input';
import { BookmarkPlus, Plus, Search, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { MAX_VISIBLE_ITEMS } from '../../constants/defaults';
import type { InvoiceItem, SavedProduct, SavedUnit } from '../../types/preinvoice';
import type { StuffIdSearchResult } from '../../types/stuff-id';
import { calculateItemTotals, formatRial } from '../../utils/calculations';
import { Field } from './field';
import { GroupedNumberInput } from './grouped-number-input';
import { ProductAutocomplete } from './product-autocomplete';
import { SectionCard } from './section-card';
import { StuffIdLookupDialog } from './stuff-id-lookup-dialog';
import { UnitCombobox } from './unit-combobox';

interface LineItemsEditorProps {
  items: InvoiceItem[];
  units: SavedUnit[];
  products: SavedProduct[];
  onChange: (items: InvoiceItem[]) => void;
  onSaveProduct: (product: Pick<SavedProduct, 'title' | 'code' | 'unit' | 'kind'>) => void;
}

export function LineItemsEditor({
  items,
  units,
  products,
  onChange,
  onSaveProduct,
}: LineItemsEditorProps) {
  const [lookupTarget, setLookupTarget] = useState<{ itemId: string; initialQuery: string } | null>(
    null
  );

  const updateItem = <K extends keyof InvoiceItem>(id: string, field: K, value: InvoiceItem[K]) => {
    onChange(items.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const addItem = () => {
    if (items.length >= MAX_VISIBLE_ITEMS) return;
    onChange([
      ...items,
      {
        id: crypto.randomUUID(),
        code: '',
        description: '',
        quantity: 0,
        unit: '',
        unitPrice: 0,
        discount: 0,
      },
    ]);
  };

  const removeItem = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
    if (lookupTarget?.itemId === id) setLookupTarget(null);
  };

  const selectProduct = (itemId: string, product: SavedProduct) => {
    onChange(
      items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              code: product.code || item.code,
              description: product.title,
              unit: product.unit || item.unit,
            }
          : item
      )
    );
    toast.success(`«${product.title}» از کاتالوگ انتخاب شد.`);
  };

  const saveProduct = (item: InvoiceItem) => {
    if (!item.description.trim()) {
      toast.error('برای ذخیره در کاتالوگ، ابتدا شرح کالا یا خدمت را وارد کن.');
      return;
    }
    onSaveProduct({ title: item.description, code: item.code, unit: item.unit, kind: 'goods' });
  };

  const selectStuffId = (result: StuffIdSearchResult) => {
    if (!lookupTarget) return;
    const target = items.find((item) => item.id === lookupTarget.itemId);
    if (!target) {
      setLookupTarget(null);
      return;
    }

    // The invoice template allows 40 characters in the description. Always
    // populate it from the selected catalogue result, then leave it editable.
    const nextDescription = result.title.trim().slice(0, 40);
    onChange(
      items.map((item) =>
        item.id === target.id ? { ...item, code: result.code, description: nextDescription } : item
      )
    );
    setLookupTarget(null);
    if (result.hasVatConflict) {
      toast('شناسه ثبت شد؛ نرخ ارزش افزوده در منابع اختلاف دارد و خودکار تغییر نکرد.', {
        icon: '⚠️',
        duration: 5200,
      });
    } else if (result.title.trim().length > 40) {
      toast.success(
        'شناسه و ابتدای شرح کالا ثبت شد؛ شرح به محدودیت ۴۰ نویسه قالب کوتاه شده و قابل ویرایش است.'
      );
    } else {
      toast.success(
        'شناسه و شرح کالا در ردیف فاکتور ثبت شد. برای استفاده مجدد، آن را در کاتالوگ ذخیره کن.'
      );
    }
  };

  return (
    <SectionCard
      title="کالاها و خدمات"
      step="۰۴"
      overflowVisible
      description={`حداکثر ${MAX_VISIBLE_ITEMS} ردیف قابل‌چاپ در قالب اصلی وجود دارد. کالاهای ذخیره‌شده از کاتالوگ داخلی پیشنهاد می‌شوند.`}
      icon={<span className="text-sm font-extrabold">۱۰</span>}
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={addItem}
          disabled={items.length >= MAX_VISIBLE_ITEMS}
        >
          <Plus size={15} /> افزودن قلم
        </Button>
      }
      contentClassName="space-y-4"
    >
      <div className="items-progress">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[10px] font-bold text-slate-600">پیشرفت تکمیل اقلام</span>
          <span className="text-[10px] font-extrabold text-slate-700 tabular-nums">
            {items.length.toLocaleString('fa-IR')} از {MAX_VISIBLE_ITEMS.toLocaleString('fa-IR')}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-l from-sky-700 to-cyan-500 transition-all duration-300"
            style={{ width: `${(items.length / MAX_VISIBLE_ITEMS) * 100}%` }}
          />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="empty-items-state rounded-2xl border border-dashed border-slate-300 px-5 py-10 text-center">
          <button
            type="button"
            onClick={addItem}
            disabled={items.length >= MAX_VISIBLE_ITEMS}
            aria-label="افزودن اولین قلم کالا یا خدمت"
            className="mx-auto flex size-11 cursor-pointer items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm transition hover:bg-slate-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={19} />
          </button>
          <p className="mt-3 text-sm font-bold text-slate-700">هنوز قلمی اضافه نشده است</p>
          <p className="mt-1 text-xs leading-6 text-slate-400">
            برای شروع، کالا یا خدمت موردنظر را به پیش‌فاکتور اضافه کن.
          </p>
        </div>
      ) : null}

      {items.map((item, index) => {
        const totals = calculateItemTotals(item.quantity, item.unitPrice, item.discount);
        const discountExceedsTotal = item.discount > totals.gross;

        return (
          <article
            key={item.id}
            className="line-item-card rounded-2xl border border-slate-200 bg-[#fbfcfe] p-3.5 transition-colors sm:p-4"
          >
            <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-950 text-xs font-extrabold text-white shadow-sm">
                  {(index + 1).toLocaleString('fa-IR')}
                </span>
                <span className="text-sm font-bold text-slate-800">قلم {index + 1}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-semibold text-slate-500">
                  مبالغ به ریال
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                onClick={() => removeItem(item.id)}
                aria-label={`حذف قلم ${index + 1}`}
                title="حذف این قلم"
              >
                <Trash2 size={16} />
              </Button>
            </div>

            <div className="grid grid-cols-2 items-start gap-x-3 gap-y-3.5 lg:grid-cols-12 lg:items-start lg:gap-x-4">
              <div className="col-span-2 min-w-0 lg:col-span-3">
                <div className="mb-1.5 flex min-h-5 items-center justify-between gap-2">
                  <label
                    htmlFor={`item-code-${item.id}`}
                    className="text-xs leading-5 font-semibold text-slate-600"
                  >
                    کد کالا
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setLookupTarget({
                        itemId: item.id,
                        initialQuery: item.description.trim() || item.code.trim(),
                      })
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-sky-700 transition hover:bg-sky-50 hover:text-sky-900"
                    title="جست‌وجوی شناسه در سه منبع"
                  >
                    <Search size={12} /> یافتن شناسه
                  </button>
                </div>
                <Input
                  id={`item-code-${item.id}`}
                  value={item.code}
                  onChange={(event) => updateItem(item.id, 'code', event.target.value)}
                  placeholder="کد / شناسه کالا"
                  maxLength={16}
                  dir="ltr"
                />
              </div>

              <div className="col-span-2 min-w-0 lg:col-span-9">
                <div className="mb-1.5 flex min-h-5 items-center justify-between gap-2">
                  <label
                    htmlFor={`item-description-${item.id}`}
                    className="text-xs leading-5 font-semibold text-slate-600"
                  >
                    شرح کالا یا خدمات <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => saveProduct(item)}
                    disabled={!item.description.trim()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 transition hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-40"
                    title="ذخیره این قلم در کاتالوگ داخلی"
                  >
                    <BookmarkPlus size={12} /> ذخیره در کاتالوگ
                  </button>
                </div>
                <ProductAutocomplete
                  inputId={`item-description-${item.id}`}
                  value={item.description}
                  products={products}
                  onChange={(value) => updateItem(item.id, 'description', value)}
                  onSelect={(product) => selectProduct(item.id, product)}
                />
              </div>

              <Field label="تعداد" className="col-span-1 min-w-0 lg:col-span-2">
                <GroupedNumberInput
                  value={item.quantity}
                  onChange={(value) => updateItem(item.id, 'quantity', value)}
                  label={`تعداد قلم ${index + 1}`}
                />
              </Field>
              <div className="col-span-1 min-w-0 lg:col-span-2">
                <div className="mb-1.5 flex min-h-5 items-center justify-between gap-2">
                  <label
                    htmlFor={`unit-${item.id}`}
                    className="text-xs leading-5 font-semibold text-slate-600"
                  >
                    واحد کالا
                  </label>
                  <Link
                    href="/pre-invoices/master-data?tab=products"
                    className="shrink-0 text-[10px] font-bold text-sky-700 hover:text-sky-800"
                  >
                    کاتالوگ
                  </Link>
                </div>
                <UnitCombobox
                  value={item.unit}
                  units={units}
                  onChange={(value) => updateItem(item.id, 'unit', value)}
                  label={`واحد قلم ${index + 1}`}
                  id={`unit-${item.id}`}
                />
              </div>
              <Field label="مبلغ واحد (ریال)" className="col-span-2 min-w-0 lg:col-span-4">
                <GroupedNumberInput
                  value={item.unitPrice}
                  onChange={(value) => updateItem(item.id, 'unitPrice', value)}
                  label={`مبلغ واحد قلم ${index + 1}`}
                  amountCurrency="ریال"
                  amountInWordsCurrency="تومان"
                />
              </Field>
              <Field label="تخفیف (ریال)" className="col-span-2 min-w-0 lg:col-span-4">
                <GroupedNumberInput
                  value={item.discount}
                  onChange={(value) => updateItem(item.id, 'discount', value)}
                  label={`تخفیف قلم ${index + 1}`}
                  amountCurrency="ریال"
                  amountInWordsCurrency="تومان"
                />
              </Field>
            </div>

            <div className="line-item-total mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 px-3.5 py-3 text-xs">
              <span className="text-slate-500">مبلغ پس از تخفیف و مالیات ۱۰٪</span>
              <div className="text-left">
                <span className="font-extrabold text-slate-900 tabular-nums">
                  {formatRial(totals.total)}
                </span>
                <span className="mr-1 text-slate-500">ریال</span>
              </div>
            </div>
            {discountExceedsTotal ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                تخفیف این قلم از مبلغ کل آن بیشتر است.
              </p>
            ) : null}
          </article>
        );
      })}

      <div className="flex items-center justify-between rounded-xl bg-slate-100 px-4 py-3 text-xs text-slate-500">
        <span>تعداد اقلام واردشده</span>
        <span className="font-bold text-slate-800 tabular-nums">
          {items.length} از {MAX_VISIBLE_ITEMS}
        </span>
      </div>
      {lookupTarget ? (
        <StuffIdLookupDialog
          key={lookupTarget.itemId}
          initialQuery={lookupTarget.initialQuery}
          onClose={() => setLookupTarget(null)}
          onSelect={selectStuffId}
        />
      ) : null}
    </SectionCard>
  );
}
