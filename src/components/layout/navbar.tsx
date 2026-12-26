'use client';

import { useState } from 'react';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  Archive,
  CheckSquare,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquare,
  ReceiptText,
  Settings,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

import { cn } from '@/lib/utils';

const navigation = [
  { name: 'داشبورد', href: '/', icon: LayoutDashboard, exact: true },
  { name: 'سرنخ‌ها', href: '/leads', icon: Users, exact: true },
  { name: 'انبار سرنخ‌ها', href: '/leads/staged', icon: Archive, exact: true },
  { name: 'تسک‌ها', href: '/tasks', icon: CheckSquare, exact: true },
  { name: 'پیش‌فاکتورها', href: '/pre-invoices', icon: ReceiptText, exact: false },
  { name: 'قالب‌های پیام', href: '/templates', icon: MessageSquare, exact: true },
  { name: 'جستجوی Maps', href: '/leads/import', icon: MapPin, exact: false },
  { name: 'ابزارها', href: '/tools', icon: Wrench, exact: true },
  { name: 'تنظیمات', href: '/settings', icon: Settings, exact: true },
];

function isActiveItem(pathname: string, item: (typeof navigation)[number]) {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

function Brand({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="bg-primary flex h-7 w-7 items-center justify-center rounded-lg">
          <Sparkles className="text-primary-foreground h-3.5 w-3.5" />
        </div>
        <h1 className="text-sm font-bold">CRM سرنخ‌ها</h1>
      </div>
    );
  }
  return (
    <div className="border-b p-6 pb-8">
      <div className="mb-1 flex items-center gap-2">
        <div className="bg-primary flex h-8 w-8 items-center justify-center rounded-lg">
          <Sparkles className="text-primary-foreground h-4 w-4" />
        </div>
        <h1 className="text-lg font-bold">CRM سرنخ‌ها</h1>
      </div>
      <p className="text-muted-foreground text-xs">مدیریت فروش تلفنی</p>
    </div>
  );
}

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex-1 space-y-1 overflow-y-auto p-3">
      {navigation.map((item) => {
        const active = isActiveItem(pathname, item);
        return (
          <Link
            key={item.name}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
              active
                ? 'bg-primary/10 text-primary shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <item.icon
              className={cn(
                'h-5 w-5 transition-colors',
                active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
              )}
            />
            {item.name}
            {active && <span className="bg-primary ms-auto h-1.5 w-1.5 rounded-full" />}
          </Link>
        );
      })}
    </nav>
  );
}

function Footer() {
  return (
    <div className="border-t p-4">
      <div className="text-muted-foreground flex items-center justify-center gap-2 text-xs">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
        CRM v1.0
      </div>
    </div>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile topbar — in-flow, no overlap with page content */}
      <header className="bg-card flex items-center justify-between border-b px-4 py-3 lg:hidden">
        <Brand compact />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="باز کردن منو">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72! p-0 sm:max-w-xs" showCloseButton={false}>
            <SheetTitle className="sr-only">منوی ناوبری</SheetTitle>
            <SheetDescription className="sr-only">
              دسترسی به بخش‌های مختلف برنامه
            </SheetDescription>
            <div className="flex h-full flex-col">
              <Brand />
              <NavItems onNavigate={() => setOpen(false)} />
              <Footer />
            </div>
          </SheetContent>
        </Sheet>
      </header>

      {/* Desktop sidebar — always visible on lg+ */}
      <aside className="bg-card hidden w-64 flex-col border-l lg:flex">
        <Brand />
        <NavItems />
        <Footer />
      </aside>
    </>
  );
}