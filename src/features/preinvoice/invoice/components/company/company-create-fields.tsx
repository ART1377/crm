'use client';

import { Input, Textarea } from '@/features/preinvoice/components/ui/input';
import type { PartyDetails } from '../../../types/preinvoice';
import { Field } from '../field';

interface CompanyCreateFieldsProps {
  details: PartyDetails;
  onUpdate: (field: keyof PartyDetails, value: string) => void;
}

export function CompanyCreateFields({ details, onUpdate }: CompanyCreateFieldsProps) {
  return (
    <>
      <Field label="نام شخص حقیقی / حقوقی" required>
        <Input
          autoFocus
          required
          maxLength={50}
          value={details.name}
          onChange={(e) => onUpdate('name', e.target.value)}
          placeholder="نام کامل شرکت یا شخص"
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="شناسه ملی">
          <Input
            value={details.nationalId}
            onChange={(e) => onUpdate('nationalId', e.target.value)}
            dir="ltr"
            inputMode="numeric"
            maxLength={20}
          />
        </Field>
        <Field label="شماره اقتصادی">
          <Input
            value={details.economicNumber}
            onChange={(e) => onUpdate('economicNumber', e.target.value)}
            dir="ltr"
            inputMode="numeric"
            maxLength={20}
          />
        </Field>
        <Field label="شماره ثبت">
          <Input
            value={details.registrationNumber}
            onChange={(e) => onUpdate('registrationNumber', e.target.value)}
            dir="ltr"
            inputMode="numeric"
            maxLength={12}
          />
        </Field>
        <Field label="کد پستی">
          <Input
            value={details.postalCode}
            onChange={(e) => onUpdate('postalCode', e.target.value)}
            dir="ltr"
            inputMode="numeric"
            maxLength={12}
          />
        </Field>
      </div>
      <Field label="نشانی کامل">
        <Textarea
          value={details.address}
          onChange={(e) => onUpdate('address', e.target.value)}
          rows={2}
          maxLength={120}
        />
      </Field>
      <Field label="تلفن / فکس">
        <Input
          value={details.phone}
          onChange={(e) => onUpdate('phone', e.target.value)}
          dir="ltr"
          inputMode="tel"
          maxLength={20}
        />
      </Field>
    </>
  );
}
