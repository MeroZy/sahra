'use client';

import { isValidPersona, type PersonaId } from '@/lib/constants';

const STORAGE_AUTH_KEY = 'sahra_auth_session';
const STORAGE_PERSONA_KEY = 'sahra_persona';

export function safeGetStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in Safari Private Mode / in-app browsers
  }
}

export function safeRemoveStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export function safeGetCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${name}=`));
    return match ? decodeURIComponent(match.split('=')[1] || '') : null;
  } catch {
    return null;
  }
}

export function safeSetCookie(name: string, value: string, maxAgeDays = 30): void {
  if (typeof document === 'undefined') return;
  try {
    const maxAge = maxAgeDays * 24 * 60 * 60;
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
  } catch {
    // Ignore
  }
}

export function safeClearCookie(name: string): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
  } catch {
    // Ignore
  }
}

export function persistClientAuth(persona: PersonaId): void {
  safeSetStorage(STORAGE_AUTH_KEY, 'true');
  safeSetStorage(STORAGE_PERSONA_KEY, persona);
  safeSetCookie('auth_session', 'true');
  safeSetCookie('persona', persona);
}

export function clearClientAuth(): void {
  safeRemoveStorage(STORAGE_AUTH_KEY);
  safeRemoveStorage(STORAGE_PERSONA_KEY);
  safeClearCookie('auth_session');
  safeClearCookie('persona');
}

export function readClientPersona(): PersonaId | null {
  const fromCookie = safeGetCookie('persona');
  if (isValidPersona(fromCookie)) return fromCookie;
  const fromStorage = safeGetStorage(STORAGE_PERSONA_KEY);
  if (isValidPersona(fromStorage)) return fromStorage;
  return null;
}

export function hasStoredClientSession(): PersonaId | null {
  const authed =
    safeGetStorage(STORAGE_AUTH_KEY) === 'true' ||
    safeGetCookie('auth_session') === 'true';
  if (!authed) return null;
  const persona = readClientPersona();
  return persona;
}
