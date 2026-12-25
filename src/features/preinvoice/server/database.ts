import { Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';

import { invoiceDraftSchema } from '../schemas/invoice.schema';
import type {
  SavedCompany,
  SavedInvoice,
  SavedInvoiceTemplate,
  SavedProduct,
  SavedUnit,
} from '../types/preinvoice';
import { calculateInvoiceTotals } from '../utils/calculations';

// The project has one owner. These tables intentionally have no user/tenant key.
const db = prisma;

type DbTransaction = Prisma.TransactionClient;

function decimal(value: number | string | null | undefined): Prisma.Decimal {
  const normalized = value === null || value === undefined || value === '' ? '0' : String(value);
  return new Prisma.Decimal(normalized);
}

function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

export function normalizeMasterValue(value: string): string {
  return normalizeDigits(value)
    .normalize('NFKC')
    .toLocaleLowerCase('fa-IR')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200e\u200f\sـ]/g, '')
    .replace(/\p{M}/gu, '');
}

function normalizeUnitValue(value: string): string {
  return normalizeDigits(value)
    .normalize('NFKC')
    .toLocaleLowerCase('fa-IR')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200e\u200fـ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\p{M}/gu, '');
}

function invoiceData(
  invoice: SavedInvoice,
  leadId?: string | null,
  isConvertedToInvoice = false
) {
  const parsed = invoiceDraftSchema.safeParse(invoice.draft);
  if (!parsed.success)
    throw new Error(parsed.error.issues[0]?.message ?? 'ساختار پیش‌فاکتور معتبر نیست.');

  const draft = parsed.data;
  const totals = calculateInvoiceTotals(draft);
  return {
    customerName: invoice.customerName.trim(),
    invoiceNumber: draft.invoiceNumber,
    issueDate: draft.issueDate,
    sellerName: draft.seller.name,
    buyerName: draft.buyer.name,
    sellerNationalId: draft.seller.nationalId,
    buyerNationalId: draft.buyer.nationalId,
    color: draft.color,
    outputTemplate: 'original',
    draft: JSON.parse(JSON.stringify(draft)) as Prisma.InputJsonValue,
    grossAmount: decimal(Math.round(totals.gross)),
    discountAmount: decimal(Math.round(totals.discount)),
    netAmount: decimal(Math.round(totals.net)),
    taxAmount: decimal(Math.round(totals.tax)),
    totalAmount: decimal(Math.round(totals.total)),
    isConvertedToInvoice,
    leadId: leadId ?? null,
  };
}

async function syncInvoice(tx: DbTransaction, invoice: SavedInvoice & { leadId?: string | null }) {
  const parsedDraft = invoiceDraftSchema.parse(invoice.draft);
  const existing = await tx.preInvoice.findUnique({
    where: { id: invoice.id },
    select: { isConvertedToInvoice: true },
  });
  const data = invoiceData(
    invoice,
    invoice.leadId,
    invoice.isConvertedToInvoice ?? existing?.isConvertedToInvoice ?? false
  );
  if (invoice.leadId) {
    const lead = await tx.lead.findUnique({ where: { id: invoice.leadId }, select: { id: true } });
    // Pre-invoices may be associated with any CRM lead status. The lead list
    // selector filters by status for convenience, but the relation is not
    // restricted to CUSTOMER because users may need to prepare quotes earlier.
    if (!lead) {
      throw new Error('سرنخ انتخاب‌شده برای اتصال به پیش‌فاکتور پیدا نشد.');
    }
  }

  const createdAt = invoice.createdAt ? new Date(invoice.createdAt) : new Date();
  const updatedAt = invoice.updatedAt ? new Date(invoice.updatedAt) : new Date();
  await tx.preInvoice.upsert({
    where: { id: invoice.id },
    create: { id: invoice.id, ...data, createdAt, updatedAt },
    update: { ...data, updatedAt },
  });

  const itemIds: string[] = [];
  for (const [index, item] of parsedDraft.items.entries()) {
    itemIds.push(item.id);
    await tx.preInvoiceItem.upsert({
      where: { preInvoiceId_sourceItemId: { preInvoiceId: invoice.id, sourceItemId: item.id } },
      create: {
        preInvoiceId: invoice.id,
        sourceItemId: item.id,
        sortOrder: index,
        code: item.code,
        description: item.description,
        quantity: decimal(item.quantity),
        unit: item.unit,
        unitPrice: decimal(item.unitPrice),
        discount: decimal(item.discount),
      },
      update: {
        sortOrder: index,
        code: item.code,
        description: item.description,
        quantity: decimal(item.quantity),
        unit: item.unit,
        unitPrice: decimal(item.unitPrice),
        discount: decimal(item.discount),
      },
    });
  }

  await tx.preInvoiceItem.deleteMany({
    where: itemIds.length
      ? { preInvoiceId: invoice.id, sourceItemId: { notIn: itemIds } }
      : { preInvoiceId: invoice.id },
  });
}

export async function upsertPreInvoice(invoice: SavedInvoice & { leadId?: string | null }) {
  return prisma.$transaction(async (transaction) => {
    const tx: DbTransaction = transaction;
    await syncInvoice(tx, invoice);
    return tx.preInvoice.findUnique({ where: { id: invoice.id } });
  });
}

export async function getPreInvoiceById(id: string) {
  return db.preInvoice.findUnique({ where: { id } });
}

export async function listPreInvoices(leadId?: string) {
  return db.preInvoice.findMany({
    where: leadId ? { leadId } : undefined,
    orderBy: { updatedAt: 'desc' },
  });
}

export async function deletePreInvoice(id: string) {
  await db.preInvoice.delete({ where: { id } });
}

export async function updatePreInvoiceConversionStatus(id: string, isConvertedToInvoice: boolean) {
  return db.preInvoice.update({
    where: { id },
    data: { isConvertedToInvoice },
  });
}

export async function replaceInvoices(invoices: Array<SavedInvoice & { leadId?: string | null }>) {
  return prisma.$transaction(async (transaction) => {
    const tx: DbTransaction = transaction;
    for (const invoice of invoices) await syncInvoice(tx, invoice);
    const ids = invoices.map((invoice) => invoice.id);
    await tx.preInvoice.deleteMany({ where: ids.length ? { id: { notIn: ids } } : {} });
    return tx.preInvoice.findMany({ orderBy: { updatedAt: 'desc' } });
  });
}

export async function replaceCompanies(companies: SavedCompany[]) {
  return prisma.$transaction(async (transaction) => {
    const tx: DbTransaction = transaction;
    for (const company of companies) {
      const details = company.details;
      const detailsJson: Prisma.InputJsonObject = {
        name: details.name,
        economicNumber: details.economicNumber,
        registrationNumber: details.registrationNumber,
        postalCode: details.postalCode,
        nationalId: details.nationalId,
        address: details.address,
        phone: details.phone,
      };
      await tx.preInvoiceCompany.upsert({
        where: { id: company.id },
        create: {
          id: company.id,
          role: company.role,
          name: details.name,
          nationalId: details.nationalId,
          economicNumber: details.economicNumber,
          normalizedKey: normalizeMasterValue(
            details.nationalId || details.economicNumber || details.name
          ),
          details: detailsJson,
        },
        update: {
          role: company.role,
          name: details.name,
          nationalId: details.nationalId,
          economicNumber: details.economicNumber,
          normalizedKey: normalizeMasterValue(
            details.nationalId || details.economicNumber || details.name
          ),
          details: detailsJson,
        },
      });
    }
    const ids = companies.map((item) => item.id);
    await tx.preInvoiceCompany.deleteMany({ where: ids.length ? { id: { notIn: ids } } : {} });
    return tx.preInvoiceCompany.findMany({ orderBy: { updatedAt: 'desc' } });
  });
}

export async function replaceProducts(products: SavedProduct[]) {
  return prisma.$transaction(async (transaction) => {
    const tx: DbTransaction = transaction;
    for (const product of products) {
      await tx.preInvoiceProduct.upsert({
        where: { id: product.id },
        create: {
          id: product.id,
          title: product.title,
          code: product.code,
          unit: product.unit,
          kind: product.kind,
          createdAt: new Date(product.createdAt),
          updatedAt: new Date(product.updatedAt),
        },
        update: {
          title: product.title,
          code: product.code,
          unit: product.unit,
          kind: product.kind,
          updatedAt: new Date(product.updatedAt),
        },
      });
    }
    const ids = products.map((item) => item.id);
    await tx.preInvoiceProduct.deleteMany({ where: ids.length ? { id: { notIn: ids } } : {} });
    return tx.preInvoiceProduct.findMany({ orderBy: { updatedAt: 'desc' } });
  });
}

export async function replaceUnits(units: SavedUnit[]) {
  return prisma.$transaction(async (transaction) => {
    const tx: DbTransaction = transaction;
    for (const unit of units) {
      await tx.preInvoiceUnit.upsert({
        where: { id: unit.id },
        create: { id: unit.id, value: unit.value, normalizedValue: normalizeUnitValue(unit.value) },
        update: {
          value: unit.value,
          normalizedValue: normalizeUnitValue(unit.value),
          updatedAt: new Date(),
        },
      });
    }
    const ids = units.map((item) => item.id);
    await tx.preInvoiceUnit.deleteMany({ where: ids.length ? { id: { notIn: ids } } : {} });
    return tx.preInvoiceUnit.findMany({ orderBy: { value: 'asc' } });
  });
}

export async function replaceTemplates(templates: SavedInvoiceTemplate[]) {
  return prisma.$transaction(async (transaction) => {
    const tx: DbTransaction = transaction;
    for (const template of templates) {
      await tx.preInvoiceTemplate.upsert({
        where: { id: template.id },
        create: {
          id: template.id,
          name: template.name,
          normalizedName: normalizeMasterValue(template.name),
          draft: JSON.parse(JSON.stringify(template.draft)) as Prisma.InputJsonValue,
          createdAt: new Date(template.createdAt),
          updatedAt: new Date(template.updatedAt),
        },
        update: {
          name: template.name,
          normalizedName: normalizeMasterValue(template.name),
          draft: JSON.parse(JSON.stringify(template.draft)) as Prisma.InputJsonValue,
          updatedAt: new Date(template.updatedAt),
        },
      });
    }
    const ids = templates.map((item) => item.id);
    await tx.preInvoiceTemplate.deleteMany({ where: ids.length ? { id: { notIn: ids } } : {} });
    return tx.preInvoiceTemplate.findMany({ orderBy: { updatedAt: 'desc' } });
  });
}

export async function importLegacyPreInvoiceData(payload: {
  invoices?: SavedInvoice[];
  companies?: SavedCompany[];
  products?: SavedProduct[];
  units?: SavedUnit[];
  templates?: SavedInvoiceTemplate[];
}) {
  const counts = await prisma.$transaction(async (transaction) => {
    const tx: DbTransaction = transaction;
    // Import is additive/upsert-only: it never deletes database rows.
    for (const company of payload.companies ?? []) {
      const details = company.details;
      const detailsJson: Prisma.InputJsonObject = {
        name: details.name,
        economicNumber: details.economicNumber,
        registrationNumber: details.registrationNumber,
        postalCode: details.postalCode,
        nationalId: details.nationalId,
        address: details.address,
        phone: details.phone,
      };
      await tx.preInvoiceCompany.upsert({
        where: { id: company.id },
        create: {
          id: company.id,
          role: company.role,
          name: details.name,
          nationalId: details.nationalId,
          economicNumber: details.economicNumber,
          normalizedKey: normalizeMasterValue(
            details.nationalId || details.economicNumber || details.name
          ),
          details: detailsJson,
        },
        update: {
          role: company.role,
          name: details.name,
          nationalId: details.nationalId,
          economicNumber: details.economicNumber,
          normalizedKey: normalizeMasterValue(
            details.nationalId || details.economicNumber || details.name
          ),
          details: detailsJson,
        },
      });
    }
    for (const product of payload.products ?? []) {
      await tx.preInvoiceProduct.upsert({
        where: { id: product.id },
        create: {
          ...product,
          createdAt: new Date(product.createdAt),
          updatedAt: new Date(product.updatedAt),
        },
        update: {
          title: product.title,
          code: product.code,
          unit: product.unit,
          kind: product.kind,
        },
      });
    }
    for (const unit of payload.units ?? []) {
      await tx.preInvoiceUnit.upsert({
        where: { id: unit.id },
        create: { id: unit.id, value: unit.value, normalizedValue: normalizeUnitValue(unit.value) },
        update: { value: unit.value, normalizedValue: normalizeUnitValue(unit.value) },
      });
    }
    for (const template of payload.templates ?? []) {
      await tx.preInvoiceTemplate.upsert({
        where: { id: template.id },
        create: {
          id: template.id,
          name: template.name,
          normalizedName: normalizeMasterValue(template.name),
          draft: JSON.parse(JSON.stringify(template.draft)) as Prisma.InputJsonValue,
          createdAt: new Date(template.createdAt),
          updatedAt: new Date(template.updatedAt),
        },
        update: {
          name: template.name,
          normalizedName: normalizeMasterValue(template.name),
          draft: JSON.parse(JSON.stringify(template.draft)) as Prisma.InputJsonValue,
          updatedAt: new Date(template.updatedAt),
        },
      });
    }
    for (const invoice of payload.invoices ?? []) await syncInvoice(tx, invoice);
    return {
      companies: (payload.companies ?? []).length,
      products: (payload.products ?? []).length,
      units: (payload.units ?? []).length,
      templates: (payload.templates ?? []).length,
      invoices: (payload.invoices ?? []).length,
    };
  });
  return counts;
}

export async function getPreInvoiceCollections() {
  const [invoices, companies, products, units, templates] = await Promise.all([
    db.preInvoice.findMany({ orderBy: { updatedAt: 'desc' } }),
    db.preInvoiceCompany.findMany({ orderBy: { updatedAt: 'desc' } }),
    db.preInvoiceProduct.findMany({ orderBy: { updatedAt: 'desc' } }),
    db.preInvoiceUnit.findMany({ orderBy: { value: 'asc' } }),
    db.preInvoiceTemplate.findMany({ orderBy: { updatedAt: 'desc' } }),
  ]);
  return { invoices, companies, products, units, templates };
}

export function toSavedInvoice(row: any) {
  return {
    id: row.id,
    customerName: row.customerName,
    draft: row.draft,
    leadId: row.leadId ?? null,
    isConvertedToInvoice: row.isConvertedToInvoice ?? false,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function serializeCollectionRows(rows: any[]) {
  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : row.updatedAt,
  }));
}
