'use client';

import { useCallback } from 'react';
import toast from 'react-hot-toast';

import { findDuplicateCompany } from '../repositories/company-registry';
import type { CompanyRole, PartyDetails, SavedCompany } from '../types/preinvoice';
import { useCompanies, useSaveCompanies } from './use-companies';

export function useInvoiceCompanyCreate() {
  const { data: companies = [] } = useCompanies();
  const saveCompanies = useSaveCompanies();

  return useCallback(
    async (details: PartyDetails, role: CompanyRole): Promise<SavedCompany | null> => {
      const duplicate = findDuplicateCompany(companies, details);
      if (!duplicate && companies.length >= 500) {
        throw new Error('حداکثر ۵۰۰ شرکت در دفترچه قابل نگهداری است.');
      }

      let company: SavedCompany;
      let nextCompanies: SavedCompany[];

      if (duplicate) {
        const mergedDetails = { ...duplicate.details };
        (Object.keys(details) as (keyof PartyDetails)[]).forEach((key) => {
          if (!mergedDetails[key].trim() && details[key].trim()) {
            mergedDetails[key] = details[key].trim();
          }
        });
        company = {
          ...duplicate,
          role: duplicate.role === role ? duplicate.role : 'both',
          details: mergedDetails,
        };
        nextCompanies = companies.map((item) => (item.id === duplicate.id ? company : item));
      } else {
        company = { id: crypto.randomUUID(), role, details };
        nextCompanies = [...companies, company];
      }

      await saveCompanies.mutateAsync(nextCompanies);
      toast.success(
        duplicate
          ? `«${company.details.name}» از قبل ثبت شده بود؛ اطلاعات آن به‌روزرسانی شد.`
          : 'شرکت جدید به دفترچه اضافه شد.'
      );
      return company;
    },
    [companies, saveCompanies]
  );
}
