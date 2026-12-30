'use client';

import ReactECharts from 'echarts-for-react';
import { TrendingUp } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

function monthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('/');
  const idx = Number(month) - 1;
  const name = JALALI_MONTHS[idx] ?? month;
  const yearFa = year.replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  return `${name} ${yearFa}`;
}

interface InvoiceSalesChartProps {
  monthly: Array<{ month: string; count: number; total: number }>;
}

export function InvoiceSalesChart({ monthly }: InvoiceSalesChartProps) {
  if (monthly.length === 0) return null;

  const labels = monthly.map((m) => monthLabel(m.month));
  const totals = monthly.map((m) => m.total);
  const counts = monthly.map((m) => m.count);

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      textStyle: { fontFamily: 'Vazirmatn, sans-serif', fontSize: 11 },
    },
    legend: {
      data: ['فروش (تومان)', 'تعداد فاکتور'],
      bottom: 0,
      textStyle: { fontFamily: 'Vazirmatn, sans-serif', fontSize: 10 },
    },
    grid: { left: '3%', right: '4%', bottom: '18%', top: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      data: labels,
      axisLabel: {
        fontFamily: 'Vazirmatn, sans-serif',
        fontSize: 10,
        rotate: labels.length > 6 ? 30 : 0,
        color: 'hsl(var(--muted-foreground))',
      },
    },
    yAxis: [
      {
        type: 'value',
        name: 'تومان',
        axisLabel: {
          fontFamily: 'Vazirmatn, sans-serif',
          fontSize: 10,
          formatter: (v: number) => v.toLocaleString('fa-IR'),
        },
      },
      {
        type: 'value',
        name: 'تعداد',
        axisLabel: { fontFamily: 'Vazirmatn, sans-serif', fontSize: 10 },
      },
    ],
    series: [
      {
        name: 'فروش (تومان)',
        type: 'bar',
        data: totals,
        itemStyle: { color: '#3b82f6', borderRadius: [4, 4, 0, 0] },
      },
      {
        name: 'تعداد فاکتور',
        type: 'line',
        yAxisIndex: 1,
        data: counts,
        itemStyle: { color: '#22c55e' },
        lineStyle: { width: 2 },
      },
    ],
  };

  return (
    <Card className="min-h-fit flex-1">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <TrendingUp className="h-4 w-4 text-green-500" />
          روند فروش ماهانه
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ReactECharts option={option} style={{ height: 320 }} />
      </CardContent>
    </Card>
  );
}
