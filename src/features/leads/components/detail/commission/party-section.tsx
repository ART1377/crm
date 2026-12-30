'use client';

import { PersianDatePicker } from '@/components/shared/persian-date-picker';
import { Select } from '@/features/preinvoice/components/ui/select';
import { CompanyAutocomplete } from '@/features/preinvoice/invoice/components/company-autocomplete';
import type {
  CompanyRole,
  PartyDetails,
  SavedCompany,
} from '@/features/preinvoice/types/preinvoice';
import {
  gregorianInputToJalaliDate,
  jalaliDateToGregorianInput,
} from '@/features/preinvoice/utils/persian-date';

import type { CommissionInvoiceInput } from '@/features/leads/schemas/commission-invoices-schemas';

import { Field } from './field';

interface PartySectionProps {
  form: CommissionInvoiceInput;
  companies: SavedCompany[];
  onChange: <K extends keyof CommissionInvoiceInput>(
    key: K,
    value: CommissionInvoiceInput[K]
  ) => void;
  onCreateCompany: (details: PartyDetails, role: CompanyRole) => Promise<SavedCompany | null>;
}

export function PartySection({ form, companies, onChange, onCreateCompany }: PartySectionProps) {
  const sellerCompanies = companies.filter((c) => c.role === 'seller' || c.role === 'both');
  const buyerCompanies = companies.filter((c) => c.role === 'buyer' || c.role === 'both');

  return (
    <section className="bg-card rounded-xl border p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold">اطلاعات طرفین فاکتور</h3>
          <p className="text-muted-foreground mt-1 text-[11px]">
            شرکت صادرکننده، مشتری نهایی و اطلاعات ثبت
          </p>
        </div>
        <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-[10px] font-semibold">
          ۱
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="شرکتی که فاکتور را با آن زدیم *">
          <CompanyAutocomplete
            label="شرکت صادرکننده / همکار"
            value={form.performingCompany}
            field="name"
            companies={sellerCompanies}
            onChange={(v) => onChange('performingCompany', v)}
            onSelect={(c) => onChange('performingCompany', c.details.name)}
            onCreateCompany={onCreateCompany}
            createRole="seller"
            placeholder="جست‌وجو، انتخاب یا افزودن شرکت صادرکننده"
          />
        </Field>
        <Field label="برای چه شرکتی؟ *">
          <CompanyAutocomplete
            label="شرکت خریدار / مشتری نهایی"
            value={form.clientCompany}
            field="name"
            companies={buyerCompanies}
            onChange={(v) => onChange('clientCompany', v)}
            onSelect={(c) => onChange('clientCompany', c.details.name)}
            onCreateCompany={onCreateCompany}
            createRole="buyer"
            placeholder="جست‌وجو، انتخاب یا افزودن شرکت خریدار"
          />
        </Field>
        <Field label="تاریخ فاکتور">
          <PersianDatePicker
            value={jalaliDateToGregorianInput(form.invoiceDate ?? '')}
            onChange={(v) => onChange('invoiceDate', gregorianInputToJalaliDate(v))}
            placeholder="انتخاب تاریخ فاکتور"
            className="w-full"
          />
        </Field>
        <Field label="واحد پول">
          <Select
            value={form.currency}
            options={[
              { value: 'TOMAN', label: 'تومان' },
              { value: 'RIAL', label: 'ریال' },
            ]}
            onChange={(v) => onChange('currency', v as 'TOMAN' | 'RIAL')}
            ariaLabel="واحد پول فاکتور"
          />
        </Field>
      </div>
    </section>
  );
}
