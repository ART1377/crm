'use client';

import { Coins, Percent, Trophy } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ProfitStatsCardsProps {
  totalProfit: number;
  totalCount: number;
  avgProfit: number;
  currency: 'TOMAN' | 'RIAL';
  mixedCurrencies: boolean;
}

const fmt = (n: number) => n.toLocaleString('fa-IR', { maximumFractionDigits: 0 });

export function ProfitStatsCards(props: ProfitStatsCardsProps) {
  const { totalProfit, totalCount, avgProfit, currency, mixedCurrencies } = props;
  const currencyLabel = currency === 'TOMAN' ? 'تومان' : 'ریال';

  const cards = [
    {
      title: 'جمع سود ما',
      value: fmt(totalProfit),
      subtitle: currencyLabel,
      icon: Coins,
      color: 'text-emerald-500',
    },
    {
      title: 'تعداد فاکتورهای کمیسیونی',
      value: fmt(totalCount),
      subtitle: 'ثبت‌شده',
      icon: Trophy,
      color: 'text-blue-500',
    },
    {
      title: 'میانگین سود هر فاکتور',
      value: fmt(avgProfit),
      subtitle: currencyLabel,
      icon: Percent,
      color: 'text-purple-500',
    },
  ];

  return (
    <>
      {mixedCurrencies && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          ⚠️ فاکتورهای کمیسیونی با ارزهای مختلف (تومان/ریال) ثبت شده‌اند؛ جمع ساده‌ی اعداد ممکن است
          دقیق نباشد.
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
    </>
  );
}
