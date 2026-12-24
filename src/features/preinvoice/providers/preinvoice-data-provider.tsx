'use client';

import { Button } from '@/components/ui/button';
import { LoaderCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const MIGRATION_KEY = 'preinvoice-studio:database-migrated:v1';
const STORAGE_KEYS = {
  companies: 'preinvoice-studio:companies:v1',
  invoices: 'preinvoice-studio:invoices:v1',
  products: 'preinvoice-studio:products:v1',
  units: 'preinvoice-studio:units:v1',
  templates: 'preinvoice-studio:invoice-templates:v1',
} as const;

type BootstrapState = { ready: boolean; error: string | null; retry: () => void };
const BootstrapContext = createContext<BootstrapState>({
  ready: false,
  error: null,
  retry: () => undefined,
});

function readLegacy(key: string): unknown[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn(`Legacy pre-invoice data could not be read from ${key}`, error);
    return [];
  }
}

export function PreInvoiceDataProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    const bootstrap = async () => {
      try {
        if (window.localStorage.getItem(MIGRATION_KEY) !== '1') {
          const payload = Object.fromEntries(
            Object.entries(STORAGE_KEYS).map(([field, key]) => [field, readLegacy(key)])
          );
          const response = await fetch('/api/pre-invoices/migrate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok)
            throw new Error(result.error || 'انتقال پیش‌فاکتورهای ذخیره‌شده انجام نشد.');
          // Mark only after the server confirms the transaction; local backups are retained.
          window.localStorage.setItem(MIGRATION_KEY, '1');
        }
        if (!cancelled) {
          setError(null);
          setReady(true);
        }
      } catch (bootstrapError) {
        if (!cancelled)
          setError(
            bootstrapError instanceof Error
              ? bootstrapError.message
              : 'آماده‌سازی اطلاعات پیش‌فاکتور انجام نشد.'
          );
      }
    };
    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const value = useMemo(() => ({ ready, error, retry }), [ready, error, retry]);
  return (
    <BootstrapContext.Provider value={value}>
      {ready ? (
        children
      ) : (
        <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-6 text-center">
          {error ? (
            <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <ShieldCheck size={22} />
            </span>
          ) : (
            <LoaderCircle className="text-primary mb-4 size-8 animate-spin" />
          )}
          <h2 className="text-base font-bold">
            {error ? 'اتصال اطلاعات پیش‌فاکتور برقرار نشد' : 'در حال آماده‌سازی اطلاعات پیش‌فاکتور'}
          </h2>
          <p className="text-muted-foreground mt-2 text-sm leading-7">
            {error || 'اطلاعات ذخیره‌شده‌ی قبلی در حال انتقال امن به پایگاه‌داده هستند.'}
          </p>
          {error ? (
            <Button className="mt-5" onClick={retry}>
              <RefreshCw size={15} /> تلاش دوباره
            </Button>
          ) : null}
        </div>
      )}
    </BootstrapContext.Provider>
  );
}

export function usePreInvoiceDataReady() {
  return useContext(BootstrapContext).ready;
}
