import { DEFAULT_COMPANIES, DEFAULT_UNITS } from '@/features/preinvoice/constants/defaults';
import { deduplicateUnits } from '@/features/preinvoice/repositories/unit-registry';
import {
  savedCompaniesSchema,
  savedInvoiceTemplatesSchema,
  savedInvoicesSchema,
  savedProductsSchema,
} from '@/features/preinvoice/schemas/invoice.schema';
import { importLegacyPreInvoiceData } from '@/features/preinvoice/server/database';
import { NextResponse } from 'next/server';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const unitsSchema = z
  .array(z.object({ id: z.string().min(1).max(80), value: z.string().trim().min(1).max(20) }))
  .max(500);
const migrationSchema = z.object({
  companies: savedCompaniesSchema.optional(),
  invoices: savedInvoicesSchema.optional(),
  products: savedProductsSchema.optional(),
  units: unitsSchema.optional(),
  templates: savedInvoiceTemplatesSchema.optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = migrationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'داده‌های قدیمی قابل انتقال نیستند.' },
        { status: 400 }
      );
    }

    const db = (await import('@/lib/prisma')).prisma;
    const [companyCount, unitCount] = await Promise.all([
      db.preInvoiceCompany.count(),
      db.preInvoiceUnit.count(),
    ]);
    const payload = {
      ...parsed.data,
      companies: parsed.data.companies?.length
        ? parsed.data.companies
        : companyCount === 0
          ? DEFAULT_COMPANIES
          : [],
      units: parsed.data.units?.length
        ? deduplicateUnits(parsed.data.units)
        : unitCount === 0
          ? DEFAULT_UNITS
          : [],
    };
    const counts = await importLegacyPreInvoiceData(payload);
    return NextResponse.json({ success: true, imported: counts });
  } catch (error) {
    console.error('POST /api/pre-invoices/migrate:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'انتقال داده‌های قبلی انجام نشد.' },
      { status: 500 }
    );
  }
}
