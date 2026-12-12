'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useCatalog } from '@/lib/useCatalog';
import Hero from '@/components/Hero';
import Carousel from '@/components/Carousel';
import { HeroSkeleton, RowSkeleton } from '@/components/Skeletons';
import { GENRES } from '@/lib/genres';
import type { Item } from '@/lib/types';

function dayIndex(n: number): number {
  const d = new Date();
  const seed = d.getUTCFullYear() * 1000 + d.getUTCMonth() * 40 + d.getUTCDate();
  return seed % Math.max(1, n);
}

export default function HomePage() {
  const { items, loading, error } = useCatalog();

  const model = useMemo(() => {
    if (!items) return null;
    const readable = items.filter((i) => i.text || i.pdf || i.scan || i.post);
    const withCover = readable.filter((i) => i.cover && i.desc);
    const pool = (withCover.length > 30 ? withCover : readable).slice();
    const featured = items.filter((i) => i.featured);
    const heroPool = (featured.filter((i) => i.cover).length >= 8 ? featured.filter((i) => i.cover) : pool).filter(
      (i) =>
        (i.type === 'novel' || i.type === 'magazine') &&
        i.title.length <= 68 &&
        i.rating >= 4.2 &&
        i.cover
    );
    const pick = heroPool.length >= 12 ? heroPool : pool.filter((i) => i.rating >= 4.3);
    const hero = pick.sort((a, b) => b.pop - a.pop)[dayIndex(pick.length)] ?? pool[0];

    const now = Date.now();
    const fresh = items
      .filter((i) => now - new Date(i.added).getTime() < 1000 * 60 * 60 * 24 * 4)
      .sort((a, b) => +new Date(b.added) - +new Date(a.added));

    const byRating = [...items].sort((a, b) => b.rating - a.rating || b.ratingsCount - a.ratingsCount);
    const trending = [...items].sort((a, b) => b.pop - a.pop);

    const genreRows = GENRES.map((g) => ({
      genre: g,
      items: items
        .filter((i) => i.genres.includes(g.key))
        .sort((a, b) => b.rating - a.rating || b.pop - a.pop)
        .slice(0, 24),
    })).filter((r) => r.items.length >= 6);

    const telegram = items.filter((i) => i.source === 'telegram');
    const abjjad = items.filter((i) => i.source === 'abjjad');
    const wikisource = items.filter((i) => i.source === 'wikisource');

    return { hero, fresh, byRating, trending, genreRows, telegram, featured, abjjad, wikisource };
  }, [items]);

  if (loading || !model) {
    return (
      <div>
        <HeroSkeleton />
        <RowSkeleton />
        <RowSkeleton />
        <RowSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-2xl font-extrabold">تعذّر تحميل الفهرس</h1>
        <p className="mt-3 text-sm text-muted">أعد تحميل الصفحة، أو جرّب لاحقاً.</p>
      </div>
    );
  }

  const novelRows = model.genreRows.filter((r) => r.genre.type === 'novel');
  const magRows = model.genreRows.filter((r) => r.genre.type === 'magazine' || r.genre.type === 'comic');
  const bookRows = model.genreRows.filter((r) => r.genre.type === 'book');

  const SectionTitle = ({ title, note }: { title: string; note: string }) => (
    <div className="mx-auto mt-14 max-w-[1600px] px-4 sm:px-6">
      <h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>
      <p className="mt-1 text-sm text-muted">{note}</p>
      <div className="mt-3 h-px w-full bg-gradient-to-l from-gold/40 via-white/5 to-transparent" />
    </div>
  );

  return (
    <div>
      {model.hero && <Hero item={model.hero} />}

      <div className="mx-auto -mt-6 max-w-[1600px]">
        {model.featured.length >= 6 && (
          <Carousel
            title="روايات لا تُفوّت"
            subtitle="أشهر الروايات العربية والعالمية"
            items={model.featured.slice().sort((a, b) => b.rating - a.rating)}
            more="/search/?sort=rating"
            accent="gold"
          />
        )}
        {model.fresh.length >= 6 && (
          <Carousel
            title="مضاف حديثاً"
            subtitle="عناوين دخلت الفهرس في الأيام الأخيرة"
            items={model.fresh.slice(0, 20)}
            more="/search/?sort=newest"
            accent="crimson"
          />
        )}
        <Carousel
          title="الأكثر رواجاً"
          subtitle="ما يقرأه الناس الآن"
          items={model.trending.slice(0, 20)}
          more="/search/?sort=trending"
        />
        <Carousel
          title="الأعلى تقييماً"
          subtitle="★ 4.5 وأكثر"
          items={model.byRating.filter((i) => i.rating >= 4.5).slice(0, 20)}
          more="/search/?sort=rating"
        />

        <SectionTitle title="الروايات والتشويق" note="أكشن، غموض، إثارة، فانتازيا، مغامرات، وخيال علمي" />
        {novelRows.map((r) => (
          <Carousel
            key={r.genre.key}
            title={`${r.genre.emoji} ${r.genre.label}`}
            items={r.items}
            more={`/search/?genre=${r.genre.key}`}
          />
        ))}

        <SectionTitle title="المجلات المصورة" note="حيوانات وحياة برية، طبيعة، علوم وفضاء، وقصص مصورة" />
        {magRows.map((r) => (
          <Carousel
            key={r.genre.key}
            title={`${r.genre.emoji} ${r.genre.label}`}
            items={r.items}
            more={`/search/?genre=${r.genre.key}`}
            accent="crimson"
          />
        ))}

        <SectionTitle title="الكتب المعرفية والمتخصصة" note="طب وصحة، فلسفة وعلم نفس، دين، تاريخ، وتطوير الذات" />
        {bookRows.map((r) => (
          <Carousel
            key={r.genre.key}
            title={`${r.genre.emoji} ${r.genre.label}`}
            items={r.items}
            more={`/search/?genre=${r.genre.key}`}
          />
        ))}

        {model.wikisource.length > 0 && (
          <Carousel
            title="من ويكي مصدر"
            subtitle="نصوص كلاسيكية كاملة بترخيص المشاع الإبداعي"
            items={model.wikisource.slice().sort((a, b) => b.rating - a.rating).slice(0, 20)}
            more="/search/?sort=rating"
            accent="gold"
          />
        )}
        {model.abjjad.length > 0 && (
          <Carousel
            title="مجاني على أبجد"
            subtitle="كتب وروايات متاحة للقراءة مجاناً على منصة أبجد"
            items={model.abjjad.slice(0, 20)}
            accent="crimson"
          />
        )}
        {model.telegram.length > 0 && (
          <Carousel
            title="من قناة Taha"
            subtitle="عناوين من قناة موسوعة كتب تطوير الذات"
            items={model.telegram}
            accent="crimson"
          />
        )}

        <div className="mx-auto mt-16 max-w-[1600px] px-4 sm:px-6">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-l from-crimson/15 via-card to-card p-8 text-center sm:p-12">
            <h3 className="text-2xl font-extrabold">ابحث في آلاف العناوين</h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-muted">
              بحث فوري بالعنوان أو المؤلف، وفلاتر حسب النوع والتصنيف والتقييم واللغة.
            </p>
            <Link
              href="/search/"
              className="mt-6 inline-flex rounded-full bg-gold px-6 py-3 text-sm font-extrabold text-ink transition hover:brightness-110"
            >
              استكشف المكتبة
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
