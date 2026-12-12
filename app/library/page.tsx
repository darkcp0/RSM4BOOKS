'use client';

import Link from 'next/link';
import { BookOpen, Clock } from 'lucide-react';
import { useCatalog } from '@/lib/useCatalog';
import { useHistory } from '@/lib/local';
import Cover from '@/components/Cover';
import Rating from '@/components/Rating';
import { readHref, titleHref } from '@/lib/catalog';
import { GridSkeleton } from '@/components/Skeletons';

export default function LibraryPage() {
  const { items, loading } = useCatalog();
  const history = useHistory();
  const map = new Map((items ?? []).map((i) => [i.id, i]));
  const rows = history.map(([id, p]) => ({ item: map.get(id), p })).filter((r) => r.item);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
      <div className="flex items-center gap-2">
        <BookOpen className="text-gold" size={20} />
        <h1 className="text-2xl font-extrabold sm:text-3xl">مكتبتي</h1>
      </div>
      <p className="mt-1 text-sm text-muted">متابعة القراءة وسجل ما قرأته، محفوظ على هذا المتصفح.</p>

      <div className="mt-8">
        {loading ? (
          <GridSkeleton n={4} />
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-card p-12 text-center">
            <p className="text-lg font-bold">لا يوجد سجل قراءة بعد</p>
            <p className="mt-2 text-sm text-muted">افتح أي كتاب وسيظهر هنا مع آخر صفحة وصلت إليها.</p>
            <Link href="/search/" className="mt-5 inline-flex rounded-full bg-gold px-5 py-2 text-xs font-extrabold text-ink">
              ابدأ القراءة
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {rows.map(({ item, p }) => {
              if (!item) return null;
              const pct = p.total > 0 ? Math.min(100, Math.round(((p.page + 1) / p.total) * 100)) : 0;
              return (
                <li key={item.id} className="flex gap-4 rounded-2xl border border-white/[.08] bg-card p-3">
                  <Link href={titleHref(item)} className="w-16 shrink-0">
                    <div className="aspect-[2/3] overflow-hidden rounded-lg">
                      <Cover item={item} />
                    </div>
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={titleHref(item)} className="line-clamp-1 text-sm font-bold hover:text-gold">
                      {item.title}
                    </Link>
                    <div className="mt-1 flex items-center gap-2">
                      <Rating value={item.rating} count={item.ratingsCount} showCount={false} />
                      <span className="text-[11px] text-muted">{item.author}</span>
                    </div>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-crimson" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} /> صفحة {p.page + 1} من {p.total || '؟'}
                      </span>
                      <Link href={readHref(item)} className="font-bold text-gold hover:underline">
                        متابعة القراءة
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
