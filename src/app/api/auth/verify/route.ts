import { NextResponse, type NextRequest } from 'next/server';
import { isFlexibleDatePasscodeMatch } from '@/lib/date-passcode';
import {
  checkSlidingRateLimit,
  clearAuthFailures,
  getAuthLockStatus,
  getClientIp,
  recordAuthFailure,
} from '@/lib/rate-limit';
import { signToken } from '@/lib/session-token';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  const burst = checkSlidingRateLimit(`verify:${ip}`, 15, 60_000);
  if (!burst.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `طلبات كتير في وقت قصير.. استنوا ${burst.retryAfterSec} ثانية`,
      },
      { status: 429 }
    );
  }

  const lock = getAuthLockStatus(ip);
  if (lock.locked) {
    return NextResponse.json(
      {
        ok: false,
        locked: true,
        remainingSeconds: lock.remainingSeconds,
        error: `استنوا شوية.. تم قفل المحاولات لمدة ${Math.ceil(lock.remainingSeconds / 60)} دقايق`,
      },
      { status: 429 }
    );
  }

  let body: { passcode?: unknown } = {};
  try {
    const raw = await req.text();
    if (raw.length > 512) {
      return NextResponse.json({ ok: false, error: 'الطلب غير صالح' }, { status: 400 });
    }
    body = JSON.parse(raw) as { passcode?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: 'بيانات الدخول غير صالحة' }, { status: 400 });
  }

  const configuredPassword = process.env.SITE_PASSWORD;
  if (!configuredPassword) {
    return NextResponse.json(
      { ok: false, error: 'إعدادات باسورد الموقع غير مكتملة على السيرفر' },
      { status: 500 }
    );
  }

  const passcodeInput = typeof body.passcode === 'string' ? body.passcode : '';
  const matched = isFlexibleDatePasscodeMatch(passcodeInput, configuredPassword);

  // Small constant delay on failed check to deter timing/brute force
  if (!matched) {
    await new Promise((r) => setTimeout(r, 250));
    const result = recordAuthFailure(ip);
    if (result.locked) {
      return NextResponse.json(
        {
          ok: false,
          locked: true,
          remainingSeconds: result.remainingSeconds,
          error: `محاولات غلط كتير.. القفل هيفك بعد ${Math.ceil(result.remainingSeconds / 60)} دقايق`,
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        attemptsLeft: result.attemptsLeft,
        error: `الكود مش مظبوط.. باقي ${result.attemptsLeft} محاولات`,
      },
      { status: 401 }
    );
  }

  clearAuthFailures(ip);

  const gateToken = await signToken({
    scope: 'gate',
    exp: Date.now() + 10 * 60 * 1000, // 10 minutes to select persona
  });

  const response = NextResponse.json({ ok: true, step: 'choose-persona' });
  response.cookies.set('sahra_gate', gateToken, {
    path: '/',
    maxAge: 60 * 10,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
  });

  return response;
}
