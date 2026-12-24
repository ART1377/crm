import { commissionInvoiceInputSchema } from '@/features/leads/schemas/commission-invoices-schemas';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const db = prisma;
type Context = { params: Promise<{ id: string }> };
const decimal = (value: number) => new Prisma.Decimal(String(value));

function serialize(row: any) {
  return {
    ...row,
    notes: row.notes ?? '',
    amountBeforeVat: row.amountBeforeVat.toString(),
    amountAfterVat: row.amountAfterVat.toString(),
    totalCommissionPercent: Number(row.totalCommissionPercent),
    companyCommissionPercent: Number(row.companyCommissionPercent),
    ourCommissionPercent: Number(row.ourCommissionPercent),
    totalCommissionAmount: row.totalCommissionAmount.toString(),
    companyCommissionAmount: row.companyCommissionAmount.toString(),
    ourCommissionAmount: row.ourCommissionAmount.toString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const [existing, body] = await Promise.all([
      db.commissionInvoice.findUnique({
        where: { id },
        include: { lead: { select: { status: true, businessName: true } } },
      }),
      request.json(),
    ]);
    if (!existing) return NextResponse.json({ error: 'فاکتور پیدا نشد.' }, { status: 404 });
    if (existing.lead && existing.lead.status !== 'CUSTOMER')
      return NextResponse.json({ error: 'سرنخ مرتبط دیگر در وضعیت مشتری نیست.' }, { status: 409 });
    const parsed = commissionInvoiceInputSchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'اطلاعات فاکتور معتبر نیست.' },
        { status: 400 }
      );
    const input = parsed.data;
    const base = decimal(input.amountBeforeVat);
    const totalCommissionAmount = decimal(input.totalCommissionAmount);
    const companyCommissionAmount = decimal(input.companyCommissionAmount);
    const ourCommissionAmount = decimal(input.ourCommissionAmount);
    const toRate = (amount: Prisma.Decimal) =>
      amount.mul(100).div(base).toDecimalPlaces(4, Prisma.Decimal.ROUND_HALF_UP);
    const totalRate = toRate(totalCommissionAmount);
    const companyRate = toRate(companyCommissionAmount);
    const ourRate = totalRate.minus(companyRate);
    const row = await db.commissionInvoice.update({
      where: { id },
      data: {
        performingCompany: input.performingCompany,
        clientCompany: input.clientCompany,
        invoiceDate: input.invoiceDate,
        currency: input.currency,
        amountBeforeVat: base,
        amountAfterVat: decimal(input.amountAfterVat),
        totalCommissionPercent: totalRate,
        companyCommissionPercent: companyRate,
        ourCommissionPercent: ourRate,
        totalCommissionAmount,
        companyCommissionAmount,
        ourCommissionAmount,
        notes: input.notes || null,
      },
    });
    return NextResponse.json(serialize(row));
  } catch (error) {
    console.error('PATCH commission invoice:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ویرایش فاکتور انجام نشد.' },
      { status: 400 }
    );
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const existing = await db.commissionInvoice.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return NextResponse.json({ error: 'فاکتور پیدا نشد.' }, { status: 404 });
    await db.commissionInvoice.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE commission invoice:', error);
    return NextResponse.json({ error: 'حذف فاکتور انجام نشد.' }, { status: 400 });
  }
}
