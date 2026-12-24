import type {
  StuffIdProvider,
  StuffIdProviderStatus,
  StuffIdSearchResponse,
  StuffIdSearchResult,
  StuffIdSourceMatch,
} from '@/features/preinvoice/types/stuff-id';

const PROVIDER_LABELS: Record<StuffIdProvider, string> = {
  kariyahesab: 'کاریا حساب',
  thdorsan: 'تدوین‌حساب (تادورسان)',
  tadvinhesab: 'تدوین حساب',
};

const KARIYAHESAB_API = 'https://stuffid.kariyahesab.com/api/search';
const THDORSAN_PAGE = 'https://thdorsan.com/دریافت-شناسه-کالا-و-خدمات-سامانه-مودیان';
const THDORSAN_API = 'https://thdorsan.com/Stuff';
const TADVINHESAB_API = 'https://tadvinhesab.com/api/stuffid/';

interface ProviderOutcome {
  provider: StuffIdProvider;
  items: StuffIdSourceMatch[];
  status: StuffIdProviderStatus;
}

interface CachedSearch {
  expiresAt: number;
  value: StuffIdSearchResponse;
}

const SEARCH_CACHE_TTL = 3 * 60 * 1000;
const searchCache = new Map<string, CachedSearch>();

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function asBoolean(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (value === 1 || value === '1' || value === 'true') return true;
  if (value === 0 || value === '0' || value === 'false') return false;
  return null;
}

function parseVat(value: unknown): number | null {
  const text = asString(value)
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  if (!text) return null;
  const parsed = Number(text.replace(/[^\d.\-]/g, ''));
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100 ? parsed : null;
}

function normalizeQueryDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .trim();
}

function makeSourceMatch(
  provider: StuffIdProvider,
  input: {
    code: unknown;
    title: unknown;
    kind?: unknown;
    type?: unknown;
    vatRate?: unknown;
    taxable?: unknown;
    expired?: unknown;
    superseded?: unknown;
  }
): StuffIdSourceMatch | null {
  const code = asString(input.code).replace(/\s/g, '');
  const title = asString(input.title);
  if (!/^\d{8,16}$/.test(code) || !title) return null;

  const kind = asString(input.kind);
  const type = asString(input.type);
  const vatRate = parseVat(input.vatRate);
  const taxable = asString(input.taxable);
  const expired = asBoolean(input.expired);
  const superseded = asBoolean(input.superseded);

  return {
    code,
    provider,
    providerLabel: PROVIDER_LABELS[provider],
    title,
    kind,
    type,
    vatRate,
    taxable,
    expired,
    superseded,
  };
}

function getArray(record: UnknownRecord, key: string): unknown[] {
  const value = record[key];
  return Array.isArray(value) ? value : [];
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`پاسخ سرویس JSON معتبر نبود (HTTP ${response.status}).`);
  }
}

async function searchKariya(query: string): Promise<ProviderOutcome> {
  const url = new URL(KARIYAHESAB_API);
  url.searchParams.set('q', query);
  url.searchParams.set('mode', 'all');
  url.searchParams.set('limit', '30');
  url.searchParams.set('offset', '0');

  const response = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
    signal: AbortSignal.timeout(11000),
    headers: {
      Accept: 'application/json',
      'User-Agent': 'PreInvoiceStudio/1.0 (product-code lookup)',
      Referer: 'https://kariyahesab.com/stuffid-tax-gov',
    },
  });

  if (!response.ok) throw new Error(`سرویس کاریا حساب پاسخ HTTP ${response.status} داد.`);
  const payload = asRecord(await readJson(response));
  if (!payload || payload.ok === false) throw new Error('پاسخ سرویس کاریا حساب معتبر نبود.');

  const items = getArray(payload, 'items')
    .map((value) => asRecord(value))
    .filter((value): value is UnknownRecord => Boolean(value))
    .map((value) =>
      makeSourceMatch('kariyahesab', {
        code: value.code,
        title: value.title,
        kind: value.kind,
        type: value.type,
        vatRate: value.vat,
        taxable: value.taxable,
        expired: value.expired,
        superseded: value.superseded,
      })
    )
    .filter((value): value is StuffIdSourceMatch => Boolean(value));

  return {
    provider: 'kariyahesab',
    items,
    status: {
      provider: 'kariyahesab',
      providerLabel: PROVIDER_LABELS.kariyahesab,
      status: items.length ? 'success' : 'empty',
      resultCount: items.length,
      message: items.length ? `${items.length} نتیجه` : 'نتیجه‌ای پیدا نشد',
    },
  };
}

function extractCsrfToken(html: string): string {
  const meta = html.match(
    /<meta\s+[^>]*name=["']csrf-token["'][^>]*content=["']([^"']+)["'][^>]*>/i
  );
  if (meta?.[1]) return meta[1];

  const inputTags = html.match(/<input\b[^>]*>/gi) ?? [];
  for (const tag of inputTags) {
    if (!/\bname=["']_token["']/i.test(tag)) continue;
    const value = tag.match(/\bvalue=["']([^"']+)["']/i)?.[1];
    if (value) return value;
  }
  return '';
}

function getResponseCookies(response: Response): string {
  const headersWithCookies = response.headers as Headers & { getSetCookie?: () => string[] };
  const setCookies = headersWithCookies.getSetCookie?.() ?? [];
  return setCookies
    .map((cookie) => cookie.split(';', 1)[0]?.trim() ?? '')
    .filter(Boolean)
    .join('; ');
}

async function searchThdorsan(query: string): Promise<ProviderOutcome> {
  const pageUrl = new URL(THDORSAN_PAGE);
  pageUrl.searchParams.set('keyword', query);

  const providerSignal = AbortSignal.timeout(15000);
  const pageResponse = await fetch(pageUrl, {
    method: 'GET',
    cache: 'no-store',
    redirect: 'follow',
    signal: providerSignal,
    headers: {
      Accept: 'text/html,application/xhtml+xml',
      'User-Agent': 'Mozilla/5.0 (compatible; PreInvoiceStudio/1.0)',
    },
  });
  if (!pageResponse.ok) throw new Error(`صفحه تدوین‌حساب پاسخ HTTP ${pageResponse.status} داد.`);

  const html = await pageResponse.text();
  const csrfToken = extractCsrfToken(html);
  if (!csrfToken) throw new Error('توکن فرم جست‌وجوی تدوین‌حساب از صفحه دریافت نشد.');

  const body = new URLSearchParams({ _token: csrfToken, keyword: query, vat: '' });
  const cookies = getResponseCookies(pageResponse);
  const headers: Record<string, string> = {
    Accept: 'application/json, text/javascript, */*; q=0.01',
    'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
    Origin: 'https://thdorsan.com',
    Referer: pageUrl.toString(),
    'User-Agent': 'Mozilla/5.0 (compatible; PreInvoiceStudio/1.0)',
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (cookies) headers.Cookie = cookies;

  const response = await fetch(THDORSAN_API, {
    method: 'POST',
    cache: 'no-store',
    redirect: 'follow',
    signal: providerSignal,
    headers,
    body,
  });
  if (!response.ok) throw new Error(`جست‌وجوی تدوین‌حساب پاسخ HTTP ${response.status} داد.`);
  const payload = asRecord(await readJson(response));
  if (!payload) throw new Error('ساختار پاسخ تدوین‌حساب معتبر نبود.');

  const items = getArray(payload, 'data')
    .map((value) => asRecord(value))
    .filter((value): value is UnknownRecord => Boolean(value))
    .map((value) =>
      makeSourceMatch('thdorsan', {
        code: value.id,
        title: value.description,
        kind: value.type,
        type: value.type,
        vatRate: value.vat,
        expired: value.expired,
        superseded: value.superseded,
      })
    )
    .filter((value): value is StuffIdSourceMatch => Boolean(value));

  return {
    provider: 'thdorsan',
    items,
    status: {
      provider: 'thdorsan',
      providerLabel: PROVIDER_LABELS.thdorsan,
      status: items.length ? 'success' : 'empty',
      resultCount: items.length,
      message: items.length ? `${items.length} نتیجه` : 'نتیجه‌ای پیدا نشد',
    },
  };
}

async function searchTadvinhesab(query: string): Promise<ProviderOutcome> {
  const response = await fetch(TADVINHESAB_API, {
    method: 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(11000),
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Origin: 'https://tadvinhesab.com',
      Referer: 'https://tadvinhesab.com/stuffid/',
      'User-Agent': 'Mozilla/5.0 (compatible; PreInvoiceStudio/1.0)',
    },
    body: JSON.stringify({ searchText: query, vateRate: '', type: '', pageSize: 20 }),
  });

  if (!response.ok) throw new Error(`سرویس تدوین‌حساب پاسخ HTTP ${response.status} داد.`);
  const payload = asRecord(await readJson(response));
  if (!payload) throw new Error('ساختار پاسخ سرویس تدوین‌حساب معتبر نبود.');

  const items = getArray(payload, 'items')
    .map((value) => asRecord(value))
    .filter((value): value is UnknownRecord => Boolean(value))
    .map((value) =>
      makeSourceMatch('tadvinhesab', {
        code: value.stuffID,
        title: value.descript,
        kind: value.typeStuffid,
        type: value.typeStuffid,
        vatRate: value.vatRate,
      })
    )
    .filter((value): value is StuffIdSourceMatch => Boolean(value));

  return {
    provider: 'tadvinhesab',
    items,
    status: {
      provider: 'tadvinhesab',
      providerLabel: PROVIDER_LABELS.tadvinhesab,
      status: items.length ? 'success' : 'empty',
      resultCount: items.length,
      message: items.length ? `${items.length} نتیجه` : 'نتیجه‌ای پیدا نشد',
    },
  };
}

function normalizeTitle(value: string): string {
  return value
    .replace(/[\u200c\u200f\u200e\u0640]/g, '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('fa-IR');
}

function mergeResults(items: StuffIdSourceMatch[]): StuffIdSearchResult[] {
  const grouped = new Map<string, StuffIdSourceMatch[]>();
  for (const item of items) {
    const key = item.code;
    const group = grouped.get(key) ?? [];
    group.push(item);
    grouped.set(key, group);
  }

  const providerPriority: StuffIdProvider[] = ['kariyahesab', 'thdorsan', 'tadvinhesab'];
  return [...grouped.entries()]
    .map(([code, sources]) => {
      const sortedSources = [...sources].sort(
        (a, b) => providerPriority.indexOf(a.provider) - providerPriority.indexOf(b.provider)
      );
      const distinctTitles = new Set(sources.map((source) => normalizeTitle(source.title)));
      const distinctVat = new Set(
        sources.flatMap((source) => (source.vatRate === null ? [] : [source.vatRate]))
      );
      const preferred = sortedSources[0];
      return {
        code,
        title: preferred?.title ?? '',
        kind: preferred?.kind ?? '',
        type: preferred?.type ?? '',
        sources: sortedSources,
        hasVatConflict: distinctVat.size > 1,
        hasTitleConflict: distinctTitles.size > 1,
        isExpired: sources.some((source) => source.expired === true),
        isSuperseded: sources.some((source) => source.superseded === true),
      } satisfies StuffIdSearchResult;
    })
    .sort((a, b) => {
      if (a.isExpired !== b.isExpired) return a.isExpired ? 1 : -1;
      if (a.isSuperseded !== b.isSuperseded) return a.isSuperseded ? 1 : -1;
      return a.title.localeCompare(b.title, 'fa');
    })
    .slice(0, 60);
}

async function runProvider(provider: StuffIdProvider, query: string): Promise<ProviderOutcome> {
  const search = {
    kariyahesab: searchKariya,
    thdorsan: searchThdorsan,
    tadvinhesab: searchTadvinhesab,
  }[provider];

  try {
    return await search(query);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'ارتباط با منبع برقرار نشد.';
    return {
      provider,
      items: [],
      status: {
        provider,
        providerLabel: PROVIDER_LABELS[provider],
        status: 'error',
        resultCount: 0,
        message,
      },
    };
  }
}

export async function searchStuffIds(
  rawQuery: string,
  options: { forceFresh?: boolean } = {}
): Promise<StuffIdSearchResponse> {
  const query = normalizeQueryDigits(rawQuery).slice(0, 100);
  const cacheKey = normalizeTitle(query);
  const cached = searchCache.get(cacheKey);
  if (!options.forceFresh && cached && cached.expiresAt > Date.now()) return cached.value;
  if (cached) searchCache.delete(cacheKey);

  const providers: StuffIdProvider[] = ['kariyahesab', 'thdorsan', 'tadvinhesab'];
  const outcomes = await Promise.all(providers.map((provider) => runProvider(provider, query)));
  const allItems = outcomes.flatMap((outcome) => outcome.items);
  const results = mergeResults(allItems);
  const successfulProviders = outcomes.filter(
    (outcome) => outcome.status.status !== 'error'
  ).length;
  const warning =
    'این نتایج از سه سرویس واسط گردآوری شده‌اند؛ مرجع رسمی شناسه‌ها سامانه stuffid.tax.gov.ir است. نرخ مالیات بین منابع ممکن است متفاوت باشد و نرخ مالیات پیش‌فاکتور با انتخاب شناسه خودکار تغییر نمی‌کند.';

  const value: StuffIdSearchResponse = {
    query,
    results,
    providers: outcomes.map((outcome) => outcome.status),
    warning:
      successfulProviders === 0
        ? 'در حال حاضر هر سه منبع پاسخ‌گو نیستند. اتصال اینترنت و دسترسی سرویس‌ها را بررسی کن. ' +
          warning
        : warning,
  };

  if (successfulProviders > 0) {
    if (searchCache.size >= 150) {
      const oldestKey = searchCache.keys().next().value;
      if (oldestKey) searchCache.delete(oldestKey);
    }
    searchCache.set(cacheKey, { expiresAt: Date.now() + SEARCH_CACHE_TTL, value });
  }
  return value;
}
