'use client';

import { CompaniesPage } from '@/features/preinvoice/companies/components/companies-page';
import { AppNavigation } from '@/features/preinvoice/components/app-navigation';
import { useUrlSyncedFilters } from '@/features/preinvoice/hooks/use-url-synced-filters';
import { InvoiceTemplatesPage } from '@/features/preinvoice/invoices/components/invoice-templates-page';
import { ProductsPage } from '@/features/preinvoice/units/components/products-page';
import { UnitsPage } from '@/features/preinvoice/units/components/units-page';
import { cn } from '@/lib/utils';
import { Bookmark, Building2, Package, Ruler } from 'lucide-react';
import { useEffect } from 'react';

const TABS = [
  {
    id: 'companies',
    label: 'شرکت‌ها',
    description: 'مدیریت فروشنده‌ها و خریدارها',
    icon: Building2,
  },
  { id: 'units', label: 'واحدها', description: 'مدیریت واحدهای قابل انتخاب در اقلام', icon: Ruler },
  {
    id: 'products',
    label: 'کاتالوگ کالاها',
    description: 'کالاها و خدمات ذخیره‌شده',
    icon: Package,
  },
  { id: 'templates', label: 'الگوها', description: 'الگوهای آماده پیش‌فاکتور', icon: Bookmark },
] as const;

export type MasterDataTab = (typeof TABS)[number]['id'];
const DEFAULT_FILTERS = { tab: 'companies' };

export function MasterDataPage({ initialTab }: { initialTab: MasterDataTab }) {
  const { filters, setFilter } = useUrlSyncedFilters(DEFAULT_FILTERS, '', { tab: initialTab });

  useEffect(() => {
    setFilter('tab', initialTab);
  }, [initialTab, setFilter]);

  const activeTab: MasterDataTab = TABS.some((tab) => tab.id === filters.tab)
    ? (filters.tab as MasterDataTab)
    : 'companies';

  return (
    <>
      <AppNavigation active="master-data" />
      <div className="mx-auto w-full max-w-[1400px] px-4 pt-4 sm:px-6 lg:px-7">
        <div
          role="tablist"
          aria-label="بخش‌های اطلاعات پایه"
          className="master-data-tabs app-panel grid grid-cols-2 gap-2 p-2 xl:grid-cols-4"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setFilter('tab', tab.id)}
                className={cn(
                  'flex min-h-14 min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 text-right transition-all duration-200 sm:px-4',
                  selected
                    ? 'bg-primary/10 text-primary shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-lg',
                    selected ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-500'
                  )}
                >
                  <Icon size={17} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-extrabold sm:text-sm">
                    {tab.label}
                  </span>
                  <span
                    className={cn(
                      'mt-1 hidden truncate text-[11px] sm:block',
                      selected ? 'text-primary/75' : 'text-muted-foreground'
                    )}
                  >
                    {tab.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div
        role="tabpanel"
        aria-label={
          activeTab === 'companies'
            ? 'مدیریت شرکت‌ها'
            : activeTab === 'units'
              ? 'مدیریت واحدها'
              : activeTab === 'products'
                ? 'کاتالوگ کالاها و خدمات'
                : 'مدیریت الگوهای پیش‌فاکتور'
        }
      >
        {activeTab === 'companies' ? (
          <CompaniesPage embedded />
        ) : activeTab === 'units' ? (
          <UnitsPage embedded />
        ) : activeTab === 'products' ? (
          <ProductsPage />
        ) : (
          <InvoiceTemplatesPage />
        )}
      </div>
    </>
  );
}
