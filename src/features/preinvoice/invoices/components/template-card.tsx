'use client';

import { Bookmark, CalendarClock, Check, Pencil, Trash2, X } from 'lucide-react';

import { Button } from '@/features/preinvoice/components/ui/button';
import { Input } from '@/features/preinvoice/components/ui/input';
import { Field } from '@/features/preinvoice/invoice/components/field';

import type { SavedInvoiceTemplate } from '../../types/preinvoice';

function paymentLabel(value: string): string {
  if (value === 'cash') return 'نقدی';
  if (value === 'non-cash') return 'غیرنقدی';
  return 'شرایط پرداخت نامشخص';
}

interface TemplateCardProps {
  template: SavedInvoiceTemplate;
  isEditing: boolean;
  editingName: string;
  isPending: boolean;
  onEditingNameChange: (value: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveRename: () => void;
  onDelete: () => void;
}

export function TemplateCard(props: TemplateCardProps) {
  const { template, isEditing, editingName, isPending, ...handlers } = props;

  return (
    <article className="template-row min-w-0 rounded-xl border border-slate-200 p-4 transition hover:border-slate-300 hover:bg-slate-50/50">
      {isEditing ? (
        <div className="space-y-3">
          <Field label="نام جدید الگو">
            <Input
              value={editingName}
              onChange={(e) => handlers.onEditingNameChange(e.target.value)}
              maxLength={60}
              autoFocus
            />
          </Field>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              className="flex-1"
              onClick={handlers.onSaveRename}
              disabled={isPending}
            >
              <Check size={14} /> ذخیره
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handlers.onCancelEdit}
              disabled={isPending}
            >
              <X size={14} /> انصراف
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-extrabold text-slate-900">{template.name}</h3>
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
              {paymentLabel(template.draft.paymentCondition)}
            </span>
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-400">
            <CalendarClock size={12} /> آخرین تغییر:{' '}
            {new Date(template.updatedAt).toLocaleDateString('fa-IR')}
          </p>

          <div className="mt-3 flex items-center justify-end gap-1 border-t border-slate-100 pt-3">
            <Button type="button" size="sm" variant="ghost" onClick={handlers.onStartEdit}>
              <Pencil size={13} /> تغییر نام
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-rose-600 hover:bg-rose-50"
              onClick={handlers.onDelete}
            >
              <Trash2 size={13} /> حذف
            </Button>
          </div>
        </>
      )}
    </article>
  );
}
