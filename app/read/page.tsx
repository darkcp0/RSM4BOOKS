'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Minus,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';
import { useCatalog } from '@/lib/useCatalog';
import LocalReader from '@/components/LocalReader';
import { findItem } from '@/lib/catalog';
import { useProgress } from '@/lib/local';

type Theme = 'dark' | 'day' | 'paper';

const THEME_CLASS: Record<Theme, string> = {
  dark: 'reader-dark',
  day: 'reader-day',
  paper: 'reader-paper',
};

function paginate(text: string, size = 2100): string[][] {
  const clean = text.replace(/\r/g, '').replace(/\u0000/g, '');
  const paras = clean
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+\n/g, '\n').trim())
    .filter((p) => p.length > 0);
  const pages: string[][] = [];
  let cur: string[] = [];
  let len = 0;
  for (const p of paras) {
    if (len + p.length > size && cur.length) {
      pages.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(p);
    len += p.length;
  }
  if (cur.length) pages.push(cur);
  return pages.length ? pages : [['']];
}

function pageUrl(id: string, i: number) {
  return `https://archive.org/download/${id}/page/n${i}_w1200.jpg`;
}

function Inner() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    setId(new URLSearchParams(window.location.search).get('id'));
  }, []);
  const { items, loading } = useCatalog();
  const item = useMemo(() => findItem(items, id), [items, id]);

  const baseMode: 'text' | 'scan' | 'pdf' | 'none' = item
    ? item.text
      ? 'text'
      : item.scan
        ? 'scan'
        : item.pdf
          ? 'pdf'
          : 'none'
    : 'none';

  const [theme, setTheme] = useState<Theme>('dark');
  const [size, setSize] = useState(19);
  const [text, setText] = useState<string | null>(null);
  const [textErr, setTextErr] = useState(false);
  const [legacyText, setLegacyText] = useState(false);
  const [page, setPage] = useState(0);
  const [scanCount, setScanCount] = useState(10);
  const [scanMax, setScanMax] = useState(0);
  const { progress, save } = useProgress(item?.id);
  const restored = useRef(false);

  useEffect(() => {
    const t = (localStorage.getItem('rsm4books:theme') as Theme) || 'dark';
    const s = Number(localStorage.getItem('rsm4books:size') || 19);
    if (t === 'dark' || t === 'day' || t === 'paper') setTheme(t);
    if (s >= 15 && s <= 30) setSize(s);
  }, []);

  useEffect(() => {
    localStorage.setItem('rsm4books:theme', theme);
  }, [theme]);
  useEffect(() => {
    localStorage.setItem('rsm4books:size', String(size));
  }, [size]);

  useEffect(() => {
    if (!item?.text) return;
    let alive = true;
    setText(null);
    setTextErr(false);
    setLegacyText(false);
    fetch(item.text)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      })
      .then((raw) => {
        if (!alive) return;
        let t = raw;
        if (item.source === 'wikisource') {
          try {
            const doc = new DOMParser().parseFromString(raw, 'text/html');
            doc.querySelectorAll('script,style,sup,.mw-editsection,.navbox,table').forEach((el) => el.remove());
            t = (doc.body ? doc.body.textContent : '') || '';
            t = t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
          } catch {
            t = raw;
          }
        }
        const sample = t.replace(/\s/g, '').slice(0, 4000);
        const arabic = (sample.match(/[\u0600-\u06FF]/g) || []).length;
        if (sample.length > 400 && arabic / sample.length < 0.18) {
          setLegacyText(true);
          setText(null);
          return;
        }
        setLegacyText(false);
        setText(t);
      })
      .catch(() => alive && setTextErr(true));
    return () => {
      alive = false;
    };
  }, [item?.text]);

  const pages = useMemo(() => (text ? paginate(text) : []), [text]);

  const mode: 'text' | 'scan' | 'pdf' | 'none' = legacyText
    ? item?.pdf
      ? 'pdf'
      : item?.scan
        ? 'scan'
        : 'text'
    : baseMode;

  useEffect(() => {
    if (!item) return;
    setScanCount(item.pages > 0 ? item.pages : 10);
  }, [item?.id, item?.pages]);

  useEffect(() => {
    if (restored.current || !progress) return;
    if (mode === 'text' && pages.length) {
      setPage(Math.min(progress.page, pages.length - 1));
      restored.current = true;
    } else if (mode === 'scan' && progress.page > 0) {
      setPage(progress.page);
      restored.current = true;
    }
  }, [progress, pages.length, mode]);

  const savePage = useCallback(
    (p: number, total: number) => {
      if (!item) return;
      save({ page: p, total, mode: mode === 'none' ? 'text' : mode, at: Date.now() });
    },
    [item, mode, save]
  );

  const go = useCallback(
    (dir: 1 | -1) => {
      if (mode !== 'text') return;
      setPage((p) => {
        const next = Math.min(Math.max(0, p + dir), Math.max(0, pages.length - 1));
        savePage(next, pages.length);
        return next;
      });
    },
    [mode, pages.length, savePage]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(1);
      if (e.key === 'ArrowRight') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  if (loading) {
    return <div className="mx-auto max-w-3xl px-4 py-16"><div className="skeleton h-96 rounded-2xl" /></div>;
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

  const themeBtn = (t: Theme, icon: React.ReactNode, label: string) => (
    <button
      key={t}
      onClick={() => setTheme(t)}
      aria-label={label}
      title={label}
      className={`grid h-8 w-8 place-items-center rounded-full border transition ${
        theme === t ? 'border-gold/50 bg-gold/15 text-gold' : 'border-white/10 text-white/60 hover:text-white'
      }`}
    >
      {icon}
    </button>
  );

  return (
    <div className={`min-h-screen ${THEME_CLASS[theme]} transition-colors`}>
      <div className="sticky top-16 z-30 border-b border-black/10 bg-black/20 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-2.5">
          <Link
            href={`/title/?id=${encodeURIComponent(item.id)}`}
            className="flex items-center gap-1 text-xs font-bold opacity-70 transition hover:opacity-100"
          >
            <ArrowRight size={14} /> رجوع
          </Link>
          <div className="mx-1 h-4 w-px bg-current opacity-20" />
          <div className="line-clamp-1 flex-1 text-xs font-bold opacity-80">{item.title}</div>

          {mode === 'text' && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setSize((s) => Math.max(15, s - 1))}
                aria-label="تصغير الخط"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/10 opacity-70"
              >
                <Minus size={14} />
              </button>
              <span className="w-7 text-center text-[11px] opacity-60" dir="ltr">{size}</span>
              <button
                onClick={() => setSize((s) => Math.min(30, s + 1))}
                aria-label="تكبير الخط"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/10 opacity-70"
              >
                <Plus size={14} />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1">
            {themeBtn('dark', <Moon size={14} />, 'داكن')}
            {themeBtn('day', <Sun size={14} />, 'نهاري')}
            {themeBtn('paper', <span className="text-[10px] font-black">ورق</span>, 'ورقي')}
          </div>
        </div>
        {mode === 'text' && pages.length > 0 && (
          <div className="h-0.5 w-full bg-black/10">
            <div
              className="h-full bg-crimson transition-all"
              style={{ width: `${((page + 1) / pages.length) * 100}%` }}
            />
          </div>
        )}
      </div>

      {mode === 'text' && (
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          {textErr ? (
            <div className="rounded-2xl border border-current/10 p-8 text-center">
              <p className="font-bold">تعذّر تحميل نص هذا العنوان الآن.</p>
              {item.pdf && (
                <a href={item.pdf} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm underline">
                  افتح نسخة PDF <ExternalLink size={13} />
                </a>
              )}
            </div>
          ) : !text ? (
            <div className="space-y-3">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="skeleton h-4 rounded" style={{ width: `${70 + ((i * 13) % 30)}%` }} />
              ))}
            </div>
          ) : (
            <>
              <div
                className="reader-text"
                style={{ ['--reader-size' as string]: `${size}px` }}
              >
                {(pages[page] ?? []).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>

              <div className="mt-10 flex items-center justify-between gap-3 border-t border-current/10 pt-5">
                <button
                  onClick={() => go(-1)}
                  disabled={page === 0}
                  className="inline-flex items-center gap-1 rounded-full border border-current/20 px-4 py-2 text-xs font-bold disabled:opacity-30"
                >
                  <ChevronRight size={14} /> السابق
                </button>
                <span className="text-xs opacity-60" dir="ltr">
                  {page + 1} / {pages.length}
                </span>
                <button
                  onClick={() => go(1)}
                  disabled={page >= pages.length - 1}
                  className="inline-flex items-center gap-1 rounded-full bg-crimson px-4 py-2 text-xs font-bold text-white disabled:opacity-30"
                >
                  التالي <ChevronLeft size={14} />
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {mode === 'scan' && (
        <div className="mx-auto max-w-3xl px-2 py-4 sm:px-4">
          <div className="space-y-2">
            {Array.from({ length: scanCount }).map((_, i) => (
              <div key={i} className="relative overflow-hidden rounded-lg bg-black/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pageUrl(item.id, i)}
                  alt={`صفحة ${i + 1}`}
                  loading="lazy"
                  className="w-full"
                  onLoad={() => {
                    if (i === scanCount - 1 && scanCount < 900 && scanMax === 0) {
                      setScanCount((c) => Math.min(900, c + 10));
                    }
                    if (i > page) {
                      setPage(i);
                      savePage(i, scanCount);
                    }
                  }}
                  onError={() => {
                    if (i === scanCount - 1) setScanMax(scanCount);
                  }}
                />
              </div>
            ))}
          </div>
          {scanMax > 0 && (
            <p className="py-6 text-center text-xs opacity-50">نهاية المحتوى المصوّر</p>
          )}
        </div>
      )}

      {mode === 'pdf' && item.pdf && (
        <>
        {legacyText && (
          <p className="mx-auto max-w-3xl px-4 pt-4 text-center text-[11px] opacity-60">
            نسخة النص الأصلية بترميز قديم غير قابل للعرض، لذلك نفتح نسخة PDF الممسوحة.
          </p>
        )}
        <div className="mx-auto max-w-5xl px-3 py-4 sm:px-6">
          <iframe
            src={item.pdf}
            title={item.title}
            className="h-[82vh] w-full rounded-xl border border-black/10 bg-white"
          />
          <p className="mt-3 text-center text-[11px] opacity-50">
            عارض PDF مدمج. إن لم يظهر، جرّب متصفحاً آخر.
          </p>
        </div>
        </>
      )}

      {mode === 'none' && (
        <div className="mx-auto max-w-xl px-6 py-20 text-center">
          <h1 className="text-xl font-extrabold">النص الكامل غير متاح داخل الموقع</h1>
          <p className="mt-3 text-sm leading-7 opacity-70">
            هذا العنوان معروض للتعريف فقط. النص الكامل متاح للقراءة عند المصدر.
          </p>
          {item.post && (
            <a
              href={item.post}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-crimson px-5 py-2.5 text-sm font-bold text-white"
            >
              <ExternalLink size={15} /> {item.source === 'abjjad' ? 'اقرأ على أبجد' : 'افتح البوست'}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function Gate() {
  const [localId, setLocalId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLocalId(new URLSearchParams(window.location.search).get('local'));
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="skeleton h-96 rounded-2xl" />
      </div>
    );
  }
  if (localId) return <LocalReader id={localId} />;
  return <Inner />;
}

export default function ReadPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-16"><div className="skeleton h-96 rounded-2xl" /></div>}>
      <Gate />
    </Suspense>
  );
}
