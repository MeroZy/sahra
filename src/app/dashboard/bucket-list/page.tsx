'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Heart,
  ListChecks,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { readClientPersona } from '@/lib/client-auth';
import { useCommunityCollection } from '@/hooks/useCommunityCollection';
import {
  triggerHeartBurstFromElement,
  triggerHeartShower,
} from '@/lib/romantic-effects';
import { SectionSkeleton } from '@/components/ui/SectionSkeleton';

interface BucketListItem {
  id: string;
  title: string;
  category: string | null;
  icon: string | null;
  is_completed: boolean;
  completed_by: string | null;
  completed_date: string | null;
  added_by: string | null;
  created_at?: string;
}

const CATEGORIES = ['الكل', 'خروجات', 'سفر', 'تجارب جديدة', 'بيتنا'] as const;

export default function BucketListPage() {
  const [persona, setPersona] = useState<PersonaId>('p1');
  const [activeCategory, setActiveCategory] = useState<string>('الكل');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<string>('خروجات');
  const [feedback, setFeedback] = useState<string | null>(null);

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
  } = useCommunityCollection<BucketListItem>('bucket_list');

  const visibleItems =
    activeCategory === 'الكل'
      ? items
      : items.filter((item) => item.category === activeCategory);

  const completedCount = items.filter((i) => i.is_completed).length;

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setFeedback(null);

    const res = await insertItem({
      title: newTitle.trim(),
      category: newCategory,
      icon: null,
      is_completed: false,
      completed_by: null,
      completed_date: null,
      added_by: persona,
    });

    if (res.error) {
      setFeedback(res.error);
      return;
    }

    setNewTitle('');
  }

  async function handleToggle(
    item: BucketListItem,
    e: React.MouseEvent<HTMLButtonElement>
  ) {
    const nextDone = !item.is_completed;
    if (nextDone) {
      triggerHeartBurstFromElement(e.currentTarget, 10);
      triggerHeartShower(24);
      try {
        const confettiModule = await import('canvas-confetti');
        confettiModule.default({
          particleCount: 55,
          spread: 70,
          origin: { y: 0.65 },
          colors: ['#F28CA4', '#F4C584', '#FDF4F5'],
        });
      } catch {
        // Ignore confetti errors
      }
    }

    await updateItem(item.id, {
      is_completed: nextDone,
      completed_by: nextDone ? persona : null,
      completed_date: nextDone ? new Date().toISOString().slice(0, 10) : null,
    });
  }

  return (
    <SectionSkeleton
      section="bucket-list"
      title="أحلامنا اللي هنعيشها سوا"
      subtitle="كل خروجة، سفرة، أو ذكرى نفسنا نحققها مع بعض."
      icon={ListChecks}
      accent="gold"
    >
      <div className="space-y-5">
        {/* Progress & Add Form */}
        <div className="lounge-surface rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-xs">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full border px-3.5 py-1.5 transition-all ${
                    activeCategory === cat
                      ? 'border-velvetGold-400/45 bg-velvetGold-400/15 font-semibold text-velvetGold-300'
                      : 'border-roseGold-400/15 bg-espresso-950/60 text-cream-400 hover:text-cream-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-velvetGold-400/25 bg-espresso-950/75 px-3.5 py-1.5 text-xs text-cream-200">
              <Heart className="h-3.5 w-3.5 fill-roseGold-400 text-roseGold-400" />
              <span>
                حققنا <strong>{completedCount}</strong> من {items.length}
              </span>
            </div>
          </div>

          <form
            onSubmit={(e) => void handleAdd(e)}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="اكتبوا حلم أو خروجة نفسكم تعملوها سوا..."
              className="flex-1 rounded-2xl border border-roseGold-400/20 bg-espresso-950/80 px-4 py-2.5 text-sm text-cream-100 placeholder:text-cream-600 focus:border-velvetGold-400/50 focus:outline-none"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="rounded-2xl border border-roseGold-400/20 bg-espresso-950/80 px-4 py-2.5 text-xs text-cream-100 focus:border-velvetGold-400/50 focus:outline-none"
            >
              {CATEGORIES.filter((c) => c !== 'الكل').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!newTitle.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-l from-velvetGold-400 to-roseGold-400 px-5 py-2.5 text-xs font-bold text-espresso-950 shadow-glowGold transition-all hover:brightness-105 disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة حلم</span>
            </button>
          </form>

          {feedback && <p className="text-xs text-roseGold-300">{feedback}</p>}
        </div>

        {/* List */}
        {loading ? (
          <div className="lounge-surface rounded-3xl p-10 text-center text-sm text-cream-400">
            بنحمّل قائمة أحلامنا...
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="lounge-surface rounded-3xl border border-dashed border-velvetGold-400/25 px-6 py-12 text-center space-y-2">
            <Sparkles className="mx-auto h-7 w-7 text-velvetGold-300" />
            <p className="font-poetic text-xl font-bold text-cream-100">
              القائمة مستنية أول حلم تكتبوه سوا
            </p>
            <p className="text-xs text-cream-400">
              {configured
                ? 'اكتبوا أول هدف فوق وهيتزامن بينكم لحظياً.'
                : 'البيانات هتتحفظ وتتزامن بين بسبس ولولو أول ما نربط Supabase.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {visibleItems.map((item) => {
              const adderName =
                item.added_by === 'p2'
                  ? APP_CONFIG.partners.p2.displayName
                  : APP_CONFIG.partners.p1.displayName;
              return (
                <div
                  key={item.id}
                  className={`lounge-surface flex items-center justify-between gap-3 rounded-2xl p-4 transition-all ${
                    item.is_completed ? 'border-emerald-400/30 opacity-85' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => void handleToggle(item, e)}
                    className="flex flex-1 items-start gap-3 text-right"
                  >
                    {item.is_completed ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-velvetGold-300/75" />
                    )}
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          item.is_completed
                            ? 'line-through text-cream-400'
                            : 'text-cream-100'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="mt-1 text-[11px] text-cream-400">
                        {item.category || 'أحلامنا'} • أضافه {adderName}
                        {item.completed_date ? ` • اتعمل ${item.completed_date}` : ''}
                      </p>
                    </div>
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
              );
            })}
          </div>
        )}
      </div>
    </SectionSkeleton>
  );
}
