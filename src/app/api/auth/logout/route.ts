import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set('auth_session', '', { path: '/', maxAge: 0 });
  response.cookies.set('sahra_gate', '', { path: '/', maxAge: 0 });
  response.cookies.set('persona', '', { path: '/', maxAge: 0 });
  return response;
}
