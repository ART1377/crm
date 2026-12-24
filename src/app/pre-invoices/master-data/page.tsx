import { MasterDataPage } from '@/features/preinvoice/master-data/components/master-data-page';

type MasterDataRouteProps = {
  searchParams: Promise<{ tab?: string | string[] }>;
};

export default async function PreInvoicesMasterDataPage({ searchParams }: MasterDataRouteProps) {
  const params = await searchParams;
  const validTabs = ['companies', 'units', 'products', 'templates'] as const;
  type InitialTab = (typeof validTabs)[number];
  const initialTab: InitialTab =
    typeof params.tab === 'string' && (validTabs as readonly string[]).includes(params.tab)
      ? (params.tab as InitialTab)
      : 'companies';
  return <MasterDataPage initialTab={initialTab} />;
}
