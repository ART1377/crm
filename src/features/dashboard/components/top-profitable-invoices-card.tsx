'use client';

import { Trophy } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface TopProfitableInvoice {
  id: string;
  leadId: string | null;
  leadName: string;
  clientCompany: string;
  performingCompany: string;
  invoiceDate: string;
  currency: 'TOMAN' | 'RIAL';
  ourCommissionAmount: number;
  ourCommissionPercent: number;
}

interface TopProfitableInvoicesCardProps {
  invoices: TopProfitableInvoice[];
}

export function TopProfitableInvoicesCard({ invoices }: TopProfitableInvoicesCardProps) {
  if (invoices.length === 0) return null;

  return (
    <Card className="min-h-fit flex-1">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Trophy className="h-4 w-4 text-amber-500" />
          برترین فاکتورها بر اساس سود ما
        </CardTitle>
        <p className="text-muted-foreground text-[10px]">
          رتبه‌بندی بر اساس مبلغ سود ما (ourCommissionAmount)
        </p>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10 text-center">#</TableHead>
              <TableHead className="text-start">سرنخ</TableHead>
              <TableHead className="text-center">تاریخ</TableHead>
              <TableHead className="text-center">درصد</TableHead>
              <TableHead className="text-end">سود ما</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((inv, idx) => {
              const companySubtitle =
                inv.clientCompany &&
                inv.performingCompany &&
                inv.clientCompany !== inv.performingCompany
                  ? `${inv.performingCompany} → ${inv.clientCompany}`
                  : inv.clientCompany || inv.performingCompany || '—';

              return (
                <TableRow key={inv.id}>
                  <TableCell className="text-center">
                    {idx === 0 ? (
                      <Trophy className="mx-auto h-4 w-4 text-amber-500" />
                    ) : (
                      <span className="text-muted-foreground text-xs font-bold">
                        {(idx + 1).toLocaleString('fa-IR')}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium" title={inv.leadName}>
                        {inv.leadName}
                      </p>
                      <p
                        className="text-muted-foreground truncate text-[11px]"
                        title={companySubtitle}
                      >
                        {companySubtitle}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="text-center text-xs tabular-nums">
                    {inv.invoiceDate || '—'}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="secondary" className="text-[10px]">
                      {inv.ourCommissionPercent.toLocaleString('fa-IR')}٪
                    </Badge>
                  </TableCell>
                  <TableCell className="text-end font-bold whitespace-nowrap text-emerald-600 tabular-nums">
                    {inv.ourCommissionAmount.toLocaleString('fa-IR', {
                      maximumFractionDigits: 0,
                    })}
                    <span className="text-muted-foreground mr-1 text-[10px] font-normal">
                      {inv.currency === 'TOMAN' ? 'تومان' : 'ریال'}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
