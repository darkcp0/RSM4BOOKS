'use client';

import Link from 'next/link';
import { Bookmark } from 'lucide-react';
import { useCatalog } from '@/lib/useCatalog';
import { useMyList } from '@/lib/local';
import BookCard from '@/components/BookCard';
import { GridSkeleton } from '@/components/Skeletons';

export default function ListPage() {
  const { items, loading } = useCatalog();
  const { ids } = useMyList();
  const saved = (items ?? []).filter((i) => ids.includes(i.id));

  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-16 pt-8 sm:px-6">
      <div className="flex items-center gap-2">
        <Bookmark className="text-gold" size={20} />
        <h1 className="text-2xl font-extrabold sm:text-3xl">قائمتي</h1>
      </div>
      <p className="mt-1 text-sm text-muted">العناوين التي حفظتها، محفوظة على هذا المتصفح.</p>

      <div className="mt-8">
        {loading ? (
          <GridSkeleton n={12} />
        ) : saved.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-card p-12 text-center">
            <p className="text-lg font-bold">قائمتك فارغة</p>
            <p className="mt-2 text-sm text-muted">اضغط على أيقونة الحفظ في أي بطاقة لإضافتها هنا.</p>
            <Link href="/search/" className="mt-5 inline-flex rounded-full bg-gold px-5 py-2 text-xs font-extrabold text-ink">
              استكشف المكتبة
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {saved.map((item) => (
              <BookCard key={item.id} item={item} full />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
