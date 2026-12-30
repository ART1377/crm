'use client';

import { Users } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface TopBuyersCardProps {
  buyers: Array<{ name: string; count: number; total: number }>;
}

export function TopBuyersCard({ buyers }: TopBuyersCardProps) {
  if (buyers.length === 0) return null;

  return (
    <Card className="min-h-fit flex-1">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Users className="h-4 w-4 text-blue-500" />
          برترین خریداران
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">خریدار</TableHead>
              <TableHead className="text-center">تعداد فاکتور</TableHead>
              <TableHead className="text-end">جمع فروش (تومان)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {buyers.map((buyer) => (
              <TableRow key={buyer.name}>
                <TableCell className="max-w-60 truncate font-medium" title={buyer.name}>
                  {buyer.name}
                </TableCell>
                <TableCell className="text-center tabular-nums">
                  {buyer.count.toLocaleString('fa-IR')}
                </TableCell>
                <TableCell className="text-end tabular-nums">
                  {buyer.total.toLocaleString('fa-IR', { maximumFractionDigits: 0 })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
