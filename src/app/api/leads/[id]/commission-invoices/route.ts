import { commissionInvoiceInputSchema } from '@/features/leads/schemas/commission-invoices-schemas';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const db = prisma;
type Context = { params: Promise<{ id: string }> };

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

function asDecimal(value: number) {
  return new Prisma.Decimal(String(value));
}

function calculateRatesFromAmounts(
  amountBeforeVat: number,
  totalCommissionAmount: number,
  companyCommissionAmount: number
) {
  const base = asDecimal(amountBeforeVat);
  const totalAmount = asDecimal(totalCommissionAmount);
  const companyAmount = asDecimal(companyCommissionAmount);
  const toRate = (amount: Prisma.Decimal) =>
    amount.mul(100).div(base).toDecimalPlaces(4, Prisma.Decimal.ROUND_HALF_UP);
  const totalRate = toRate(totalAmount);
  const companyRate = toRate(companyAmount);
  return { totalRate, companyRate, ourRate: totalRate.minus(companyRate) };
}

export async function GET(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const lead = await db.lead.findUnique({ where: { id }, select: { id: true, status: true } });
    if (!lead) return NextResponse.json({ error: 'سرنخ پیدا نشد.' }, { status: 404 });
    if (lead.status !== 'CUSTOMER')
      return NextResponse.json(
        { error: 'ثبت فاکتور کمیسیونی فقط برای سرنخ‌های مشتری فعال است.' },
        { status: 403 }
      );
    const rows = await db.commissionInvoice.findMany({
      where: { leadId: id },
      orderBy: [{ invoiceDate: 'desc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json(rows.map(serialize));
  } catch (error) {
    console.error('GET commission invoices:', error);
    return NextResponse.json({ error: 'دریافت فاکتورهای کمیسیونی انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const [lead, body] = await Promise.all([db.lead.findUnique({ where: { id } }), request.json()]);
    if (!lead) return NextResponse.json({ error: 'سرنخ پیدا نشد.' }, { status: 404 });
    if (lead.status !== 'CUSTOMER')
      return NextResponse.json(
        { error: 'برای ثبت فاکتور، وضعیت سرنخ باید «مشتری» باشد.' },
        { status: 403 }
      );
    const parsed = commissionInvoiceInputSchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'اطلاعات فاکتور معتبر نیست.' },
        { status: 400 }
      );
    const input = parsed.data;
    const rates = calculateRatesFromAmounts(
      input.amountBeforeVat,
      input.totalCommissionAmount,
      input.companyCommissionAmount
    );
    const row = await db.commissionInvoice.create({
      data: {
        leadId: id,
        leadBusinessName: lead.businessName,
        performingCompany: input.performingCompany,
        clientCompany: input.clientCompany,
        invoiceDate: input.invoiceDate,
        currency: input.currency,
        amountBeforeVat: asDecimal(input.amountBeforeVat),
        amountAfterVat: asDecimal(input.amountAfterVat),
        totalCommissionPercent: rates.totalRate,
        companyCommissionPercent: rates.companyRate,
        ourCommissionPercent: rates.ourRate,
        totalCommissionAmount: asDecimal(input.totalCommissionAmount),
        companyCommissionAmount: asDecimal(input.companyCommissionAmount),
        ourCommissionAmount: asDecimal(input.ourCommissionAmount),
        notes: input.notes || null,
      },
    });
    return NextResponse.json(serialize(row), { status: 201 });
  } catch (error) {
    console.error('POST commission invoice:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ثبت فاکتور انجام نشد.' },
      { status: 400 }
    );
  }
}
