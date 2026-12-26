'use client';

import { Ruler, Search } from 'lucide-react';
import Link from 'next/link';

import { Input } from '@/components/ui/input';

interface PickerChromeProps {
  search: string;
  onSearchChange: (value: string) => void;
  onSubmitCustom: () => void;
  onNavigate: () => void;
}

export function PickerChrome(props: PickerChromeProps) {
  const { search, onSearchChange, onSubmitCustom, onNavigate } = props;

  return (
    <>
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2" />
        <Input
          autoFocus
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && search.trim()) {
              e.preventDefault();
              onSubmitCustom();
            }
          }}
          placeholder="جست‌وجوی واحد..."
          aria-label="جست‌وجوی واحد کالا"
          autoComplete="off"
          dir="rtl"
          className="h-8 pr-8 text-sm"
        />
      </div>

      <div className="border-border/70 flex items-center justify-between gap-2 border-b px-1 pb-2">
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold">
          <Ruler className="size-3.5" /> واحدها
        </span>
        <Link
          href="/pre-invoices/master-data?tab=units"
          onClick={onNavigate}
          className="text-primary hover:bg-primary/10 shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold transition"
        >
          مدیریت واحدها
        </Link>
      </div>
    </>
  );
}
