'use client';

import { TrendingUp } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ProfitByLeadCardProps {
  leads: Array<{ leadId: string | null; displayName: string; count: number; profit: number }>;
  currency: 'TOMAN' | 'RIAL';
}

export function ProfitByLeadCard({ leads, currency }: ProfitByLeadCardProps) {
  if (leads.length === 0) return null;

  const currencyLabel = currency === 'TOMAN' ? 'تومان' : 'ریال';

  return (
    <Card className="min-h-fit flex-1">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <TrendingUp className="h-4 w-4 text-emerald-500" />
          برترین سرنخ‌ها بر اساس سود ما
        </CardTitle>
        <p className="text-muted-foreground text-[10px]">
          گروه‌بندی بر اساس سرنخ مرتبط (شخص تماس - نام کسب‌وکار)
        </p>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10 text-center">رتبه</TableHead>
              <TableHead className="text-start">سرنخ</TableHead>
              <TableHead className="text-center">تعداد فاکتور</TableHead>
              <TableHead className="text-end">جمع سود ما ({currencyLabel})</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leads.map((lead, idx) => (
              <TableRow key={lead.leadId ?? lead.displayName}>
                <TableCell className="text-center">
                  <span className="bg-muted text-muted-foreground inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold">
                    {(idx + 1).toLocaleString('fa-IR')}
                  </span>
                </TableCell>
                <TableCell className="max-w-80 truncate font-medium" title={lead.displayName}>
                  {lead.displayName}
                </TableCell>
                <TableCell className="text-center tabular-nums">
                  {lead.count.toLocaleString('fa-IR')}
                </TableCell>
                <TableCell className="text-end font-bold text-emerald-600 tabular-nums">
                  {lead.profit.toLocaleString('fa-IR', { maximumFractionDigits: 0 })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
