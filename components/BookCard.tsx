'use client';

import Link from 'next/link';
import { BookOpen, Bookmark, BookmarkCheck, FileText } from 'lucide-react';
import type { Item } from '@/lib/types';
import Cover from './Cover';
import Rating from './Rating';
import { isReadable, titleHref, readHref } from '@/lib/catalog';
import { genreLabel } from '@/lib/genres';
import { useMyList } from '@/lib/local';

export default function BookCard({ item, full = false }: { item: Item; full?: boolean }) {
  const { has, toggle } = useMyList();
  const saved = has(item.id);

  return (
    <div className={`group relative shrink-0 ${full ? 'w-full' : 'w-[146px] sm:w-[164px]'}`}>
      <Link
        href={titleHref(item)}
        className="relative block aspect-[2/3] overflow-hidden rounded-xl bg-card shadow-card ring-1 ring-white/5 transition-all duration-300 will-change-transform group-hover:z-20 group-hover:scale-105 group-hover:shadow-glow group-hover:ring-gold/30"
      >
        <Cover item={item} />

        <div className="absolute inset-0 flex flex-col justify-end gap-1.5 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <div className="flex items-center justify-between">
            <Rating value={item.rating} count={item.ratingsCount} />
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/80">
              {item.pages > 0 ? `${item.pages} ص` : item.type === 'magazine' ? 'مجلة' : ''}
            </span>
          </div>
          <div className="line-clamp-1 text-[10px] text-gold/90">
            {item.genres.slice(0, 2).map(genreLabel).join(' · ')}
          </div>
          <div className="flex items-center gap-1.5">
            {isReadable(item) ? (
              <span
                className="flex flex-1 items-center justify-center gap-1 rounded-md bg-crimson px-2 py-1 text-[11px] font-bold text-white"
              >
                <BookOpen size={12} /> اقرأ الآن
              </span>
            ) : item.post ? (
              <a
                href={item.post}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[11px] font-bold text-white/85"
              >
                <FileText size={12} /> {item.source === 'abjjad' ? 'اقرأ على أبجد' : 'البوست'}
              </a>
            ) : (
              <span className="flex flex-1 items-center justify-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[11px] font-bold text-white/85">
                <FileText size={12} /> تفاصيل
              </span>
            )}
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggle(item.id);
              }}
              aria-label="قائمتي"
              className="grid h-6 w-6 place-items-center rounded-md bg-white/10 text-white/85 hover:bg-white/20"
            >
              {saved ? <BookmarkCheck size={12} /> : <Bookmark size={12} />}
            </button>
          </div>
        </div>
      </Link>

      <div className="mt-2 px-0.5">
        <Link
          href={titleHref(item)}
          className="line-clamp-2 text-[13px] font-bold leading-5 text-white/90 transition hover:text-gold"
        >
          {item.title}
        </Link>
        <div className="mt-0.5 line-clamp-1 text-[11px] text-muted">{item.author}</div>
        <div className="mt-1">
          <Rating value={item.rating} count={item.ratingsCount} />
        </div>
      </div>
    </div>
  );
}
