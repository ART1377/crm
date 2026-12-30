'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, type SelectOption } from '@/features/preinvoice/components/ui/select';
import type {
  CompanyRole,
  PartyDetails,
  SavedCompany,
} from '@/features/preinvoice/types/preinvoice';

import { AmountsSection } from './amounts-section';
import { Field } from './field';
import { PartySection } from './party-section';
import { SplitSection } from './split-section';
import type { useCommissionForm } from './use-commission-form';

type FormApi = ReturnType<typeof useCommissionForm>;

interface FormDialogProps {
  open: boolean;
  editing: boolean;
  isSaving: boolean;
  formApi: FormApi;
  companies: SavedCompany[];
  onCreateCompany: (details: PartyDetails, role: CompanyRole) => Promise<SavedCompany | null>;
  preInvoiceOptions: SelectOption[];
  preInvoicesLoading: boolean;
  selectedPreInvoiceId: string;
  onPreInvoiceSelect: (value: string) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

export function CommissionFormDialog(props: FormDialogProps) {
  const {
    open,
    editing,
    isSaving,
    formApi,
    companies,
    onCreateCompany,
    preInvoiceOptions,
    preInvoicesLoading,
    selectedPreInvoiceId,
    onPreInvoiceSelect,
    onSubmit,
    onClose,
  } = props;
  const a = formApi;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl! md:max-w-4xl!">
        <DialogHeader className="bg-muted/20 shrink-0 border-b px-5 py-4 sm:px-6">
          <DialogTitle>{editing ? 'ویرایش فاکتور کمیسیونی' : 'ثبت فاکتور کمیسیونی'}</DialogTitle>
          <DialogDescription className="max-w-3xl text-xs leading-6">
            اطلاعات را از پیش‌فاکتور مشتری وارد کن یا دستی تکمیل کن. محاسبه کمیسیون بر مبلغ قبل از
            ارزش افزوده انجام می‌شود.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {!editing ? (
              <div className="border-primary/15 bg-primary/[0.03] rounded-xl border p-3 sm:p-4">
                <Field label="تکمیل سریع از پیش‌فاکتور" hint="اطلاعات واردشده قابل ویرایش هستند.">
                  <Select
                    value={selectedPreInvoiceId}
                    options={preInvoiceOptions}
                    onChange={onPreInvoiceSelect}
                    disabled={preInvoicesLoading}
                    placeholder={
                      preInvoicesLoading ? 'در حال دریافت پیش‌فاکتورها...' : 'انتخاب پیش‌فاکتور'
                    }
                    ariaLabel="انتخاب پیش‌فاکتور برای تکمیل فرم فاکتور"
                  />
                </Field>
              </div>
            ) : null}

            <PartySection
              form={a.form}
              companies={companies}
              onChange={a.updateForm}
              onCreateCompany={onCreateCompany}
            />

            <AmountsSection
              currency={a.form.currency}
              beforeText={a.beforeText}
              afterText={a.afterText}
              vatRateText={a.vatRateText}
              vatRate={a.vatRate}
              amountBeforeVat={a.form.amountBeforeVat}
              amountAfterVat={a.form.amountAfterVat}
              onBeforeChange={a.updateBefore}
              onAfterChange={a.updateAfter}
              onVatChange={a.updateVat}
              onVatBlur={() => {}}
            />

            <SplitSection
              currency={a.form.currency}
              amountBeforeVat={a.form.amountBeforeVat}
              calculatedField={a.calculatedField}
              onCalculatedFieldChange={a.changeCalculatedField}
              totalText={a.totalText}
              companyText={a.companyText}
              ourText={a.ourText}
              onAmountChange={a.updateAmount}
              onAmountBlur={() => {}}
              percentTexts={a.percentTexts}
              onPercentChange={a.updatePercent}
              onPercentBlur={a.clearPercentText}
              preview={a.preview}
            />

            <section className="bg-card rounded-xl border p-4 sm:p-5">
              <h3 className="mb-3 text-sm font-bold">
                توضیحات تکمیلی <span className="text-muted-foreground font-normal">(اختیاری)</span>
              </h3>
              <textarea
                className="border-input bg-background focus-visible:ring-ring/40 min-h-20 w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:ring-2"
                value={a.form.notes ?? ''}
                onChange={(e) => a.updateForm('notes', e.target.value)}
                placeholder="شرایط پرداخت یا توضیحات مرتبط..."
                maxLength={2000}
              />
            </section>
          </div>

          <DialogFooter className="bg-background mx-0 mb-0 shrink-0 border-t px-4 py-3 sm:px-5">
            <Button
              type="submit"
              disabled={
                isSaving || !a.form.performingCompany.trim() || !a.form.clientCompany.trim()
              }
            >
              {isSaving ? 'در حال ذخیره...' : editing ? 'ذخیره تغییرات' : 'ثبت فاکتور'}
            </Button>
            <Button type="button" variant="outline" onClick={onClose}>
              انصراف
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
