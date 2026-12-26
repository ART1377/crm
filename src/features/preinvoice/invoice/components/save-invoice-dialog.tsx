'use client';

import { useEffect, useState, type FormEvent } from 'react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { MultiSelect } from '@/components/shared/multi-select';

import { LEAD_STATUSES } from '@/features/leads/constants/leads-constants';
import type { Lead } from '@/features/leads/types/leads-types';
import { Button } from '@/features/preinvoice/components/ui/button';

import { LoaderCircle, Save } from 'lucide-react';

import { leadArchiveName } from '../../hooks/use-lead-picker';
import { Field } from './field';
import { LeadPickerTrigger } from './save-invoice/lead-picker-trigger';

// Re-export so existing consumers keep working.
export { leadArchiveName };

interface SaveInvoiceDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (lead: Lead) => void | Promise<void>;
  isSaving: boolean;
  leads: Lead[];
  initialLeadId: string;
}

export function SaveInvoiceDialog(props: SaveInvoiceDialogProps) {
  const { open, onClose, onSave, isSaving, leads, initialLeadId } = props;
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);

  // Reset statuses + selection each time dialog opens.
  useEffect(() => {
    if (!open) return;
    setSelectedStatuses([]);
    setSelectedLead(leads.find((l) => l.id === initialLeadId) ?? null);
  }, [initialLeadId, leads, open]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedLead && !isSaving) void onSave(selectedLead);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !isSaving) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Save size={18} />
            </span>
            <div className="min-w-0 space-y-1">
              <DialogTitle>ذخیره پیش‌فاکتور</DialogTitle>
              <DialogDescription className="leading-6">
                ابتدا وضعیت سرنخ‌ها را فیلتر کن و سپس مشتری موردنظر را جست‌وجو و انتخاب کن. نام
                آرشیو به‌شکل «نام شرکت - نام شخص» ذخیره می‌شود.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <Field label="فیلتر وضعیت سرنخ‌ها">
            <MultiSelect
              label="وضعیت"
              placeholder="همه وضعیت‌ها"
              options={LEAD_STATUSES.map((s) => ({ value: s.value, label: s.label }))}
              selectedValues={selectedStatuses}
              onChange={(v) => setSelectedStatuses(v.split(',').filter(Boolean))}
              searchable
            />
          </Field>

          <Field
            label="انتخاب مشتری از سرنخ‌های CRM *"
            hint="جست‌وجو در نام شرکت، نام شخص و شماره تماس انجام می‌شود."
          >
            <LeadPickerTrigger
              leads={leads}
              initialLeadId={initialLeadId}
              open={open}
              resetKey={selectedStatuses.length}
              onPick={setSelectedLead}
            />
          </Field>

          {selectedLead ? (
            <div className="rounded-lg border border-sky-200 bg-sky-50/60 px-3 py-2.5 text-xs leading-6 text-sky-900">
              نامی که در آرشیو ذخیره می‌شود: <strong>{leadArchiveName(selectedLead)}</strong>
            </div>
          ) : null}

          <DialogFooter className="pt-1">
            <Button type="submit" size="lg" disabled={!selectedLead || isSaving} className="flex-1">
              {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
              {isSaving ? 'در حال ذخیره...' : 'ذخیره پیش‌فاکتور'}
            </Button>
            <Button
              type="button"
              size="lg"
              variant="secondary"
              onClick={onClose}
              disabled={isSaving}
            >
              انصراف
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
