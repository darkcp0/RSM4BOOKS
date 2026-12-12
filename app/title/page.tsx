'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bookmark, BookmarkCheck, BookOpen, ExternalLink, FileText } from 'lucide-react';
import { useCatalog } from '@/lib/useCatalog';
import { findItem, isReadable, readHref } from '@/lib/catalog';
import { genreLabel, TYPE_LABEL } from '@/lib/genres';
import Cover from '@/components/Cover';
import Rating from '@/components/Rating';
import Carousel from '@/components/Carousel';
import { useMyList } from '@/lib/local';

function Inner() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    setId(new URLSearchParams(window.location.search).get('id'));
  }, []);
  const { items, loading } = useCatalog();
  const item = useMemo(() => findItem(items, id), [items, id]);
  const { has, toggle } = useMyList();

  if (loading) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 pt-10 sm:px-6">
        <div className="skeleton h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-2xl font-extrabold">لم نجد هذا العنوان</h1>
        <Link href="/search/" className="mt-5 inline-flex rounded-full bg-gold px-5 py-2 text-sm font-extrabold text-ink">
          تصفّح المكتبة
        </Link>
      </div>
    );
  }

  const saved = has(item.id);
  const related = (items ?? [])
    .filter((i) => i.id !== item.id && i.genres.some((g) => item.genres.includes(g)))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 20);

  return (
    <div>
      <div className="relative overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 opacity-25 blur-3xl">
          <Cover item={item} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-ink/40" />
        <div className="relative mx-auto max-w-[1600px] px-4 py-8 sm:px-6 sm:py-12">
          <button
            onClick={() => history.back()}
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-bold text-muted transition hover:text-gold"
          >
            <ArrowRight size={14} /> رجوع
          </button>

          <div className="flex flex-col gap-8 md:flex-row">
            <div className="w-40 shrink-0 sm:w-52">
              <div className="aspect-[2/3] overflow-hidden rounded-2xl shadow-[0_30px_80px_-30px_rgba(0,0,0,1)] ring-1 ring-white/10">
                <Cover item={item} />
              </div>
            </div>

            <div className="max-w-3xl">
              <h1 className="text-2xl font-extrabold leading-snug sm:text-4xl">{item.title}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
                <Rating value={item.rating} count={item.ratingsCount} size={14} />
                <span className="text-white/20">|</span>
                <span>{TYPE_LABEL[item.type]}</span>
                {item.pages > 0 && (<><span className="text-white/20">|</span><span>{item.pages} صفحة</span></>)}
                {item.year > 0 && (<><span className="text-white/20">|</span><span>{item.year}</span></>)}
                <span className="text-white/20">|</span>
                <span>{item.author}</span>
                <span className="text-white/20">|</span>
                <span>{item.lang === 'ar' ? 'العربية' : item.lang === 'en' ? 'الإنجليزية' : item.lang}</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {item.genres.map((g) => (
                  <Link
                    key={g}
                    href={`/search/?genre=${g}`}
                    className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1 text-[11px] text-white/70 transition hover:border-gold/40 hover:text-gold"
                  >
                    {genreLabel(g)}
                  </Link>
                ))}
              </div>

              <p className="mt-5 whitespace-pre-line text-sm leading-8 text-white/75">
                {item.desc || 'لا يوجد وصف متاح لهذا العنوان.'}
              </p>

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
                    <ExternalLink size={18} /> {item.source === 'abjjad' ? 'اقرأ على أبجد' : 'افتح البوست في تيليغرام'}
                  </a>
                ) : (
                  <span className="rounded-full border border-white/10 px-5 py-3 text-xs text-muted">
                    النص الكامل غير متاح
                  </span>
                )}

                <button
                  onClick={() => toggle(item.id)}
                  className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-bold transition ${
                    saved ? 'border-gold/40 bg-gold/15 text-gold' : 'border-white/15 bg-white/[.06] text-white/85'
                  }`}
                >
                  {saved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                  {saved ? 'في قائمتي' : 'إضافة إلى قائمتي'}
                </button>

                {item.text && (
                  <a
                    href={item.text}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full px-4 py-3 text-xs font-bold text-muted transition hover:text-white"
                  >
                    <FileText size={14} /> النص الأصلي
                  </a>
                )}
              </div>

              <p className="mt-5 text-[11px] leading-6 text-muted/70">
                المصدر: {item.source === 'ia' ? 'Internet Archive' : item.source === 'gutenberg' ? 'Project Gutenberg' : item.source === 'telegram' ? 'قناة تيليغرام' : item.source === 'abjjad' ? 'أبجد' : item.source === 'wikisource' ? 'ويكي مصدر العربية (CC BY-SA 4.0)' : item.source === 'googlebooks' ? 'Google Books / Open Library' : 'Open Library'}
                {' · '}
                {item.text || item.pdf ? 'نص كامل متاح للقراءة داخل الموقع' : item.post ? 'العنوان معروض للتعريف، والنص الكامل عبر القناة' : ''}
              </p>
            </div>
          </div>
        </div>
      </div>

      {related.length >= 6 && (
        <div className="mx-auto max-w-[1600px]">
          <Carousel title="مقترحات مشابهة" items={related} />
        </div>
      )}
    </div>
  );
}

export default function TitlePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1600px] px-4 pt-10 sm:px-6"><div className="skeleton h-64 rounded-2xl" /></div>}>
      <Inner />
    </Suspense>
  );
}
