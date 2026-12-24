import { searchStuffIds } from '@/features/preinvoice/server/stuff-id/search';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 20;

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const query = (url.searchParams.get('q') ?? '').trim();
  const forceFresh = url.searchParams.get('fresh') === '1';

  if (query.length < 2) {
    return Response.json(
      { error: 'برای جست‌وجو حداقل دو نویسه وارد کن.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  if (query.length > 100) {
    return Response.json(
      { error: 'عبارت جست‌وجو بیش از حد طولانی است.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  try {
    const payload = await searchStuffIds(query, { forceFresh });
    return Response.json(payload, {
      status: 200,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return Response.json(
      { error: 'جست‌وجوی شناسه کالا با خطا روبه‌رو شد. دوباره تلاش کن.' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
