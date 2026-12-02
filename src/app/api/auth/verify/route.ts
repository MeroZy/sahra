import { NextResponse, type NextRequest } from 'next/server';
import { isValidPersona } from '@/lib/constants';

interface AttemptRecord {
  count: number;
  lockedUntil: number;
}

const attemptStore = new Map<string, AttemptRecord>();
const MAX_ATTEMPTS = 3;
const LOCK_DURATION_MS = 5 * 60 * 1000;

function getClientKey(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return req.headers.get('x-real-ip') || 'local-client';
}

function normalizeDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '');
}

function isPasswordMatch(rawInput: string, configuredPassword: string): boolean {
  const trimmedInput = rawInput.trim();
  const trimmedTarget = configuredPassword.trim();

  if (!trimmedInput || !trimmedTarget) return false;
  if (trimmedInput === trimmedTarget) return true;

  const inputDigits = normalizeDigits(trimmedInput);
  const targetDigits = normalizeDigits(trimmedTarget);

  if (!inputDigits || !targetDigits) return false;
  if (inputDigits === targetDigits) return true;

  // Support DDMMYYYY, MMDDYYYY, YYYYMMDD, and short DDMM variations for date passwords
  const dateParts = trimmedTarget.split(/[/\-.]/).map((part) => normalizeDigits(part));
  if (dateParts.length >= 2) {
    const day = dateParts[0].padStart(2, '0');
    const month = dateParts[1].padStart(2, '0');
    const year = dateParts[2] || '';

    const candidates = new Set<string>([
      `${day}${month}`,
      `${month}${day}`,
      `${Number(day)}${Number(month)}`,
    ]);

    if (year.length === 4) {
      candidates.add(`${day}${month}${year}`);
      candidates.add(`${month}${day}${year}`);
      candidates.add(`${year}${month}${day}`);
    }

    if (candidates.has(inputDigits)) return true;
  }

  return false;
}

export async function POST(req: NextRequest) {
  const clientKey = getClientKey(req);
  const now = Date.now();
  const record = attemptStore.get(clientKey);

  if (record && record.lockedUntil > now) {
    const remainingSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return NextResponse.json(
      {
        ok: false,
        locked: true,
        remainingSeconds,
        error: `استنوا شوية.. تم قفل المحاولات لمدة ${Math.ceil(remainingSeconds / 60)} دقايق`,
      },
      { status: 429 }
    );
  }

  let body: { passcode?: string; persona?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'بيانات الدخول غير صالحة' }, { status: 400 });
  }

  const persona = body.persona;
  if (!isValidPersona(persona)) {
    return NextResponse.json(
      { ok: false, error: 'اختاروا الأول مين داخل (بسبس ولا لولو)' },
      { status: 400 }
    );
  }

  const configuredPassword = process.env.SITE_PASSWORD;
  if (!configuredPassword) {
    return NextResponse.json(
      { ok: false, error: 'إعدادات باسورد الموقع غير مكتملة على السيرفر' },
      { status: 500 }
    );
  }

  const matched = isPasswordMatch(String(body.passcode || ''), configuredPassword);
  if (!matched) {
    const nextCount = (record?.lockedUntil && record.lockedUntil <= now ? 0 : record?.count || 0) + 1;
    if (nextCount >= MAX_ATTEMPTS) {
      attemptStore.set(clientKey, {
        count: nextCount,
        lockedUntil: now + LOCK_DURATION_MS,
      });
      return NextResponse.json(
        {
          ok: false,
          locked: true,
          remainingSeconds: LOCK_DURATION_MS / 1000,
          error: 'غلط 3 مرات.. جربوا تاني بعد 5 دقايق',
        },
        { status: 429 }
      );
    }

    attemptStore.set(clientKey, { count: nextCount, lockedUntil: 0 });
    return NextResponse.json(
      {
        ok: false,
        attemptsLeft: MAX_ATTEMPTS - nextCount,
        error: 'الكود مش مظبوط.. ركزوا شوية وجربوا تاني',
      },
      { status: 401 }
    );
  }

  attemptStore.delete(clientKey);

  const response = NextResponse.json({ ok: true, persona });
  const cookieMaxAge = 60 * 60 * 24 * 30; // 30 days
  const cookieBase = {
    path: '/',
    maxAge: cookieMaxAge,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    httpOnly: false,
  };

  response.cookies.set('auth_session', 'true', cookieBase);
  response.cookies.set('persona', persona, cookieBase);

  return response;
}
