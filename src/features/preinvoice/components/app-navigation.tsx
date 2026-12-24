import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Building2, FilePlus2, Files } from 'lucide-react';
import Link from 'next/link';

interface AppNavigationProps {
  active: 'create' | 'invoices' | 'master-data';
}

const NAV_ITEMS = [
  { id: 'create', href: '/pre-invoices', label: 'صدور پیش‌فاکتور', icon: FilePlus2 },
  { id: 'invoices', href: '/pre-invoices/invoices', label: 'پیش‌فاکتورهای ذخیره‌شده', icon: Files },
  { id: 'master-data', href: '/pre-invoices/master-data', label: 'اطلاعات پایه', icon: Building2 },
] as const;

/** Secondary navigation inside the CRM module; the CRM sidebar remains the primary navigation. */
export function AppNavigation({ active }: AppNavigationProps) {
  return (
    <nav
      aria-label="بخش‌های پیش‌فاکتور"
      className="mx-auto flex w-full max-w-[1400px] items-center gap-1 overflow-x-auto border-b px-4 py-2 sm:px-6 lg:px-7"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const selected = item.id === active;
        return (
          <Button
            key={item.id}
            asChild
            size="sm"
            variant={selected ? 'secondary' : 'ghost'}
            className={cn(
              'h-8 shrink-0 gap-2 rounded-lg px-3 text-xs',
              selected && 'text-primary font-semibold shadow-none'
            )}
          >
            <Link href={item.href} aria-current={selected ? 'page' : undefined}>
              <Icon className="size-3.5" />
              {item.label}
            </Link>
          </Button>
        );
      })}
    </nav>
  );
}
