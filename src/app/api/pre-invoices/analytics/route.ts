import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const RIAL_TO_TOMAN = 10;
const rialToToman = (rial: number) => Math.round(rial / RIAL_TO_TOMAN);
const commissionToToman = (amount: number, currency: 'TOMAN' | 'RIAL') =>
  currency === 'RIAL' ? rialToToman(amount) : Math.round(amount);

export async function GET() {
  try {
    // ─── Pre-invoice converted stats (stored in Rial → convert to Toman) ──
    const invoices = await prisma.preInvoice.findMany({
      where: { isConvertedToInvoice: true },
      select: {
        id: true,
        customerName: true,
        issueDate: true,
        taxAmount: true,
        totalAmount: true,
      },
    });

    const totalCount = invoices.length;
    const totalSalesRial = invoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);
    const totalTaxRial = invoices.reduce((sum, inv) => sum + Number(inv.taxAmount), 0);
    const totalSales = rialToToman(totalSalesRial);
    const totalTax = rialToToman(totalTaxRial);
    const avgInvoice = totalCount > 0 ? Math.round(totalSalesRial / totalCount / RIAL_TO_TOMAN) : 0;

    // Monthly — accumulate in Rial, convert at output
    const monthlyMap = new Map<string, { month: string; count: number; totalRial: number }>();
    for (const inv of invoices) {
      const monthKey = inv.issueDate.slice(0, 7);
      if (!/^\d{4}\/\d{2}$/.test(monthKey)) continue;
      const existing = monthlyMap.get(monthKey) ?? { month: monthKey, count: 0, totalRial: 0 };
      existing.count += 1;
      existing.totalRial += Number(inv.totalAmount);
      monthlyMap.set(monthKey, existing);
    }
    const monthly = Array.from(monthlyMap.values())
      .map((m) => ({ month: m.month, count: m.count, total: rialToToman(m.totalRial) }))
      .sort((a, b) => a.month.localeCompare(b.month));

    // Top buyers — accumulate in Rial, convert at output
    const buyerMap = new Map<string, { name: string; count: number; totalRial: number }>();
    for (const inv of invoices) {
      const name = inv.customerName.trim() || 'نامشخص';
      const existing = buyerMap.get(name) ?? { name, count: 0, totalRial: 0 };
      existing.count += 1;
      existing.totalRial += Number(inv.totalAmount);
      buyerMap.set(name, existing);
    }
    const topBuyers = Array.from(buyerMap.values())
      .map((b) => ({ name: b.name, count: b.count, total: rialToToman(b.totalRial) }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    // ─── Commission invoice stats (our profit) ──────────────────────────
    const commissions = await prisma.commissionInvoice.findMany({
      select: {
        id: true,
        leadId: true,
        leadBusinessName: true,
        performingCompany: true,
        clientCompany: true,
        invoiceDate: true,
        currency: true,
        ourCommissionAmount: true,
        ourCommissionPercent: true,
        lead: {
          select: {
            businessName: true,
            contactPerson: true,
          },
        },
      },
    });

    const leadDisplayName = (c: (typeof commissions)[number]): string => {
      const person = c.lead?.contactPerson?.trim() || '';
      const business = c.lead?.businessName?.trim() || c.leadBusinessName?.trim() || '';
      if (person && business) return `${person} - ${business}`;
      return business || person || c.clientCompany?.trim() || 'نامشخص';
    };

    const totalProfit = commissions.reduce(
      (s, c) =>
        s + commissionToToman(Number(c.ourCommissionAmount), c.currency as 'TOMAN' | 'RIAL'),
      0
    );
    const avgProfit = commissions.length > 0 ? Math.round(totalProfit / commissions.length) : 0;

    // Group by lead, summing converted Toman amounts
    const profitByLeadMap = new Map<
      string,
      { leadId: string | null; displayName: string; count: number; profit: number }
    >();
    for (const c of commissions) {
      const key = c.leadId ?? `name:${c.leadBusinessName || c.clientCompany || 'نامشخص'}`;
      const displayName = leadDisplayName(c);
      const existing = profitByLeadMap.get(key) ?? {
        leadId: c.leadId,
        displayName,
        count: 0,
        profit: 0,
      };
      existing.count += 1;
      existing.profit += commissionToToman(
        Number(c.ourCommissionAmount),
        c.currency as 'TOMAN' | 'RIAL'
      );
      profitByLeadMap.set(key, existing);
    }
    const profitByLead = Array.from(profitByLeadMap.values())
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 5);

    // Top profitable invoices — convert to Toman, then sort
    const topProfitableInvoices = commissions
      .map((c) => ({
        id: c.id,
        leadId: c.leadId,
        leadName: leadDisplayName(c),
        clientCompany: c.clientCompany,
        performingCompany: c.performingCompany,
        invoiceDate: c.invoiceDate,
        currency: 'TOMAN' as const,
        ourCommissionAmount: commissionToToman(
          Number(c.ourCommissionAmount),
          c.currency as 'TOMAN' | 'RIAL'
        ),
        ourCommissionPercent: Number(c.ourCommissionPercent),
      }))
      .sort((a, b) => b.ourCommissionAmount - a.ourCommissionAmount)
      .slice(0, 5);

    return NextResponse.json({
      totalCount,
      totalSales,
      totalTax,
      avgInvoice,
      monthly,
      topBuyers,
      commissionCount: commissions.length,
      totalProfit,
      avgProfit,
      currency: 'TOMAN' as const,
      mixedCurrencies: false,
      profitByLead,
      topProfitableInvoices,
    });
  } catch (error) {
    console.error('GET /api/pre-invoices/analytics error:', error);
    return NextResponse.json({ error: 'خطا در دریافت آمار فاکتورها' }, { status: 500 });
  }
}
