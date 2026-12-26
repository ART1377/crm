'use client';

import Link from 'next/link';

import { Button } from '@/features/preinvoice/components/ui/button';
import { Bookmark, FilePlus2 } from 'lucide-react';

export function PageHeaderBlock() {
  return (
    <div className="page-header mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        <p className="page-eyebrow mb-2 flex items-center gap-2">
          <Bookmark size={14} /> الگوهای آماده
        </p>
        <h1 className="page-title">الگوهای پیش‌فاکتور</h1>
        <p className="page-description mt-2 max-w-2xl">
          الگوها از روی پیش‌فاکتورهای فعلی ذخیره می‌شوند. از صفحه صدور می‌توانی یک الگو را برای
          پیش‌فاکتور جدید اعمال کنی.
        </p>
      </div>
      <Button asChild size="lg">
        <Link href="/pre-invoices">
          <FilePlus2 size={16} /> ساخت پیش‌فاکتور از الگو
        </Link>
      </Button>
    </div>
  );
}
