import { NextResponse, type NextRequest } from 'next/server';
import { isValidPersona } from '@/lib/constants';
import { checkSlidingRateLimit, getClientIp } from '@/lib/rate-limit';
import { signToken, verifyToken } from '@/lib/session-token';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const burst = checkSlidingRateLimit(`persona:${ip}`, 15, 60_000);
  if (!burst.allowed) {
    return NextResponse.json(
      { ok: false, error: 'طلبات كتير.. استنوا شوية' },
      { status: 429 }
    );
  }

  const gateToken = req.cookies.get('sahra_gate')?.value;
  const verifiedGate = await verifyToken(gateToken, 'gate');
  if (!verifiedGate) {
    return NextResponse.json(
      { ok: false, error: 'لازم تكتبوا الباسورد صح الأول' },
      { status: 401 }
    );
  }

  let body: { persona?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'بيانات غير صالحة' }, { status: 400 });
  }

  if (!isValidPersona(body.persona)) {
    return NextResponse.json(
      { ok: false, error: 'اختاروا بسبس أو لولو' },
      { status: 400 }
    );
  }

  const cookieMaxAge = 60 * 60 * 24 * 30;
  const sessionToken = await signToken({
    scope: 'session',
    persona: body.persona,
    exp: Date.now() + cookieMaxAge * 1000,
  });

  const response = NextResponse.json({
    ok: true,
    persona: body.persona,
    sessionToken,
  });

  const cookieBase = {
    path: '/',
    maxAge: cookieMaxAge,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    httpOnly: false,
  };

  response.cookies.set('auth_session', sessionToken, cookieBase);
  response.cookies.set('persona', body.persona, cookieBase);
  response.cookies.set('sahra_gate', '', { path: '/', maxAge: 0 });

  return response;
}
