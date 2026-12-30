import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // ─── Pre-invoice converted stats ─────────────────────────────────────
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
    const totalSales = invoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);
    const totalTax = invoices.reduce((sum, inv) => sum + Number(inv.taxAmount), 0);
    const avgInvoice = totalCount > 0 ? Math.round(totalSales / totalCount) : 0;

    const monthlyMap = new Map<string, { month: string; count: number; total: number }>();
    for (const inv of invoices) {
      const monthKey = inv.issueDate.slice(0, 7);
      if (!/^\d{4}\/\d{2}$/.test(monthKey)) continue;
      const existing = monthlyMap.get(monthKey) ?? { month: monthKey, count: 0, total: 0 };
      existing.count += 1;
      existing.total += Number(inv.totalAmount);
      monthlyMap.set(monthKey, existing);
    }
    const monthly = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));

    const buyerMap = new Map<string, { name: string; count: number; total: number }>();
    for (const inv of invoices) {
      const name = inv.customerName.trim() || 'نامشخص';
      const existing = buyerMap.get(name) ?? { name, count: 0, total: 0 };
      existing.count += 1;
      existing.total += Number(inv.totalAmount);
      buyerMap.set(name, existing);
    }
    const topBuyers = Array.from(buyerMap.values())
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

    // Format: "person - businessName" (or just businessName if no contact person).
    const leadDisplayName = (c: (typeof commissions)[number]): string => {
      const person = c.lead?.contactPerson?.trim() || '';
      const business = c.lead?.businessName?.trim() || c.leadBusinessName?.trim() || '';
      if (person && business) return `${person} - ${business}`;
      return business || person || c.clientCompany?.trim() || 'نامشخص';
    };

    const totalProfit = commissions.reduce((s, c) => s + Number(c.ourCommissionAmount), 0);
    const avgProfit = commissions.length > 0 ? Math.round(totalProfit / commissions.length) : 0;
    const distinctCurrencies = new Set(commissions.map((c) => c.currency));
    const mixedCurrencies = distinctCurrencies.size > 1;
    const currency: 'TOMAN' | 'RIAL' = mixedCurrencies
      ? 'TOMAN'
      : ((Array.from(distinctCurrencies)[0] as 'TOMAN' | 'RIAL' | undefined) ?? 'TOMAN');

    // Group by lead (leadId when available, else fall back to stored business name).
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
      existing.profit += Number(c.ourCommissionAmount);
      profitByLeadMap.set(key, existing);
    }
    const profitByLead = Array.from(profitByLeadMap.values())
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 5);

    const topProfitableInvoices = [...commissions]
      .sort((a, b) => Number(b.ourCommissionAmount) - Number(a.ourCommissionAmount))
      .slice(0, 5)
      .map((c) => ({
        id: c.id,
        leadId: c.leadId,
        leadName: leadDisplayName(c),
        clientCompany: c.clientCompany,
        performingCompany: c.performingCompany,
        invoiceDate: c.invoiceDate,
        currency: c.currency,
        ourCommissionAmount: Number(c.ourCommissionAmount),
        ourCommissionPercent: Number(c.ourCommissionPercent),
      }));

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
      currency,
      mixedCurrencies,
      profitByLead,
      topProfitableInvoices,
    });
  } catch (error) {
    console.error('GET /api/pre-invoices/analytics error:', error);
    return NextResponse.json({ error: 'خطا در دریافت آمار فاکتورها' }, { status: 500 });
  }
}
