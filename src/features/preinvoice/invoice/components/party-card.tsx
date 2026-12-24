import { Input, Textarea } from '@/features/preinvoice/components/ui/input';
import { Building2, UserRound } from 'lucide-react';
import type { CompanyRole, PartyDetails, SavedCompany } from '../../types/preinvoice';
import { CompanyAutocomplete } from './company-autocomplete';
import { Field } from './field';
import { SectionCard } from './section-card';

interface PartyCardProps {
  title: 'مشخصات فروشنده' | 'مشخصات خریدار';
  step: string;
  party: PartyDetails;
  companies: SavedCompany[];
  showPhone?: boolean;
  phoneNote?: string;
  onChange: (field: keyof PartyDetails, value: string) => void;
  onSelectCompany: (company: SavedCompany) => void;
  createRole: CompanyRole;
  onCreateCompany: (details: PartyDetails, role: CompanyRole) => Promise<SavedCompany | null>;
}

export function PartyCard({
  title,
  step,
  party,
  companies,
  showPhone = false,
  phoneNote,
  onChange,
  onSelectCompany,
  createRole,
  onCreateCompany,
}: PartyCardProps) {
  const Icon = showPhone ? UserRound : Building2;

  return (
    <SectionCard
      title={title}
      step={step}
      description="با نام یا شناسه ملی جست‌وجو کن؛ اطلاعات شرکت به‌صورت یکجا تکمیل می‌شود."
      icon={<Icon size={17} />}
      className="h-full"
      overflowVisible
      contentClassName="overflow-visible"
    >
      <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
        <Field label="نام شخص حقیقی / حقوقی" className="sm:col-span-2" required>
          <CompanyAutocomplete
            label={`${title} نام شرکت`}
            value={party.name}
            field="name"
            companies={companies}
            onChange={(value) => onChange('name', value)}
            onSelect={onSelectCompany}
            placeholder="نام شرکت را جست‌وجو یا انتخاب کن"
            createRole={createRole}
            onCreateCompany={onCreateCompany}
          />
        </Field>
        <Field label="شناسه ملی">
          <CompanyAutocomplete
            label={`${title} شناسه ملی`}
            value={party.nationalId}
            field="nationalId"
            companies={companies}
            onChange={(value) => onChange('nationalId', value)}
            onSelect={onSelectCompany}
            placeholder="شناسه ملی را وارد یا جست‌وجو کن"
          />
        </Field>
        <Field label="شماره اقتصادی">
          <Input
            value={party.economicNumber}
            onChange={(event) => onChange('economicNumber', event.target.value)}
            maxLength={20}
            dir="ltr"
            inputMode="numeric"
          />
        </Field>
        <Field label="شماره ثبت">
          <Input
            value={party.registrationNumber}
            onChange={(event) => onChange('registrationNumber', event.target.value)}
            maxLength={12}
            dir="ltr"
            inputMode="numeric"
          />
        </Field>
        <Field label="کد پستی ده‌رقمی">
          <Input
            value={party.postalCode}
            onChange={(event) => onChange('postalCode', event.target.value)}
            maxLength={12}
            dir="ltr"
            inputMode="numeric"
          />
        </Field>
        <Field label="نشانی کامل" className="sm:col-span-2">
          <Textarea
            value={party.address}
            onChange={(event) => onChange('address', event.target.value)}
            rows={2}
            maxLength={120}
            className="min-h-20"
          />
        </Field>
        {showPhone ? (
          <Field
            label="تلفن / فکس"
            className="sm:col-span-2"
            {...(phoneNote ? { hint: phoneNote } : {})}
          >
            <Input
              value={party.phone}
              onChange={(event) => onChange('phone', event.target.value)}
              maxLength={20}
              dir="ltr"
              inputMode="tel"
            />
          </Field>
        ) : null}
      </div>
      {companies.length === 0 ? (
        <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2.5 text-[10px] leading-5 text-slate-500">
          برای این بخش هنوز شرکتی در دفترچه نیست. می‌توانی از همین فیلد نام شرکت جدید را به دفترچه
          اضافه کنی یا از{' '}
          <a
            href="/pre-invoices/master-data?tab=companies"
            className="font-bold text-sky-700 underline underline-offset-2"
          >
            اطلاعات پایه
          </a>{' '}
          شرکت‌ها را مدیریت کنی.
        </p>
      ) : null}
    </SectionCard>
  );
}
