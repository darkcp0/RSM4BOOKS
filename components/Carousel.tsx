'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Item } from '@/lib/types';
import BookCard from './BookCard';

export default function Carousel({
  title,
  subtitle,
  items,
  more,
  accent = 'gold',
}: {
  title: string;
  subtitle?: string;
  items: Item[];
  more?: string;
  accent?: 'gold' | 'crimson';
}) {
  const ref = useRef<HTMLDivElement>(null);

  if (!items.length) return null;

  const nudge = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.round(el.clientWidth * 0.85), behavior: 'smooth' });
  };

  return (
    <section className="group/row mt-8">
      <div className="mb-3 flex items-end justify-between gap-3 px-4 sm:px-6">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold sm:text-xl">
            <span
              className={`inline-block h-4 w-1 rounded-full ${accent === 'gold' ? 'bg-gold' : 'bg-crimson'}`}
            />
            {title}
          </h2>
          {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {more && (
            <Link href={more} className="text-xs font-bold text-muted transition hover:text-gold">
              عرض الكل
            </Link>
          )}
          <div className="hidden items-center gap-1 sm:flex">
            <button
              onClick={() => nudge(1)}
              aria-label="السابق"
              className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[.04] text-white/70 transition hover:border-gold/40 hover:text-gold"
            >
              <ChevronRight size={16} />
            </button>
            <button
              onClick={() => nudge(-1)}
              aria-label="التالي"
              className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[.04] text-white/70 transition hover:border-gold/40 hover:text-gold"
            >
              <ChevronLeft size={16} />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={ref}
        className="row-scroll no-bar flex gap-3 overflow-x-auto px-4 pb-4 pt-1 sm:gap-4 sm:px-6"
      >
        {items.map((item) => (
          <BookCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
