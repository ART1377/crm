'use client';

import { useMemo, useState } from 'react';

import toast from 'react-hot-toast';

import { DeleteConfirmDialog } from '@/components/shared/delete-dialog';
import {
  useInvoiceTemplates,
  useSaveInvoiceTemplates,
} from '@/features/preinvoice/hooks/use-invoice-templates';
import { useUrlSyncedFilters } from '@/features/preinvoice/hooks/use-url-synced-filters';
import {
  findDuplicateTemplate,
  normalizeTemplateName,
} from '@/features/preinvoice/repositories/template-registry';
import type { SavedInvoiceTemplate } from '@/features/preinvoice/types/preinvoice';

import { EmptyState } from './empty-state';
import { ListToolbar } from './list-toolbar';
import { PageHeaderBlock } from './page-header';
import { TemplateCard } from './template-card';

const DEFAULT_FILTERS = { q: '' };

export function InvoiceTemplatesPage() {
  const { data: templates = [], isLoading } = useInvoiceTemplates();
  const saveTemplates = useSaveInvoiceTemplates();
  const { filters, setFilter } = useUrlSyncedFilters(DEFAULT_FILTERS, 'templates_');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = normalizeTemplateName(filters.q);
    return templates
      .filter((t) => !q || normalizeTemplateName(t.name).includes(q))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [filters.q, templates]);

  const rename = (template: SavedInvoiceTemplate) => {
    const clean = editingName.trim().replace(/\s+/g, ' ');
    if (!clean) return toast.error('نام الگو را وارد کن.');
    const duplicate = findDuplicateTemplate(templates, clean, template.id);
    if (duplicate) return toast.error('الگویی با این نام از قبل وجود دارد.');
    const next = templates.map((t) =>
      t.id === template.id ? { ...t, name: clean, updatedAt: new Date().toISOString() } : t
    );
    saveTemplates.mutate(next, {
      onSuccess: () => {
        setEditingId(null);
        setEditingName('');
        toast.success('نام الگو تغییر کرد.');
      },
    });
  };

  const remove = (id: string) => {
    saveTemplates.mutate(
      templates.filter((t) => t.id !== id),
      {
        onSuccess: () => {
          setDeleteId(null);
          toast.success('الگو حذف شد.');
        },
      }
    );
  };

  return (
    <main className="mx-auto min-h-full w-full max-w-[1400px] px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
      <PageHeaderBlock />

      <section className="app-panel p-4 sm:p-6">
        <ListToolbar
          count={filtered.length}
          search={filters.q}
          onSearchChange={(v) => setFilter('q', v)}
        />

        {isLoading ? (
          <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
        ) : filtered.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((t) => (
              <TemplateCard
                key={t.id}
                template={t}
                isEditing={editingId === t.id}
                editingName={editingName}
                isPending={saveTemplates.isPending}
                onEditingNameChange={setEditingName}
                onStartEdit={() => {
                  setEditingId(t.id);
                  setEditingName(t.name);
                }}
                onCancelEdit={() => setEditingId(null)}
                onSaveRename={() => rename(t)}
                onDelete={() => setDeleteId(t.id)}
              />
            ))}
          </div>
        ) : (
          <EmptyState />
        )}
      </section>

      <DeleteConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => {
          if (!saveTemplates.isPending) setDeleteId(null);
        }}
        onConfirm={() => {
          if (deleteId) remove(deleteId);
        }}
        title="حذف الگوی پیش‌فاکتور"
        description={`الگوی «${templates.find((t) => t.id === deleteId)?.name ?? ''}» حذف شود؟ پیش‌فاکتورهای قبلی تغییر نمی‌کنند.`}
        isPending={saveTemplates.isPending}
      />
    </main>
  );
}
