import { NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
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
