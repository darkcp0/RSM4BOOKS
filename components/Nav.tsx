'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BookOpen, List, Search, Sparkles, X } from 'lucide-react';

const links = [
  { href: '/', label: 'الرئيسية' },
  { href: '/search/', label: 'استكشف' },
  { href: '/list/', label: 'قائمتي' },
  { href: '/library/', label: 'مكتبتي' },
];

export default function Nav() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/search/?q=${encodeURIComponent(term)}` : '/search/');
    setOpen(false);
  }

  return (
    <header className={`sticky top-0 z-50 glass transition-colors ${solid ? 'bg-ink/95' : ''}`}>
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-crimson/15 text-crimson">
            <BookOpen size={18} strokeWidth={2.4} />
          </span>
          <span className="text-lg font-extrabold tracking-tight">
            <span className="text-gold">RSM4</span>
            <span className="text-crimson">BOOKS</span>
          </span>
        </Link>

        <nav className="mr-2 hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-3 py-1.5 text-sm text-muted transition hover:bg-white/5 hover:text-white"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <form onSubmit={submit} className="mr-auto hidden w-full max-w-sm items-center gap-2 rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5 focus-within:border-gold/40 md:flex">
          <Search size={16} className="text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث عن كتاب، مؤلف، أو كلمة مفتاحية"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
          />
          {q && (
            <button type="button" onClick={() => setQ('')} aria-label="مسح">
              <X size={14} className="text-muted" />
            </button>
          )}
        </form>

        <button
          onClick={() => setOpen((v) => !v)}
          className="mr-auto grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[.04] md:hidden"
          aria-label="بحث"
        >
          <Search size={16} />
        </button>

        <Link
          href="/search/?sort=rating"
          className="hidden items-center gap-1.5 rounded-full bg-gold/10 px-3 py-1.5 text-xs font-bold text-gold ring-1 ring-gold/25 transition hover:bg-gold/20 lg:flex"
        >
          <Sparkles size={14} /> الأعلى تقييماً
        </Link>
      </div>

      {open && (
        <form onSubmit={submit} className="mx-auto flex max-w-[1600px] items-center gap-2 border-t border-white/5 px-4 py-3 md:hidden">
          <Search size={16} className="text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث في المكتبة"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
          />
          <button className="rounded-full bg-crimson px-3 py-1 text-xs font-bold">بحث</button>
        </form>
      )}
    </header>
  );
}
