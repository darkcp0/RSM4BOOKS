'use client';

import Link from 'next/link';
import { BookOpen, Bookmark, BookmarkCheck, Info, Sparkles } from 'lucide-react';
import type { Item } from '@/lib/types';
import Cover from './Cover';
import Rating from './Rating';
import { readHref, titleHref, isReadable } from '@/lib/catalog';
import { genreLabel, TYPE_LABEL } from '@/lib/genres';
import { useMyList } from '@/lib/local';

export default function Hero({ item }: { item: Item }) {
  const { has, toggle } = useMyList();
  const saved = has(item.id);

  return (
    <section className="relative">
      <div className="absolute inset-0 h-full w-full overflow-hidden">
        <div className="absolute inset-0 scale-110 opacity-40 blur-2xl">
          <Cover item={item} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-l from-ink via-ink/85 to-ink/30" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />
      </div>

      <div className="relative mx-auto flex max-w-[1600px] flex-col-reverse items-start gap-8 px-4 pb-10 pt-10 sm:px-6 md:flex-row md:items-center md:gap-12 md:pb-14 md:pt-16">
        <div className="max-w-2xl animate-fadeUp">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/10 px-3 py-1 text-[11px] font-bold text-gold">
            <Sparkles size={13} /> اختيار اليوم
          </div>
          <h1 className="line-clamp-2 text-3xl font-extrabold leading-tight sm:text-4xl md:text-5xl">
            {item.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
            <Rating value={item.rating} count={item.ratingsCount} size={14} />
            <span className="text-white/20">|</span>
            <span>{TYPE_LABEL[item.type]}</span>
            {item.pages > 0 && (
              <>
                <span className="text-white/20">|</span>
                <span>{item.pages} صفحة</span>
              </>
            )}
            {item.year > 0 && (
              <>
                <span className="text-white/20">|</span>
                <span>{item.year}</span>
              </>
            )}
            <span className="text-white/20">|</span>
            <span>{item.author}</span>
          </div>
          <p className="mt-4 line-clamp-4 text-sm leading-7 text-white/70 sm:text-base">
            {item.desc || 'اكتشف هذا العنوان من مكتبة RSM4BOOKS.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {item.genres.slice(0, 4).map((g) => (
              <Link
                key={g}
                href={`/search/?genre=${g}`}
                className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1 text-[11px] text-white/70 transition hover:border-gold/40 hover:text-gold"
              >
                {genreLabel(g)}
              </Link>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {isReadable(item) ? (
              <Link
                href={readHref(item)}
                className="inline-flex items-center gap-2 rounded-full bg-crimson px-6 py-3 text-sm font-extrabold text-white shadow-[0_14px_40px_-14px_rgba(229,9,20,.9)] transition hover:brightness-110"
              >
                <BookOpen size={18} /> اقرأ الآن
              </Link>
            ) : item.post ? (
              <a
                href={item.post}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-crimson px-6 py-3 text-sm font-extrabold text-white transition hover:brightness-110"
              >
                <BookOpen size={18} /> {item.source === 'abjjad' ? 'اقرأ على أبجد' : 'افتح البوست'}
              </a>
            ) : (
              <Link
                href={titleHref(item)}
                className="inline-flex items-center gap-2 rounded-full bg-crimson px-6 py-3 text-sm font-extrabold text-white transition hover:brightness-110"
              >
                <Info size={18} /> صفحة العمل
              </Link>
            )}
            <button
              onClick={() => toggle(item.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-bold transition ${
                saved
                  ? 'border-gold/40 bg-gold/15 text-gold'
                  : 'border-white/15 bg-white/[.06] text-white/85 hover:border-white/30'
              }`}
            >
              {saved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
              {saved ? 'في قائمتي' : 'إضافة إلى قائمتي'}
            </button>
            <Link
              href={titleHref(item)}
              className="inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-bold text-white/60 transition hover:text-white"
            >
              <Info size={16} /> تفاصيل
            </Link>
          </div>
        </div>

        <div className="relative w-40 shrink-0 sm:w-52 md:w-64">
          <div className="aspect-[2/3] overflow-hidden rounded-2xl shadow-[0_30px_80px_-30px_rgba(0,0,0,1)] ring-1 ring-white/10">
            <Cover item={item} />
          </div>
        </div>
      </div>
    </section>
  );
}
