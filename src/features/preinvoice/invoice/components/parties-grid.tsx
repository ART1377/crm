'use client';

import type { CompanyRole, InvoiceDraft, PartyDetails, SavedCompany } from '../../types/preinvoice';
import { PartyCard } from './party-card';

const SELLER_PHONE_NOTE =
  'تلفن فروشنده در فایل مبنا نمایش داده نمی‌شود؛ شماره تماس خریدار مطابق قالب اصلی حفظ شده است.';

interface PartiesGridProps {
  draft: InvoiceDraft;
  companies: SavedCompany[];
  onPartyChange: (party: 'seller' | 'buyer', field: keyof PartyDetails, value: string) => void;
  onSelectCompany: (party: 'seller' | 'buyer', company: SavedCompany) => void;
  onCreateCompany: (details: PartyDetails, role: CompanyRole) => Promise<SavedCompany | null>;
}

export function PartiesGrid({
  draft,
  companies,
  onPartyChange,
  onSelectCompany,
  onCreateCompany,
}: PartiesGridProps) {
  const sellerCompanies = companies.filter((c) => c.role === 'seller' || c.role === 'both');
  const buyerCompanies = companies.filter((c) => c.role === 'buyer' || c.role === 'both');

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <PartyCard
        title="مشخصات فروشنده"
        step="۰۲"
        party={draft.seller}
        companies={sellerCompanies}
        showPhone
        phoneNote={SELLER_PHONE_NOTE}
        onChange={(field, value) => onPartyChange('seller', field, value)}
        onSelectCompany={(company) => onSelectCompany('seller', company)}
        createRole="seller"
        onCreateCompany={onCreateCompany}
      />
      <PartyCard
        title="مشخصات خریدار"
        step="۰۳"
        party={draft.buyer}
        companies={buyerCompanies}
        showPhone
        onChange={(field, value) => onPartyChange('buyer', field, value)}
        onSelectCompany={(company) => onSelectCompany('buyer', company)}
        createRole="buyer"
        onCreateCompany={onCreateCompany}
      />
    </div>
  );
}
