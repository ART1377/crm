'use client';

import Link from 'next/link';

import { Receipt } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { useInvoiceAnalytics } from '../hooks/use-invoice-analytics';
import { InvoiceSalesChart } from './invoice-sales-chart';
import { InvoiceStatsCards } from './invoice-stats-cards';
import { ProfitByLeadCard } from './profit-by-lead-card';
import { ProfitStatsCards } from './profit-stats-cards';
import { TopBuyersCard } from './top-buyers-card';
import { TopProfitableInvoicesCard } from './top-profitable-invoices-card';

export function InvoiceOverview() {
  const { data, isLoading } = useInvoiceAnalytics();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="min-h-fit flex-1">
            <CardContent className="space-y-2 p-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!data) return null;

  const hasInvoices = data.totalCount > 0;
  const hasCommissions = data.commissionCount > 0;

  if (!hasInvoices && !hasCommissions) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-10 text-center">
          <div className="bg-muted flex h-14 w-14 items-center justify-center rounded-full">
            <Receipt className="text-muted-foreground h-7 w-7" />
          </div>
          <h3 className="mt-3 text-base font-bold">هنوز فاکتوری ثبت نشده است</h3>
          <p className="text-muted-foreground mt-2 max-w-md text-sm leading-relaxed">
            پیش‌فاکتورهای ذخیره‌شده را در صفحه «پیش‌فاکتورهای ذخیره‌شده» علامت «فاکتور شده» بزنید تا
            آمار فروش آن‌ها در این بخش نمایش داده شود.
          </p>
          <Button asChild size="sm" className="mt-4">
            <Link href="/pre-invoices/invoices">رفتن به آرشیو پیش‌فاکتورها</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {hasInvoices && (
        <>
          <InvoiceStatsCards
            totalCount={data.totalCount}
            totalSales={data.totalSales}
            totalTax={data.totalTax}
            avgInvoice={data.avgInvoice}
          />
          <InvoiceSalesChart monthly={data.monthly} />
          <TopBuyersCard buyers={data.topBuyers} />
        </>
      )}

      {hasCommissions && (
        <>
          <ProfitStatsCards
            totalProfit={data.totalProfit}
            totalCount={data.commissionCount}
            avgProfit={data.avgProfit}
            currency={data.currency}
            mixedCurrencies={data.mixedCurrencies}
          />
          <ProfitByLeadCard leads={data.profitByLead} currency={data.currency} />
          <TopProfitableInvoicesCard invoices={data.topProfitableInvoices} />
        </>
      )}
    </>
  );
}
