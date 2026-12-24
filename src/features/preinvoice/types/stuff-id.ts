export type StuffIdProvider = 'kariyahesab' | 'thdorsan' | 'tadvinhesab';

export interface StuffIdSourceMatch {
  code: string;
  provider: StuffIdProvider;
  providerLabel: string;
  title: string;
  kind: string;
  type: string;
  vatRate: number | null;
  taxable: string;
  expired: boolean | null;
  superseded: boolean | null;
}

export interface StuffIdSearchResult {
  code: string;
  title: string;
  kind: string;
  type: string;
  sources: StuffIdSourceMatch[];
  hasVatConflict: boolean;
  hasTitleConflict: boolean;
  isExpired: boolean;
  isSuperseded: boolean;
}

export interface StuffIdProviderStatus {
  provider: StuffIdProvider;
  providerLabel: string;
  status: 'success' | 'empty' | 'error';
  resultCount: number;
  message: string;
}

export interface StuffIdSearchResponse {
  query: string;
  results: StuffIdSearchResult[];
  providers: StuffIdProviderStatus[];
  warning: string;
}
