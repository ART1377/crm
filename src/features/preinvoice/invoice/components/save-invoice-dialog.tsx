'use client';

import { MultiSelect } from '@/components/shared/multi-select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { LEAD_STATUSES } from '@/features/leads/constants/leads-constants';
import type { Lead } from '@/features/leads/types/leads-types';
import { Button } from '@/features/preinvoice/components/ui/button';
import { Input } from '@/features/preinvoice/components/ui/input';
import { Check, ChevronDown, LoaderCircle, Save, Search } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Field } from './field';

interface SaveInvoiceDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (lead: Lead) => void | Promise<void>;
  isSaving: boolean;
  leads: Lead[];
  initialLeadId: string;
}

export function leadArchiveName(lead: Lead): string {
  const company = lead.businessName.trim();
  const person = lead.contactPerson?.trim();
  return person ? `${company} - ${person}` : company;
}

function normalizeSearch(value: string) {
  return value
    .toLocaleLowerCase('fa-IR')
    .replace(/[ي]/g, 'ی')
    .replace(/[ك]/g, 'ک')
    .replace(/[\u200c\s]+/g, ' ')
    .trim();
}

export function SaveInvoiceDialog({
  open,
  onClose,
  onSave,
  isSaving,
  leads,
  initialLeadId,
}: SaveInvoiceDialogProps) {
  const [leadId, setLeadId] = useState(initialLeadId);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLeadId(initialLeadId);
    setSelectedStatuses([]);
    setSearch('');
    setPickerOpen(false);
  }, [initialLeadId, open]);

  // Defensive deduplication: the picker must never render the same CRM lead
  // twice, even if an upstream paginated response contains overlapping pages.
  const uniqueLeads = useMemo(
    () =>
      Array.from(
        new Map(leads.filter((lead) => Boolean(lead?.id)).map((lead) => [lead.id, lead])).values()
      ),
    [leads]
  );
  const selectedLead = useMemo(
    () => uniqueLeads.find((lead) => lead.id === leadId),
    [leadId, uniqueLeads]
  );
  const filteredLeads = useMemo(() => {
    const query = normalizeSearch(search);
    return uniqueLeads
      .filter((lead) => selectedStatuses.length === 0 || selectedStatuses.includes(lead.status))
      .filter((lead) => {
        if (!query) return true;
        return normalizeSearch(
          `${lead.businessName} ${lead.contactPerson ?? ''} ${lead.phoneNumber}`
        ).includes(query);
      })
      .sort((a, b) => leadArchiveName(a).localeCompare(leadArchiveName(b), 'fa'));
  }, [uniqueLeads, search, selectedStatuses]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedLead && !isSaving) void onSave(selectedLead);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSaving) onClose();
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
              options={LEAD_STATUSES.map((status) => ({
                value: status.value,
                label: status.label,
              }))}
              selectedValues={selectedStatuses}
              onChange={(value) => setSelectedStatuses(value.split(',').filter(Boolean))}
              searchable
            />
          </Field>

          <Field
            label="انتخاب مشتری از سرنخ‌های CRM *"
            hint="جست‌وجو در نام شرکت، نام شخص و شماره تماس انجام می‌شود."
          >
            <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  className="h-10 w-full justify-between gap-2 px-3 font-normal"
                >
                  <span className="min-w-0 truncate text-right">
                    {selectedLead ? leadArchiveName(selectedLead) : 'انتخاب سرنخ...'}
                  </span>
                  <ChevronDown size={16} className="text-muted-foreground shrink-0" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-[min(440px,calc(100vw-2rem))] p-2.5">
                <div className="relative">
                  <Search
                    size={15}
                    className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
                  />
                  <Input
                    autoFocus
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="جست‌وجوی شرکت، شخص یا شماره تماس..."
                    className="h-9 pr-9"
                  />
                </div>
                <div className="mt-2 max-h-64 space-y-1 overflow-y-auto">
                  {filteredLeads.length ? (
                    filteredLeads.map((lead) => {
                      const selected = lead.id === leadId;
                      const statusLabel =
                        LEAD_STATUSES.find((status) => status.value === lead.status)?.label ??
                        lead.status;
                      return (
                        <button
                          type="button"
                          key={lead.id}
                          onClick={() => {
                            setLeadId(lead.id);
                            setPickerOpen(false);
                          }}
                          className={`hover:bg-muted flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-right transition ${selected ? 'bg-primary/5 text-primary' : ''}`}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">
                              {leadArchiveName(lead)}
                            </span>
                            <span className="text-muted-foreground mt-0.5 block truncate text-[10px]">
                              {statusLabel}
                              {lead.phoneNumber ? ` · ${lead.phoneNumber}` : ''}
                            </span>
                          </span>
                          {selected ? <Check size={16} className="shrink-0" /> : null}
                        </button>
                      );
                    })
                  ) : (
                    <p className="text-muted-foreground px-3 py-6 text-center text-xs">
                      سرنخی با این فیلتر و عبارت جست‌وجو پیدا نشد.
                    </p>
                  )}
                </div>
                <p className="text-muted-foreground border-t px-2 pt-2 text-[10px]">
                  {filteredLeads.length.toLocaleString('fa-IR')} سرنخ از{' '}
                  {uniqueLeads.length.toLocaleString('fa-IR')} مورد
                </p>
              </PopoverContent>
            </Popover>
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
