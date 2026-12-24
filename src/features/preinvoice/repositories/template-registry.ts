import { preInvoiceDataClient } from '../api/collections-client';
import type { SavedInvoiceTemplate } from '../types/preinvoice';
import { INVOICE_TEMPLATES_STORAGE_KEY, tryWriteLocalList } from './local-storage';

export function normalizeTemplateName(value: string): string {
  return value
    .toLocaleLowerCase('fa-IR')
    .replace(/[ي]/g, 'ی')
    .replace(/[ك]/g, 'ک')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function loadInvoiceTemplates(): Promise<SavedInvoiceTemplate[]> {
  const templates = await preInvoiceDataClient.templates.list();
  tryWriteLocalList(INVOICE_TEMPLATES_STORAGE_KEY, templates);
  return templates;
}

export async function saveInvoiceTemplates(templates: SavedInvoiceTemplate[]): Promise<void> {
  await preInvoiceDataClient.templates.replace(templates);
  tryWriteLocalList(INVOICE_TEMPLATES_STORAGE_KEY, templates);
}

export function findDuplicateTemplate(
  templates: SavedInvoiceTemplate[],
  name: string,
  excludedId?: string | null
): SavedInvoiceTemplate | undefined {
  const normalized = normalizeTemplateName(name);
  return templates.find(
    (template) => template.id !== excludedId && normalizeTemplateName(template.name) === normalized
  );
}
