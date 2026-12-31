'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calculator, FilePlus2, ReceiptText } from 'lucide-react';
import toast from 'react-hot-toast';

import { DeleteConfirmDialog } from '@/components/shared/delete-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { commissionInvoicesService } from '@/features/leads/api/commission-invoices.api';
import type {
  CommissionInvoiceInput,
  CommissionInvoiceRecord,
} from '@/features/leads/schemas/commission-invoices-schemas';
import { formatCommissionAmount } from '@/features/leads/utils/commission-invoice-utils';
import { sortByJalaliIssueDate } from '@/features/leads/utils/issue-date-sorting';
import { preInvoiceDataClient } from '@/features/preinvoice/api/collections-client';
import {
  findDuplicateCompany,
  loadSavedCompanies,
  saveCompanies,
} from '@/features/preinvoice/repositories/company-registry';
import type {
  CompanyRole,
  PartyDetails,
  SavedCompany,
  SavedInvoice,
} from '@/features/preinvoice/types/preinvoice';
import { calculateInvoiceTotals } from '@/features/preinvoice/utils/calculations';
import { PREINVOICE_QUERY_KEY } from '@/lib/query-keys';

import { NO_PREINVOICE } from './commission/constants';
import { CommissionFormDialog } from './commission/form-dialog';
import { MonthGroup } from './commission/month-group';
import { groupInvoicesByMonth } from './commission/month-utils';
import { SummaryHero } from './commission/summary-hero';
import { useCommissionForm } from './commission/use-commission-form';

const COMPANIES_KEY = [PREINVOICE_QUERY_KEY, 'companies'] as const;

interface CommissionInvoicesCardProps {
  leadId: string;
  leadName: string;
  pendingPreInvoice?: SavedInvoice | null;
  onPrefillHandled?: () => void;
}

export function CommissionInvoicesCard({
  leadId,
  leadName,
  pendingPreInvoice = null,
  onPrefillHandled,
}: CommissionInvoicesCardProps) {
  const queryClient = useQueryClient();
  const queryKey = ['commission-invoices', leadId];
  const formApi = useCommissionForm();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CommissionInvoiceRecord | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedPreInvoiceId, setSelectedPreInvoiceId] = useState('');

  const { data: invoices = [], isLoading } = useQuery({
    queryKey,
    queryFn: () => commissionInvoicesService.getByLead(leadId),
  });
  const { data: savedCompanies = [] } = useQuery({
    queryKey: COMPANIES_KEY,
    queryFn: loadSavedCompanies,
  });
  const { data: preInvoices = [], isLoading: preInvoicesLoading } = useQuery({
    queryKey: ['lead-pre-invoices', leadId],
    queryFn: () => preInvoiceDataClient.invoices.byLead(leadId),
    enabled: dialogOpen,
  });

  const monthGroups = useMemo(() => groupInvoicesByMonth(invoices), [invoices]);

  const preInvoiceOptions = useMemo(
    () => [
      { value: NO_PREINVOICE, label: 'بدون انتخاب پیش‌فاکتور' },
      ...sortByJalaliIssueDate(
        preInvoices,
        (i) => i.draft.issueDate,
        (i) => i.createdAt
      ).map((inv) => {
        const totals = calculateInvoiceTotals(inv.draft);
        const num = inv.draft.invoiceNumber.trim();
        return {
          value: inv.id,
          label: num ? `پیش‌فاکتور ${num}` : inv.customerName,
          description: `${inv.draft.issueDate || 'بدون تاریخ'} · ${formatCommissionAmount(totals.total, 'RIAL')}`,
        };
      }),
    ],
    [preInvoices]
  );

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey }),
    [queryClient, queryKey]
  );

  const saveMutation = useMutation({
    mutationFn: (payload: CommissionInvoiceInput) =>
      editing
        ? commissionInvoicesService.update(editing.id, payload)
        : commissionInvoicesService.create(leadId, payload),
    onSuccess: () => {
      refresh();
      setDialogOpen(false);
      setEditing(null);
      toast.success(editing ? 'فاکتور ویرایش شد.' : 'فاکتور ثبت شد.');
    },
    onError: (error: Error) => toast.error(error.message || 'ذخیره انجام نشد.'),
  });

  const deleteMutation = useMutation({
    mutationFn: commissionInvoicesService.delete,
    onSuccess: () => {
      refresh();
      setDeleteId(null);
      toast.success('فاکتور حذف شد.');
    },
    onError: (error: Error) => toast.error(error.message || 'حذف انجام نشد.'),
  });

  const openNew = useCallback(() => {
    setEditing(null);
    formApi.reset();
    setSelectedPreInvoiceId(NO_PREINVOICE);
    formApi.updateForm('clientCompany', leadName);
    setDialogOpen(true);
  }, [formApi, leadName]);

  useEffect(() => {
    if (!pendingPreInvoice) return;
    setEditing(null);
    formApi.reset();
    formApi.updateForm('clientCompany', leadName);
    formApi.loadFromPreInvoice(pendingPreInvoice, leadName);
    setSelectedPreInvoiceId(pendingPreInvoice.id);
    setDialogOpen(true);
    onPrefillHandled?.();
  }, [pendingPreInvoice, onPrefillHandled, formApi, leadName]);

  const openEdit = (record: CommissionInvoiceRecord) => {
    setEditing(record);
    formApi.loadFromRecord(record);
    setSelectedPreInvoiceId(NO_PREINVOICE);
    setDialogOpen(true);
  };

  const handleSelectPreInvoice = (value: string) => {
    setSelectedPreInvoiceId(value);
    if (value === NO_PREINVOICE) return;
    const selected = preInvoices.find((inv) => inv.id === value);
    if (selected) formApi.loadFromPreInvoice(selected, leadName);
  };

  const createCompany = useCallback(
    async (details: PartyDetails, role: CompanyRole): Promise<SavedCompany | null> => {
      const current =
        queryClient.getQueryData<SavedCompany[]>(COMPANIES_KEY) ??
        (await queryClient.fetchQuery({ queryKey: COMPANIES_KEY, queryFn: loadSavedCompanies })) ??
        [];
      const dup = findDuplicateCompany(current, details);
      if (!dup && current.length >= 500)
        throw new Error('حداکثر ۵۰۰ شرکت در دفترچه قابل نگهداری است.');
      let company: SavedCompany;
      let next: SavedCompany[];
      if (dup) {
        const merged = { ...dup.details };
        (Object.keys(details) as (keyof PartyDetails)[]).forEach((k) => {
          if (!merged[k].trim() && details[k].trim()) merged[k] = details[k].trim();
        });
        company = {
          ...dup,
          role: dup.role === role || dup.role === 'both' ? dup.role : 'both',
          details: merged,
        };
        next = current.map((item) => (item.id === dup.id ? company : item));
      } else {
        company = { id: crypto.randomUUID(), role, details };
        next = [...current, company];
      }
      await saveCompanies(next);
      queryClient.setQueryData(COMPANIES_KEY, next);
      toast.success(dup ? 'اطلاعات شرکت به‌روزرسانی شد.' : 'شرکت جدید اضافه شد.');
      return company;
    },
    [queryClient]
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { form, preview } = formApi;
    if (!form.performingCompany.trim() || !form.clientCompany.trim())
      return toast.error('نام هر دو شرکت را وارد کن.');
    if (!form.amountBeforeVat || !form.amountAfterVat)
      return toast.error('مبالغ باید بیشتر از صفر باشند.');
    if (preview.totalAmount <= 0) return toast.error('کمیسیون باید بیشتر از صفر باشد.');
    if (!preview.isSplitValid) return toast.error('مجموع کمیسیون با مجموع سهم‌ها برابر نیست.');
    if (!preview.isWithinBase) return toast.error('کمیسیون از مبلغ پایه بیشتر است.');
    saveMutation.mutate({
      ...form,
      totalCommissionPercent: preview.totalPercent,
      companyCommissionPercent: preview.companyPercent,
      totalCommissionAmount: preview.totalAmount,
      companyCommissionAmount: preview.companyAmount,
      ourCommissionAmount: preview.ourAmount,
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
            <ReceiptText className="size-4" />
          </span>
          <div>
            <CardTitle>فاکتورها و کمیسیون‌ها</CardTitle>
            <p className="text-muted-foreground mt-1 text-xs">
              ثبت فاکتورهای صادرشده و محاسبه سهم شرکت و سهم شما
            </p>
          </div>
        </div>
        <Button size="sm" onClick={openNew}>
          <FilePlus2 className="size-4" /> ثبت فاکتور
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2].map((i) => (
              <div key={i} className="bg-muted/50 h-24 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : invoices.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <Calculator className="text-muted-foreground/60 mx-auto size-7" />
            <p className="mt-3 text-sm font-semibold">هنوز فاکتور کمیسیونی ثبت نشده است</p>
            <p className="text-muted-foreground mt-1 text-xs">
              فاکتورهای مرتبط با {leadName} را ثبت کن تا سهم شرکت و سهم شما محاسبه شود.
            </p>
            <Button className="mt-4" variant="outline" size="sm" onClick={openNew}>
              <FilePlus2 className="size-4" /> ثبت اولین فاکتور
            </Button>
          </div>
        ) : (
          <>
            <SummaryHero invoices={invoices} />
            <div className="space-y-4">
              {monthGroups.map((group) => (
                <MonthGroup
                  key={group.month || '__no_date__'}
                  group={group}
                  onEdit={openEdit}
                  onDelete={setDeleteId}
                />
              ))}
            </div>
          </>
        )}
      </CardContent>

      <CommissionFormDialog
        open={dialogOpen}
        editing={Boolean(editing)}
        isSaving={saveMutation.isPending}
        formApi={formApi}
        companies={savedCompanies}
        onCreateCompany={createCompany}
        preInvoiceOptions={preInvoiceOptions}
        preInvoicesLoading={preInvoicesLoading}
        selectedPreInvoiceId={selectedPreInvoiceId}
        onPreInvoiceSelect={handleSelectPreInvoice}
        onSubmit={handleSubmit}
        onClose={() => setDialogOpen(false)}
      />

      <DeleteConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => {
          if (!deleteMutation.isPending) setDeleteId(null);
        }}
        onConfirm={() => {
          if (deleteId) deleteMutation.mutate(deleteId);
        }}
        title="حذف فاکتور مشتری"
        description={`فاکتور «${invoices.find((i) => i.id === deleteId)?.performingCompany ?? ''} برای ${invoices.find((i) => i.id === deleteId)?.clientCompany ?? ''}» حذف شود؟`}
        isPending={deleteMutation.isPending}
      />
    </Card>
  );
}
