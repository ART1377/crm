import { savedInvoiceSchema } from '@/features/preinvoice/schemas/invoice.schema';
import {
  deletePreInvoice,
  getPreInvoiceById,
  toSavedInvoice,
  updatePreInvoiceConversionStatus,
  upsertPreInvoice,
} from '@/features/preinvoice/server/database';
import { NextResponse } from 'next/server';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const row = await getPreInvoiceById(id);
    if (!row) return NextResponse.json({ error: 'پیش‌فاکتور پیدا نشد.' }, { status: 404 });
    return NextResponse.json(toSavedInvoice(row));
  } catch (error) {
    console.error('GET /api/pre-invoices/[id]:', error);
    return NextResponse.json({ error: 'دریافت پیش‌فاکتور انجام نشد.' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = savedInvoiceSchema
      .extend({ leadId: z.string().max(80).nullable().optional() })
      .safeParse({ ...body, id });
    if (!parsed.success)
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'اطلاعات پیش‌فاکتور معتبر نیست.' },
        { status: 400 }
      );
    const row = await upsertPreInvoice(parsed.data);
    return NextResponse.json(toSavedInvoice(row));
  } catch (error) {
    console.error('PUT /api/pre-invoices/[id]:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ویرایش پیش‌فاکتور انجام نشد.' },
      { status: 400 }
    );
  }
}


export async function PATCH(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = z.object({ isConvertedToInvoice: z.boolean() }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'وضعیت تبدیل پیش‌فاکتور معتبر نیست.' }, { status: 400 });
    }
    const row = await updatePreInvoiceConversionStatus(id, parsed.data.isConvertedToInvoice);
    return NextResponse.json(toSavedInvoice(row));
  } catch (error) {
    console.error('PATCH /api/pre-invoices/[id]:', error);
    return NextResponse.json({ error: 'تغییر وضعیت پیش‌فاکتور انجام نشد.' }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    await deletePreInvoice(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/pre-invoices/[id]:', error);
    return NextResponse.json({ error: 'حذف پیش‌فاکتور انجام نشد.' }, { status: 400 });
  }
}
