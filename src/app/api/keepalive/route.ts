import { NextResponse, type NextRequest } from 'next/server';
import { checkSlidingRateLimit, getClientIp } from '@/lib/rate-limit';
import { getSupabaseServerClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const isVercelCron = Boolean(req.headers.get('x-vercel-cron'));
  if (!isVercelCron) {
    const ip = getClientIp(req);
    const limit = checkSlidingRateLimit(`keepalive:${ip}`, 6, 60_000);
    if (!limit.allowed) {
      return NextResponse.json({ ok: false, error: 'Too many requests' }, { status: 429 });
    }
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      configured: false,
      timestamp: new Date().toISOString(),
    });
  }

  const { error } = await supabase.from('bucket_list').select('id').limit(1);
  if (error) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: error.message,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    configured: true,
    timestamp: new Date().toISOString(),
  });
}
