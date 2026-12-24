import { savedInvoiceSchema } from '@/features/preinvoice/schemas/invoice.schema';
import {
  listPreInvoices,
  toSavedInvoice,
  upsertPreInvoice,
} from '@/features/preinvoice/server/database';
import { NextResponse } from 'next/server';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const leadId = new URL(request.url).searchParams.get('leadId') ?? undefined;
    const rows = await listPreInvoices(leadId);
    return NextResponse.json(rows.map(toSavedInvoice));
  } catch (error) {
    console.error('GET /api/pre-invoices:', error);
    return NextResponse.json({ error: 'دریافت پیش‌فاکتورها انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = savedInvoiceSchema
      .extend({ leadId: z.string().max(80).nullable().optional() })
      .safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'اطلاعات پیش‌فاکتور معتبر نیست.' },
        { status: 400 }
      );
    }
    const row = await upsertPreInvoice(parsed.data);
    return NextResponse.json(toSavedInvoice(row), { status: 201 });
  } catch (error) {
    console.error('POST /api/pre-invoices:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ذخیره پیش‌فاکتور انجام نشد.' },
      { status: 400 }
    );
  }
}
