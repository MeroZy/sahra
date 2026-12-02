'use client';

import { useEffect, useState } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { type PersonaId } from '@/lib/constants';
import { readClientPersona } from '@/lib/client-auth';
import { useCommunityCollection } from '@/hooks/useCommunityCollection';
import { ScratchCardCanvas } from '@/components/scratch/ScratchCardCanvas';
import { SectionSkeleton } from '@/components/ui/SectionSkeleton';

interface ScratchCardItem {
  id: string;
  title: string;
  secret_text: string;
  category: string | null;
  is_revealed: boolean;
  added_by: string | null;
  created_at?: string;
}

export default function ScratchPage() {
  const [persona, setPersona] = useState<PersonaId>('p1');
  const [title, setTitle] = useState('');
  const [secretText, setSecretText] = useState('');
  const [category, setCategory] = useState('كوبون دلع');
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
  } = useCommunityCollection<ScratchCardItem>('scratch_cards');

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !secretText.trim()) return;
    setFeedback(null);

    const res = await insertItem({
      title: title.trim(),
      secret_text: secretText.trim(),
      category,
      is_revealed: false,
      added_by: persona,
    });

    if (res.error) {
      setFeedback(res.error);
      return;
    }

    setTitle('');
    setSecretText('');
  }

  return (
    <SectionSkeleton
      section="scratch"
      title="مفاجآت مستخبية ليكي"
      subtitle="كروت مخملية بطبقة ذهبية — امسحوها بالإصبع أو الماوس عشان تبان الرسالة."
      icon={Sparkles}
      accent="rose"
    >
      <div className="space-y-6">
        {/* Create New Surprise Scratch Card */}
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="lounge-surface rounded-3xl p-5 space-y-3"
        >
          <p className="text-xs font-semibold text-roseGold-300">
            سيبوا مفاجأة أو كوبون دلع مستخبي لبعض:
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="عنوان الكارت (مثلاً: كوبون خروجة)"
              className="rounded-2xl border border-roseGold-400/20 bg-espresso-950/80 px-4 py-2.5 text-sm text-cream-100 placeholder:text-cream-600 focus:border-roseGold-400/50 focus:outline-none"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-2xl border border-roseGold-400/20 bg-espresso-950/80 px-4 py-2.5 text-xs text-cream-100 focus:border-roseGold-400/50 focus:outline-none"
            >
              <option value="كوبون دلع">كوبون دلع</option>
              <option value="وعد دائم">وعد دائم</option>
              <option value="رسالة سرية">رسالة سرية</option>
            </select>
            <button
              type="submit"
              disabled={!title.trim() || !secretText.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-l from-roseGold-400 to-velvetGold-400 px-5 py-2.5 text-xs font-bold text-espresso-950 shadow-glowRose disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              <span>إخفاء مفاجأة جديدة</span>
            </button>
          </div>
          <textarea
            rows={2}
            value={secretText}
            onChange={(e) => setSecretText(e.target.value)}
            placeholder="اكتبوا الرسالة السرية أو نص الكوبون اللي هيظهر بعد المسح..."
            className="w-full rounded-2xl border border-roseGold-400/20 bg-espresso-950/80 px-4 py-2.5 text-sm text-cream-100 placeholder:text-cream-600 focus:border-roseGold-400/50 focus:outline-none"
          />
          {feedback && <p className="text-xs text-roseGold-300">{feedback}</p>}
        </form>

        {/* Cards Grid */}
        {loading ? (
          <div className="lounge-surface rounded-3xl p-10 text-center text-sm text-cream-400">
            بنجهز كروت المفاجآت...
          </div>
        ) : items.length === 0 ? (
          <div className="lounge-surface rounded-3xl border border-dashed border-roseGold-400/25 px-6 py-12 text-center space-y-2">
            <Sparkles className="mx-auto h-7 w-7 text-roseGold-300" />
            <p className="font-poetic text-xl font-bold text-cream-100">
              لسه مفيش كروت خدش مضافة
            </p>
            <p className="text-xs text-cream-400">
              {configured
                ? 'اكتبوا أول كارت مفاجأة فوق عشان يظهر هنا بالطبقة الذهبية!'
                : 'جدول scratch_cards هيشتغل هنا أول ما نربط Supabase.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((card) => (
              <div key={card.id} className="relative group">
                <ScratchCardCanvas
                  title={card.title}
                  secretText={card.secret_text}
                  category={card.category}
                  revealed={card.is_revealed}
                  onReveal={() => {
                    if (!card.is_revealed) {
                      void updateItem(card.id, { is_revealed: true });
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => void deleteItem(card.id)}
                  aria-label="حذف الكارت"
                  className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity rounded-full border border-white/10 bg-espresso-950/80 p-1.5 text-cream-400 hover:text-roseGold-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </SectionSkeleton>
  );
}
