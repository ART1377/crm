'use client';

import { Building2, Check, Plus, Search } from 'lucide-react';
import { useId, useMemo, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { Input, Textarea } from '@/features/preinvoice/components/ui/input';
import { Field } from './field';

import { normalizeSearchText } from '../../repositories/company-registry';
import type { CompanyRole, PartyDetails, SavedCompany } from '../../types/preinvoice';

interface CompanyAutocompleteProps {
  label: string;
  value: string;
  field: 'name' | 'nationalId';
  companies: SavedCompany[];
  onChange: (value: string) => void;
  onSelect: (company: SavedCompany) => void;
  placeholder: string;
  createRole?: CompanyRole;
  onCreateCompany?: (details: PartyDetails, role: CompanyRole) => Promise<SavedCompany | null>;
}

const EMPTY_DETAILS: PartyDetails = {
  name: '',
  economicNumber: '',
  registrationNumber: '',
  postalCode: '',
  nationalId: '',
  address: '',
  phone: '',
};

export function CompanyAutocomplete({
  label,
  value,
  field,
  companies,
  onChange,
  onSelect,
  placeholder,
  createRole = 'both',
  onCreateCompany,
}: CompanyAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newDetails, setNewDetails] = useState<PartyDetails>({ ...EMPTY_DETAILS });
  const listboxId = `company-options-${useId().replace(/:/g, '')}`;
  const canCreate = field === 'name' && Boolean(onCreateCompany) && Boolean(value.trim());

  const filtered = useMemo(() => {
    const query = normalizeSearchText(value.trim());
    if (!query) return companies.slice(0, 8);
    return companies
      .filter(
        (company) =>
          normalizeSearchText(company.details.name).includes(query) ||
          normalizeSearchText(company.details.nationalId).includes(query)
      )
      .slice(0, 8);
  }, [companies, value]);

  const exactMatch = useMemo(() => {
    const query = normalizeSearchText(value.trim());
    if (!query) return false;
    return companies.some(
      (company) =>
        normalizeSearchText(company.details.name) === query ||
        normalizeSearchText(company.details.nationalId) === query
    );
  }, [companies, value]);

  const updateNewDetail = (key: keyof PartyDetails, nextValue: string) => {
    setNewDetails((current) => ({ ...current, [key]: nextValue }));
  };

  const startCreate = () => {
    setNewDetails({ ...EMPTY_DETAILS, name: value.trim() });
    setOpen(false);
    setCreateOpen(true);
  };

  const submitNewCompany = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newDetails.name.trim() || !onCreateCompany) return;

    setSaving(true);
    try {
      const created = await onCreateCompany(
        {
          ...newDetails,
          name: newDetails.name.trim(),
          economicNumber: newDetails.economicNumber.trim(),
          registrationNumber: newDetails.registrationNumber.trim(),
          postalCode: newDetails.postalCode.trim(),
          nationalId: newDetails.nationalId.trim(),
          address: newDetails.address.trim(),
          phone: newDetails.phone.trim(),
        },
        createRole
      );
      if (!created) return;
      onSelect(created);
      setCreateOpen(false);
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ثبت شرکت جدید انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <div className="relative min-w-0">
            <Input
              value={value}
              onChange={(event) => {
                onChange(event.target.value);
                setActiveIndex(0);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              placeholder={placeholder}
              autoComplete="off"
              role="combobox"
              aria-label={label}
              aria-expanded={open}
              aria-autocomplete="list"
              aria-controls={open ? listboxId : undefined}
              aria-activedescendant={
                open && filtered[activeIndex]
                  ? `${listboxId}-option-${filtered[activeIndex].id}`
                  : undefined
              }
              dir={field === 'nationalId' ? 'ltr' : 'rtl'}
              className="text-right"
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' && filtered.length > 0) {
                  event.preventDefault();
                  setOpen(true);
                  setActiveIndex((current) => Math.min(current + 1, filtered.length - 1));
                } else if (event.key === 'ArrowUp' && filtered.length > 0) {
                  event.preventDefault();
                  setActiveIndex((current) => Math.max(current - 1, 0));
                } else if (event.key === 'Enter' && open && filtered[activeIndex]) {
                  event.preventDefault();
                  onSelect(filtered[activeIndex]!);
                  setOpen(false);
                } else if (event.key === 'Enter' && open && canCreate && !exactMatch) {
                  event.preventDefault();
                  startCreate();
                } else if (event.key === 'Escape') {
                  setOpen(false);
                }
              }}
            />
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          side="bottom"
          sideOffset={5}
          collisionPadding={10}
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="z-[70] w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-2rem)] min-w-[min(320px,calc(100vw-2rem))] p-1.5"
        >
          <div
            id={listboxId}
            role="listbox"
            aria-label="شرکت‌های ذخیره‌شده"
            className="max-h-64 overflow-y-auto"
          >
            <div className="flex items-center gap-2 px-3 py-2 text-[10px] font-semibold text-slate-400">
              <Search size={13} />
              جست‌وجو بر اساس نام شرکت یا شناسه ملی
            </div>
            {filtered.map((company, index) => (
              <button
                key={company.id}
                id={`${listboxId}-option-${company.id}`}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onPointerDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => {
                  onSelect(company);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right transition-colors hover:bg-slate-50 ${index === activeIndex ? 'bg-slate-50' : ''}`}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                  <Building2 size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-slate-800">
                    {company.details.name}
                  </span>
                  <span className="mt-1 block truncate text-[10px] text-slate-400" dir="ltr">
                    شناسه ملی: {company.details.nationalId || 'ثبت نشده'}
                  </span>
                </span>
                <Check size={15} className="shrink-0 text-slate-300" />
              </button>
            ))}
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs leading-6 text-slate-400">
                شرکتی با این مشخصات پیدا نشد. می‌توانی همین نام را به دفترچه شرکت‌ها اضافه کنی.
              </p>
            ) : null}
          </div>
          {canCreate && !exactMatch ? (
            <div className="border-t border-slate-100 pt-1.5">
              <button
                type="button"
                onPointerDown={(event) => event.preventDefault()}
                onClick={startCreate}
                className="text-primary hover:bg-primary/5 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-right text-xs font-bold transition"
              >
                <Plus size={15} />
                افزودن «{value.trim()}» به دفترچه شرکت‌ها
              </button>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>

      <Dialog
        open={createOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !saving) setCreateOpen(false);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>افزودن شرکت جدید</DialogTitle>
            <DialogDescription>
              پس از ثبت، این شرکت در دفترچه مشترک ذخیره می‌شود و در پیش‌فاکتورها و فرم فاکتور مشتری
              قابل انتخاب خواهد بود.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitNewCompany} className="space-y-4">
            <Field label="نام شخص حقیقی / حقوقی" required>
              <Input
                autoFocus
                required
                maxLength={50}
                value={newDetails.name}
                onChange={(event) => updateNewDetail('name', event.target.value)}
                placeholder="نام کامل شرکت یا شخص"
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="شناسه ملی">
                <Input
                  value={newDetails.nationalId}
                  onChange={(event) => updateNewDetail('nationalId', event.target.value)}
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={20}
                />
              </Field>
              <Field label="شماره اقتصادی">
                <Input
                  value={newDetails.economicNumber}
                  onChange={(event) => updateNewDetail('economicNumber', event.target.value)}
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={20}
                />
              </Field>
              <Field label="شماره ثبت">
                <Input
                  value={newDetails.registrationNumber}
                  onChange={(event) => updateNewDetail('registrationNumber', event.target.value)}
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={12}
                />
              </Field>
              <Field label="کد پستی">
                <Input
                  value={newDetails.postalCode}
                  onChange={(event) => updateNewDetail('postalCode', event.target.value)}
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={12}
                />
              </Field>
            </div>
            <Field label="نشانی کامل">
              <Textarea
                value={newDetails.address}
                onChange={(event) => updateNewDetail('address', event.target.value)}
                rows={2}
                maxLength={120}
              />
            </Field>
            <Field label="تلفن / فکس">
              <Input
                value={newDetails.phone}
                onChange={(event) => updateNewDetail('phone', event.target.value)}
                dir="ltr"
                inputMode="tel"
                maxLength={20}
              />
            </Field>
            <DialogFooter>
              <Button type="submit" disabled={saving || !newDetails.name.trim()}>
                {saving ? 'در حال ثبت...' : 'ثبت و انتخاب شرکت'}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setCreateOpen(false)}
              >
                انصراف
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
