'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useCatalog } from '@/lib/useCatalog';
import BookCard from '@/components/BookCard';
import { GridSkeleton } from '@/components/Skeletons';
import { GENRES, TYPE_LABEL } from '@/lib/genres';
import type { Item, ItemType } from '@/lib/types';

const SORTS = [
  { key: 'relevance', label: 'الأكثر ملاءمة' },
  { key: 'newest', label: 'الأحدث إضافة' },
  { key: 'rating', label: 'الأعلى تقييماً' },
  { key: 'trending', label: 'الأكثر رواجاً' },
];

const LANGS = [
  { key: '', label: 'كل اللغات' },
  { key: 'ar', label: 'العربية' },
  { key: 'en', label: 'الإنجليزية' },
  { key: 'fr', label: 'الفرنسية' },
  { key: 'other', label: 'أخرى' },
];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
        active
          ? 'border-gold/50 bg-gold/15 text-gold'
          : 'border-white/10 bg-white/[.03] text-white/65 hover:border-white/25 hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}

function SearchInner() {
  const { items, loading } = useCatalog();

  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState(q);
  const [type, setType] = useState<ItemType | ''>('');
  const [genre, setGenre] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [lang, setLang] = useState('');
  const [sort, setSort] = useState('relevance');
  const [showFilters, setShowFilters] = useState(false);
  const [limit, setLimit] = useState(24);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const qq = p.get('q');
    if (qq) setQ(qq);
    const gg = p.get('genre');
    if (gg) setGenre(gg);
    const ss = p.get('sort');
    if (ss) setSort(ss);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 220);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    setLimit(24);
  }, [debounced, type, genre, minRating, lang, sort]);

  const results = useMemo(() => {
    if (!items) return [] as Item[];
    const needle = debounced.toLowerCase();
    const out = items.filter((i) => {
      if (type && i.type !== type) return false;
      if (genre && !i.genres.includes(genre)) return false;
      if (minRating && i.rating < minRating) return false;
      if (lang && i.lang !== lang) return false;
      if (needle) {
        const hay = `${i.title} ${i.author} ${i.desc}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    if (sort === 'rating') out.sort((a, b) => b.rating - a.rating || b.ratingsCount - a.ratingsCount);
    else if (sort === 'trending') out.sort((a, b) => b.pop - a.pop);
    else if (sort === 'newest') out.sort((a, b) => +new Date(b.added) - +new Date(a.added) || b.year - a.year);
    return out;
  }, [items, debounced, type, genre, minRating, lang, sort]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setLimit((l) => Math.min(l + 24, results.length));
      },
      { rootMargin: '600px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [results.length]);

  const activeCount = (type ? 1 : 0) + (genre ? 1 : 0) + (minRating ? 1 : 0) + (lang ? 1 : 0);

  const reset = () => {
    setType('');
    setGenre('');
    setMinRating(0);
    setLang('');
    setSort('relevance');
    setQ('');
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-16 pt-8 sm:px-6">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">استكشف المكتبة</h1>
          <p className="mt-1 text-sm text-muted">
            {loading ? 'جاري تحميل الفهرس...' : `${results.length.toLocaleString('ar')} عنوان`}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-card px-3 py-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث بالعنوان، المؤلف، أو الكلمات المفتاحية"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
          />
          {q && (
            <button onClick={() => setQ('')} aria-label="مسح">
              <X size={16} className="text-muted" />
            </button>
          )}
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs font-bold text-white/70 md:hidden"
          >
            <SlidersHorizontal size={14} /> فلاتر {activeCount > 0 ? `(${activeCount})` : ''}
          </button>
        </div>

        <div className={`${showFilters ? 'flex' : 'hidden'} flex-col gap-3 md:flex`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-muted">النوع</span>
            <Chip active={!type} onClick={() => setType('')}>الكل</Chip>
            {(['novel', 'book', 'magazine', 'comic'] as ItemType[]).map((t) => (
              <Chip key={t} active={type === t} onClick={() => setType(t)}>{TYPE_LABEL[t]}</Chip>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-muted">التصنيف</span>
            <Chip active={!genre} onClick={() => setGenre('')}>الكل</Chip>
            {GENRES.map((g) => (
              <Chip key={g.key} active={genre === g.key} onClick={() => setGenre(g.key)}>{g.label}</Chip>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-muted">التقييم</span>
            <Chip active={minRating === 0} onClick={() => setMinRating(0)}>الكل</Chip>
            <Chip active={minRating === 4} onClick={() => setMinRating(4)}>★ 4+</Chip>
            <Chip active={minRating === 4.5} onClick={() => setMinRating(4.5)}>★ 4.5+</Chip>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-muted">اللغة</span>
            {LANGS.map((l) => (
              <Chip key={l.key} active={lang === l.key} onClick={() => setLang(l.key)}>{l.label}</Chip>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-muted">الترتيب</span>
            {SORTS.map((s) => (
              <Chip key={s.key} active={sort === s.key} onClick={() => setSort(s.key)}>{s.label}</Chip>
            ))}
            {activeCount > 0 && (
              <button onClick={reset} className="text-[11px] font-bold text-crimson hover:underline">مسح الفلاتر</button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <GridSkeleton n={18} />
        ) : results.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-card p-12 text-center">
            <p className="text-lg font-bold">لا نتائج مطابقة</p>
            <p className="mt-2 text-sm text-muted">جرّب كلمة أخرى أو امسح بعض الفلاتر.</p>
            <button onClick={reset} className="mt-5 rounded-full bg-gold px-5 py-2 text-xs font-extrabold text-ink">
              مسح الفلاتر
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {results.slice(0, limit).map((item) => (
                <BookCard key={item.id} item={item} full />
              ))}
            </div>
            <div ref={sentinel} className="h-10" />
            {limit < results.length && (
              <div className="mt-4 flex justify-center">
                <button
                  onClick={() => setLimit((l) => Math.min(l + 24, results.length))}
                  className="rounded-full border border-white/10 px-5 py-2 text-xs font-bold text-white/70"
                >
                  تحميل المزيد
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1600px] px-4 pt-10 sm:px-6"><GridSkeleton /></div>}>
      <SearchInner />
    </Suspense>
  );
}
