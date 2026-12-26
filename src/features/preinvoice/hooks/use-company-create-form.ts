'use client';

import { useState, type FormEvent } from 'react';

import toast from 'react-hot-toast';

import type { CompanyRole, PartyDetails, SavedCompany } from '../types/preinvoice';

export const EMPTY_DETAILS: PartyDetails = {
  name: '',
  economicNumber: '',
  registrationNumber: '',
  postalCode: '',
  nationalId: '',
  address: '',
  phone: '',
};

interface UseCompanyCreateFormOptions {
  initialName: string;
  role: CompanyRole;
  onCreateCompany: (details: PartyDetails, role: CompanyRole) => Promise<SavedCompany | null>;
  onCreated: (company: SavedCompany) => void;
  onClose: () => void;
}

export function useCompanyCreateForm(options: UseCompanyCreateFormOptions) {
  const { initialName, role, onCreateCompany, onCreated, onClose } = options;
  const [details, setDetails] = useState<PartyDetails>({ ...EMPTY_DETAILS, name: initialName });
  const [saving, setSaving] = useState(false);

  const updateField = (field: keyof PartyDetails, value: string) => {
    setDetails((c) => ({ ...c, [field]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!details.name.trim()) return;

    setSaving(true);
    try {
      const created = await onCreateCompany(
        {
          ...details,
          name: details.name.trim(),
          economicNumber: details.economicNumber.trim(),
          registrationNumber: details.registrationNumber.trim(),
          postalCode: details.postalCode.trim(),
          nationalId: details.nationalId.trim(),
          address: details.address.trim(),
          phone: details.phone.trim(),
        },
        role
      );
      if (!created) return;
      onCreated(created);
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ثبت شرکت جدید انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  return { details, updateField, saving, submit };
}
