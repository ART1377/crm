'use client';

import { Calculator, Receipt, TrendingUp, Wallet } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface InvoiceStatsCardsProps {
  totalCount: number;
  totalSales: number;
  totalTax: number;
  avgInvoice: number;
}

const fmt = (n: number) => n.toLocaleString('fa-IR', { maximumFractionDigits: 0 });

export function InvoiceStatsCards(props: InvoiceStatsCardsProps) {
  const { totalCount, totalSales, totalTax, avgInvoice } = props;

  const cards = [
    {
      title: 'تعداد فاکتورها',
      value: fmt(totalCount),
      subtitle: 'تبدیل‌شده به فاکتور',
      icon: Receipt,
      color: 'text-blue-500',
    },
    {
      title: 'جمع فروش',
      value: fmt(totalSales),
      subtitle: 'تومان',
      icon: Wallet,
      color: 'text-green-500',
    },
    {
      title: 'جمع مالیات',
      value: fmt(totalTax),
      subtitle: 'تومان',
      icon: Calculator,
      color: 'text-amber-500',
    },
    {
      title: 'میانگین هر فاکتور',
      value: fmt(avgInvoice),
      subtitle: 'تومان',
      icon: TrendingUp,
      color: 'text-purple-500',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.title} className="min-h-fit flex-1">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <Icon className={`h-4 w-4 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold break-all tabular-nums" title={card.value}>
                {card.value}
              </div>
              <p className="text-muted-foreground text-xs">{card.subtitle}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
