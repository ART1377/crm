import { preInvoiceDataClient } from '../api/collections-client';
import type { CompanyRole, PartyDetails, SavedCompany } from '../types/preinvoice';
import { COMPANIES_STORAGE_KEY, tryWriteLocalList } from './local-storage';

const INITIAL_COMPANIES_SEEDED_KEY = 'preinvoice-studio:initial-companies-seeded:v1';
const DETAIL_FIELDS: (keyof PartyDetails)[] = [
  'name',
  'economicNumber',
  'registrationNumber',
  'postalCode',
  'nationalId',
  'address',
  'phone',
];

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase('fa-IR')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[\u200c\u200f\u202a-\u202e\sـ]/g, '')
    .replace(/\p{M}/gu, '');
}

function normalizedIdentifier(value: string): string {
  return normalizeSearchText(value).replace(/[^a-z0-9]/g, '');
}

export function isSameCompany(first: PartyDetails, second: PartyDetails): boolean {
  const firstNationalId = normalizedIdentifier(first.nationalId);
  const secondNationalId = normalizedIdentifier(second.nationalId);
  const firstEconomicNumber = normalizedIdentifier(first.economicNumber);
  const secondEconomicNumber = normalizedIdentifier(second.economicNumber);
  const sharedIdentifiers: Array<[string, string]> = [];

  if (firstNationalId && secondNationalId)
    sharedIdentifiers.push([firstNationalId, secondNationalId]);
  if (firstEconomicNumber && secondEconomicNumber)
    sharedIdentifiers.push([firstEconomicNumber, secondEconomicNumber]);

  if (sharedIdentifiers.length > 0) {
    return sharedIdentifiers.some(([firstValue, secondValue]) => firstValue === secondValue);
  }

  const firstName = normalizeSearchText(first.name);
  const secondName = normalizeSearchText(second.name);
  return Boolean(firstName && secondName && firstName === secondName);
}

function combineRoles(first: CompanyRole, second: CompanyRole): CompanyRole {
  if (first === second || first === 'both' || second === 'both')
    return first === 'both' || second === 'both' ? 'both' : first;
  return 'both';
}

function mergeCompany(first: SavedCompany, second: SavedCompany): SavedCompany {
  const details = { ...first.details };
  for (const field of DETAIL_FIELDS) {
    if (!details[field].trim() && second.details[field].trim()) {
      details[field] = second.details[field];
    }
  }

  return {
    ...first,
    role: combineRoles(first.role, second.role),
    details,
  };
}

export function deduplicateCompanies(companies: SavedCompany[]): SavedCompany[] {
  const deduplicated: SavedCompany[] = [];

  for (const company of companies) {
    const duplicateIndex = deduplicated.findIndex((existing) =>
      isSameCompany(existing.details, company.details)
    );
    if (duplicateIndex < 0) {
      deduplicated.push({ ...company, details: { ...company.details } });
      continue;
    }

    const existing = deduplicated[duplicateIndex];
    if (existing) deduplicated[duplicateIndex] = mergeCompany(existing, company);
  }

  return deduplicated;
}

/** Finds an existing company matching the supplied identifiers or normalized name. */
export function findDuplicateCompany(
  companies: SavedCompany[],
  details: PartyDetails,
  excludedId?: string | null
): SavedCompany | undefined {
  return companies.find(
    (company) => company.id !== excludedId && isSameCompany(company.details, details)
  );
}

export async function loadSavedCompanies(): Promise<SavedCompany[]> {
  const companies = deduplicateCompanies(await preInvoiceDataClient.companies.list());
  tryWriteLocalList(COMPANIES_STORAGE_KEY, companies);
  return companies;
}

export async function saveCompanies(companies: SavedCompany[]): Promise<void> {
  await preInvoiceDataClient.companies.replace(companies);
  // Retain a local recovery copy; the database is the source of truth.
  tryWriteLocalList(COMPANIES_STORAGE_KEY, companies);
}
