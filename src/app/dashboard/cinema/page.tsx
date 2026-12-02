'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Film,
  Heart,
  Loader2,
  Plus,
  Quote,
  Search,
  Star,
  Trash2,
  Tv,
  Sparkles,
} from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { readClientPersona } from '@/lib/client-auth';
import { useCommunityCollection } from '@/hooks/useCommunityCollection';
import { triggerHeartBurstFromElement } from '@/lib/romantic-effects';
import { SectionSkeleton } from '@/components/ui/SectionSkeleton';
import type { CinemaSearchResult } from '@/app/api/cinema/search/route';

interface WatchedMediaItem {
  id: string;
  title: string;
  type: 'movie' | 'series' | 'anime';
  poster: string | null;
  watched_date: string | null;
  rating_p1: number | null;
  rating_p2: number | null;
  quote: string | null;
  note: string | null;
  status: 'watchlist' | 'watched';
  added_by: string | null;
  created_at?: string;
}

const TYPE_LABELS: Record<WatchedMediaItem['type'], string> = {
  movie: 'فيلم',
  series: 'مسلسل',
  anime: 'أنمي',
};

export default function CinemaPage() {
  const [persona, setPersona] = useState<PersonaId>('p1');
  const [activeTab, setActiveTab] = useState<'watchlist' | 'watched'>('watchlist');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<CinemaSearchResult[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [mediaType, setMediaType] = useState<'movie' | 'series' | 'anime'>('movie');
  const [poster, setPoster] = useState('');
  const [note, setNote] = useState('');
  const [quote, setQuote] = useState('');
  const [formFeedback, setFormFeedback] = useState<string | null>(null);

  useEffect(() => {
    const stored = readClientPersona();
    if (stored) setPersona(stored);
  }, []);

  const {
    items,
    loading,
    configured,
    insertItem,
    updateItem,
    deleteItem,
  } = useCommunityCollection<WatchedMediaItem>('watched_media');

  const filteredItems = items.filter((item) =>
    activeTab === 'watchlist' ? item.status !== 'watched' : item.status === 'watched'
  );

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim().length < 2) return;
    setSearching(true);
    try {
      const res = await fetch(
        `/api/cinema/search?q=${encodeURIComponent(searchQuery.trim())}`
      );
      const data = await res.json();
      setSearchResults(data.results || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }

  function pickSearchResult(result: CinemaSearchResult) {
    setTitle(result.title);
    setMediaType(result.type);
    setPoster(result.poster || '');
    setShowAddForm(true);
    setSearchResults([]);
    setFormFeedback(null);
  }

  async function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setFormFeedback('اكتبوا اسم الفيلم أو الأنمي الأول');
      return;
    }

    const res = await insertItem({
      title: title.trim(),
      type: mediaType,
      poster: poster.trim() || null,
      watched_date:
        activeTab === 'watched' ? new Date().toISOString().slice(0, 10) : null,
      rating_p1: null,
      rating_p2: null,
      quote: quote.trim() || null,
      note: note.trim() || null,
      status: activeTab,
      added_by: persona,
    });

    if (res.error) {
      setFormFeedback(res.error);
      return;
    }

    setTitle('');
    setPoster('');
    setNote('');
    setQuote('');
    setShowAddForm(false);
    setFormFeedback(null);
  }

  async function toggleStatus(
    item: WatchedMediaItem,
    e: React.MouseEvent<HTMLButtonElement>
  ) {
    const nextStatus = item.status === 'watched' ? 'watchlist' : 'watched';
    if (nextStatus === 'watched') {
      triggerHeartBurstFromElement(e.currentTarget, 10);
    }
    await updateItem(item.id, {
      status: nextStatus,
      watched_date:
        nextStatus === 'watched'
          ? item.watched_date || new Date().toISOString().slice(0, 10)
          : null,
    });
  }

  async function setRating(item: WatchedMediaItem, score: number) {
    const patch =
      persona === 'p1' ? { rating_p1: score } : { rating_p2: score };
    await updateItem(item.id, patch);
  }

  return (
    <SectionSkeleton
      section="cinema"
      title="سهرتنا قدام الشاشة"
      subtitle="دوروا على أفلام أو أنمي أو مسلسلات وسجلوا تقييم بسبس ولولو سوا."
      icon={Film}
      accent="rose"
    >
      <div className="space-y-5">
        {/* Controls & Live Search */}
        <div className="lounge-surface rounded-3xl p-5 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Tabs */}
            <div className="inline-flex w-fit items-center gap-1 rounded-full border border-roseGold-400/20 bg-espresso-950/75 p-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('watchlist')}
                className={`flex items-center gap-1.5 rounded-full px-4 py-2 font-semibold transition-all ${
                  activeTab === 'watchlist'
                    ? 'bg-gradient-to-l from-roseGold-400/25 to-velvetGold-400/15 text-cream-100 border border-roseGold-400/30'
                    : 'text-cream-400 hover:text-cream-100'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>هنتفرج عليه</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('watched')}
                className={`flex items-center gap-1.5 rounded-full px-4 py-2 font-semibold transition-all ${
                  activeTab === 'watched'
                    ? 'bg-gradient-to-l from-roseGold-400/25 to-velvetGold-400/15 text-cream-100 border border-roseGold-400/30'
                    : 'text-cream-400 hover:text-cream-100'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>اتفرجنا عليه</span>
              </button>
            </div>

            {/* Search + Manual Add */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <form onSubmit={(e) => void handleSearch(e)} className="flex gap-2">
                <div className="relative flex-1 sm:w-64">
                  <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cream-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث عن فيلم، مسلسل، أو أنمي..."
                    className="w-full rounded-full border border-roseGold-400/20 bg-espresso-950/80 py-2 pr-9 pl-3 text-xs text-cream-100 placeholder:text-cream-600 focus:border-roseGold-400/50 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching || searchQuery.trim().length < 2}
                  className="inline-flex items-center gap-1.5 rounded-full border border-roseGold-400/30 bg-roseGold-400/15 px-4 py-2 text-xs font-semibold text-roseGold-300 transition-colors hover:bg-roseGold-400/25 disabled:opacity-50"
                >
                  {searching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <span>بحث</span>
                  )}
                </button>
              </form>

              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-l from-roseGold-400 to-velvetGold-400 px-4 py-2 text-xs font-bold text-espresso-950 shadow-glowRose transition-all hover:brightness-105"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة يدوي</span>
              </button>
            </div>
          </div>

          {/* Search Results Strip */}
          {searchResults.length > 0 && (
            <div className="space-y-2 border-t border-roseGold-400/10 pt-4">
              <div className="flex items-center justify-between text-xs text-cream-400">
                <span>نتائج البحث — اضغطوا على أي نتيجة لاختيارها:</span>
                <button
                  type="button"
                  onClick={() => setSearchResults([])}
                  className="text-roseGold-300 hover:underline"
                >
                  إغلاق
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {searchResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => pickSearchResult(res)}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-roseGold-400/15 bg-espresso-950/75 text-right transition-all hover:border-roseGold-400/45"
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden bg-espresso-900">
                      {res.poster ? (
                        <img
                          src={res.poster}
                          alt={res.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-cream-600">
                          <Tv className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="line-clamp-1 text-xs font-bold text-cream-100">
                        {res.title}
                      </p>
                      <p className="mt-0.5 text-[10px] text-roseGold-300">
                        {TYPE_LABELS[res.type]} {res.year ? `• ${res.year}` : ''}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Add Form */}
          {showAddForm && (
            <form
              onSubmit={(e) => void handleAddSubmit(e)}
              className="space-y-3 border-t border-roseGold-400/15 pt-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="اسم الفيلم / المسلسل / الأنمي"
                  className="sm:col-span-2 rounded-2xl border border-roseGold-400/20 bg-espresso-950/80 px-4 py-2.5 text-sm text-cream-100 placeholder:text-cream-600 focus:border-roseGold-400/50 focus:outline-none"
                />
                <select
                  value={mediaType}
                  onChange={(e) =>
                    setMediaType(e.target.value as 'movie' | 'series' | 'anime')
                  }
                  className="rounded-2xl border border-roseGold-400/20 bg-espresso-950/80 px-4 py-2.5 text-sm text-cream-100 focus:border-roseGold-400/50 focus:outline-none"
                >
                  <option value="movie">فيلم</option>
                  <option value="series">مسلسل</option>
                  <option value="anime">أنمي</option>
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="ملاحظة سريعة أو ليه اخترناه (اختياري)"
                  className="rounded-2xl border border-roseGold-400/20 bg-espresso-950/80 px-4 py-2.5 text-xs text-cream-100 placeholder:text-cream-600 focus:border-roseGold-400/50 focus:outline-none"
                />
                <input
                  type="text"
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="جملة عجبتكم أو توقع (اختياري)"
                  className="rounded-2xl border border-roseGold-400/20 bg-espresso-950/80 px-4 py-2.5 text-xs text-cream-100 placeholder:text-cream-600 focus:border-roseGold-400/50 focus:outline-none"
                />
              </div>

              {formFeedback && (
                <p className="text-xs text-roseGold-300">{formFeedback}</p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-full border border-white/10 px-4 py-2 text-xs text-cream-400 hover:text-cream-100"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-gradient-to-l from-roseGold-400 to-velvetGold-400 px-5 py-2 text-xs font-bold text-espresso-950"
                >
                  حفظ في القائمة
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Collection List */}
        {loading ? (
          <div className="lounge-surface rounded-3xl p-10 text-center text-sm text-cream-400">
            بنحمّل قائمة سهرتنا...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="lounge-surface rounded-3xl border border-dashed border-roseGold-400/25 px-6 py-12 text-center space-y-3">
            <Sparkles className="mx-auto h-7 w-7 text-roseGold-300" />
            <p className="font-poetic text-xl font-bold text-cream-100">
              {activeTab === 'watchlist'
                ? 'لسه مفيش أفلام في قائمة الانتظار'
                : 'لسه مسجلناش حاجة اتفرجنا عليها'}
            </p>
            <p className="text-xs text-cream-400">
              {configured
                ? 'ابحثوا فوق عن فيلم أو أنمي عشان نبدأ أول سهرة!'
                : 'البحث شغال فوق بالفعل — والحفظ والمزامنة هيتفعلوا أول ما نربط Supabase.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredItems.map((item) => {
              const myRating = persona === 'p1' ? item.rating_p1 : item.rating_p2;
              return (
                <article
                  key={item.id}
                  className="lounge-surface flex gap-4 rounded-3xl p-4 sm:p-5"
                >
                  <div className="h-28 w-20 shrink-0 overflow-hidden rounded-2xl border border-roseGold-400/20 bg-espresso-950">
                    {item.poster ? (
                      <img
                        src={item.poster}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-cream-600">
                        <Film className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-full border border-roseGold-400/25 bg-roseGold-400/10 px-2.5 py-0.5 text-[10px] font-semibold text-roseGold-300">
                          {TYPE_LABELS[item.type]}
                        </span>
                        <h3 className="mt-1 font-sans text-base font-bold text-cream-100">
                          {item.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => void toggleStatus(item, e)}
                          title={
                            item.status === 'watched'
                              ? 'رجّعها لهنتفرج عليه'
                              : 'اتفرجنا عليه!'
                          }
                          className="rounded-xl border border-roseGold-400/20 bg-espresso-950/70 p-2 text-xs text-roseGold-300 transition-colors hover:bg-roseGold-400/15"
                        >
                          {item.status === 'watched' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Heart className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteItem(item.id)}
                          aria-label="حذف"
                          className="rounded-xl border border-white/10 bg-espresso-950/70 p-2 text-cream-400 transition-colors hover:text-roseGold-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {item.quote && (
                      <p className="flex items-start gap-1.5 text-xs italic text-velvetGold-300/90">
                        <Quote className="mt-0.5 h-3 w-3 shrink-0" />
                        <span>{item.quote}</span>
                      </p>
                    )}

                    {item.note && (
                      <p className="text-xs text-cream-400">{item.note}</p>
                    )}

                    {/* Dual Partner Ratings */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-roseGold-400/10 pt-2 text-[11px]">
                      <div className="flex items-center gap-3">
                        <span className="text-velvetGold-300">
                          {APP_CONFIG.partners.p1.displayName}:{' '}
                          <strong>{item.rating_p1 ? `${item.rating_p1}/5` : '—'}</strong>
                        </span>
                        <span className="text-roseGold-300">
                          {APP_CONFIG.partners.p2.displayName}:{' '}
                          <strong>{item.rating_p2 ? `${item.rating_p2}/5` : '—'}</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-0.5" aria-label="تقييمك">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => void setRating(item, star)}
                            className="p-0.5 transition-transform hover:scale-110"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                (myRating || 0) >= star
                                  ? 'fill-velvetGold-400 text-velvetGold-400'
                                  : 'text-cream-600'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </SectionSkeleton>
  );
}
