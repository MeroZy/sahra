import { NextResponse, type NextRequest } from 'next/server';
import { checkSlidingRateLimit, getClientIp } from '@/lib/rate-limit';
import { verifyToken } from '@/lib/session-token';

export interface CinemaSearchResult {
  id: string;
  title: string;
  type: 'anime' | 'series' | 'movie';
  poster: string | null;
  year: string | null;
  source: string;
}

export async function GET(req: NextRequest) {
  const sessionToken = req.cookies.get('auth_session')?.value;
  const session = await verifyToken(sessionToken, 'session');
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const ip = getClientIp(req);
  const limit = checkSlidingRateLimit(`cinema:${ip}`, 25, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'بحث كتير في نفس الدقيقة.. استنوا لحظة' },
      { status: 429 }
    );
  }

  const query = (req.nextUrl.searchParams.get('q')?.trim() || '').slice(0, 80);
  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const encoded = encodeURIComponent(query);

  const [jikanRes, tvmazeRes, kitsuRes] = await Promise.allSettled([
    fetch(`https://api.jikan.moe/v4/anime?q=${encoded}&limit=5`, {
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 3600 },
    }),
    fetch(`https://api.tvmaze.com/search/shows?q=${encoded}`, {
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 3600 },
    }),
    fetch(`https://kitsu.io/api/edge/anime?filter[text]=${encoded}&page[limit]=4`, {
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 3600 },
    }),
  ]);

  const results: CinemaSearchResult[] = [];
  const seenTitles = new Set<string>();

  if (jikanRes.status === 'fulfilled' && jikanRes.value.ok) {
    try {
      const json = (await jikanRes.value.json()) as {
        data?: Array<{
          mal_id: number;
          title: string;
          type?: string;
          year?: number;
          images?: { jpg?: { image_url?: string } };
        }>;
      };
      for (const item of json.data || []) {
        const key = item.title.toLowerCase();
        if (seenTitles.has(key)) continue;
        seenTitles.add(key);
        results.push({
          id: `jikan-${item.mal_id}`,
          title: item.title,
          type: item.type === 'Movie' ? 'movie' : 'anime',
          poster: item.images?.jpg?.image_url || null,
          year: item.year ? String(item.year) : null,
          source: 'Jikan',
        });
      }
    } catch {
      // Ignore parse errors
    }
  }

  if (tvmazeRes.status === 'fulfilled' && tvmazeRes.value.ok) {
    try {
      const json = (await tvmazeRes.value.json()) as Array<{
        show?: {
          id: number;
          name: string;
          premiered?: string;
          image?: { medium?: string; original?: string };
        };
      }>;
      for (const entry of (json || []).slice(0, 6)) {
        const show = entry.show;
        if (!show) continue;
        const key = show.name.toLowerCase();
        if (seenTitles.has(key)) continue;
        seenTitles.add(key);
        results.push({
          id: `tvmaze-${show.id}`,
          title: show.name,
          type: 'series',
          poster: show.image?.medium || show.image?.original || null,
          year: show.premiered ? show.premiered.slice(0, 4) : null,
          source: 'TVMaze',
        });
      }
    } catch {
      // Ignore parse errors
    }
  }

  if (kitsuRes.status === 'fulfilled' && kitsuRes.value.ok) {
    try {
      const json = (await kitsuRes.value.json()) as {
        data?: Array<{
          id: string;
          attributes?: {
            canonicalTitle?: string;
            subtype?: string;
            startDate?: string;
            posterImage?: { medium?: string; small?: string };
          };
        }>;
      };
      for (const item of json.data || []) {
        const title = item.attributes?.canonicalTitle;
        if (!title) continue;
        const key = title.toLowerCase();
        if (seenTitles.has(key)) continue;
        seenTitles.add(key);
        results.push({
          id: `kitsu-${item.id}`,
          title,
          type: item.attributes?.subtype === 'movie' ? 'movie' : 'anime',
          poster:
            item.attributes?.posterImage?.medium ||
            item.attributes?.posterImage?.small ||
            null,
          year: item.attributes?.startDate
            ? item.attributes.startDate.slice(0, 4)
            : null,
          source: 'Kitsu',
        });
      }
    } catch {
      // Ignore parse errors
    }
  }

  return NextResponse.json({ results: results.slice(0, 12) });
}
