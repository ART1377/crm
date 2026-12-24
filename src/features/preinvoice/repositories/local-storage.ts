export const COMPANIES_STORAGE_KEY = 'preinvoice-studio:companies:v1';
export const INVOICES_STORAGE_KEY = 'preinvoice-studio:invoices:v1';
export const PRODUCTS_STORAGE_KEY = 'preinvoice-studio:products:v1';
export const INVOICE_TEMPLATES_STORAGE_KEY = 'preinvoice-studio:invoice-templates:v1';

/** Best-effort recovery copy: local storage must never make a successful database write look failed. */
export function tryWriteLocalList<T>(key: string, value: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Could not refresh the local backup for ${key}:`, error);
  }
}
