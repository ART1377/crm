import {
  savedCompaniesSchema,
  savedInvoiceTemplatesSchema,
  savedProductsSchema,
} from '@/features/preinvoice/schemas/invoice.schema';
import {
  replaceCompanies,
  replaceProducts,
  replaceTemplates,
  replaceUnits,
} from '@/features/preinvoice/server/database';
import { NextResponse } from 'next/server';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const unitsSchema = z
  .array(z.object({ id: z.string().min(1).max(80), value: z.string().trim().min(1).max(20) }))
  .max(500);

type Context = { params: Promise<{ collection: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { collection } = await params;
    const db = (await import('@/lib/prisma')).prisma;
    const data = {
      companies: () =>
        db.preInvoiceCompany
          .findMany({ orderBy: { updatedAt: 'desc' } })
          .then((rows: any[]) =>
            rows.map((row) => ({ id: row.id, role: row.role, details: row.details }))
          ),
      products: () =>
        db.preInvoiceProduct
          .findMany({ orderBy: { updatedAt: 'desc' } })
          .then((rows: any[]) =>
            rows.map((row) => ({
              ...row,
              createdAt: row.createdAt.toISOString(),
              updatedAt: row.updatedAt.toISOString(),
            }))
          ),
      units: () =>
        db.preInvoiceUnit
          .findMany({ orderBy: { value: 'asc' } })
          .then((rows: any[]) => rows.map((row) => ({ id: row.id, value: row.value }))),
      templates: () =>
        db.preInvoiceTemplate
          .findMany({ orderBy: { updatedAt: 'desc' } })
          .then((rows: any[]) =>
            rows.map((row) => ({
              ...row,
              createdAt: row.createdAt.toISOString(),
              updatedAt: row.updatedAt.toISOString(),
            }))
          ),
    } as Record<string, () => Promise<unknown>>;
    if (!data[collection])
      return NextResponse.json({ error: 'مجموعه داده شناخته نشد.' }, { status: 404 });
    return NextResponse.json(await data[collection]());
  } catch (error) {
    console.error('GET /api/pre-invoices/data:', error);
    return NextResponse.json({ error: 'دریافت اطلاعات پایه انجام نشد.' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: Context) {
  try {
    const { collection } = await params;
    const body = await request.json();
    const items = body?.items;
    if (!Array.isArray(items))
      return NextResponse.json({ error: 'فهرست اطلاعات ارسال نشده است.' }, { status: 400 });

    let rows: unknown;
    if (collection === 'companies') {
      const parsed = savedCompaniesSchema.safeParse(items);
      if (!parsed.success)
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      rows = await replaceCompanies(parsed.data);
    } else if (collection === 'products') {
      const parsed = savedProductsSchema.safeParse(items);
      if (!parsed.success)
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      rows = await replaceProducts(parsed.data);
    } else if (collection === 'units') {
      const parsed = unitsSchema.safeParse(items);
      if (!parsed.success)
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      rows = await replaceUnits(parsed.data);
    } else if (collection === 'templates') {
      const parsed = savedInvoiceTemplatesSchema.safeParse(items);
      if (!parsed.success)
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      rows = await replaceTemplates(parsed.data);
    } else {
      return NextResponse.json({ error: 'مجموعه داده شناخته نشد.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, count: items.length, rows });
  } catch (error) {
    console.error('PUT /api/pre-invoices/data:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ذخیره اطلاعات پایه انجام نشد.' },
      { status: 400 }
    );
  }
}
