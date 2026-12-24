import { preInvoiceDataClient } from '../api/collections-client';
import type { SavedProduct } from '../types/preinvoice';
import { PRODUCTS_STORAGE_KEY, tryWriteLocalList } from './local-storage';

export function normalizeProductText(value: string): string {
  return value
    .toLocaleLowerCase('fa-IR')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[\u064B-\u065F\u0670\u200c\u200e\u200f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function loadSavedProducts(): Promise<SavedProduct[]> {
  const products = await preInvoiceDataClient.products.list();
  tryWriteLocalList(PRODUCTS_STORAGE_KEY, products);
  return products;
}

export function findDuplicateProduct(
  products: SavedProduct[],
  candidate: Pick<SavedProduct, 'title' | 'code' | 'unit'>,
  excludedId?: string | null
): SavedProduct | undefined {
  const code = normalizeProductText(candidate.code);
  const title = normalizeProductText(candidate.title);
  const unit = normalizeProductText(candidate.unit);
  return products.find((product) => {
    if (product.id === excludedId) return false;
    const sameCode = code && normalizeProductText(product.code) === code;
    const sameNameAndUnit =
      normalizeProductText(product.title) === title && normalizeProductText(product.unit) === unit;
    return Boolean(sameCode || sameNameAndUnit);
  });
}

export async function saveProducts(products: SavedProduct[]): Promise<void> {
  await preInvoiceDataClient.products.replace(products);
  tryWriteLocalList(PRODUCTS_STORAGE_KEY, products);
}
