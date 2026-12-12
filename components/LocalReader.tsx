'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import JSZip from 'jszip';
import { ArrowRight, ChevronLeft, ChevronRight, Loader2, Minus, Moon, Plus, Sun } from 'lucide-react';
import { bookKind, getLocalBook, prettyName, type LocalBook } from '@/lib/localdb';

const PDF_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs';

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
    .filter(Boolean);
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

async function epubToText(blob: Blob): Promise<string> {
  const zip = await JSZip.loadAsync(blob);
  const containerFile = zip.file('META-INF/container.xml');
  let opfPath = '';
  if (containerFile) {
    const xml = await containerFile.async('string');
    const m = xml.match(/full-path="([^"]+)"/);
    if (m) opfPath = m[1];
  }
  const parts: string[] = [];
  const dir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';

  if (opfPath && zip.file(opfPath)) {
    const opf = await zip.file(opfPath)!.async('string');
    const hrefs = [...opf.matchAll(/href="([^"]+\.x?html?)"/gi)].map((m) => m[1]);
    for (const href of hrefs.slice(0, 200)) {
      const path = decodeURIComponent((dir + href).replace(/\/\.\//g, '/'));
      const f = zip.file(path) || zip.file(href);
      if (!f) continue;
      const html = await f.async('string');
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('script,style').forEach((el) => el.remove());
      const t = (doc.body?.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      if (t) parts.push(t);
    }
  }
  if (!parts.length) {
    const htmlFiles = Object.keys(zip.files).filter((n) => /\.x?html?$/i.test(n));
    for (const n of htmlFiles.slice(0, 200)) {
      const html = await zip.file(n)!.async('string');
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('script,style').forEach((el) => el.remove());
      const t = (doc.body?.textContent || '').trim();
      if (t) parts.push(t);
    }
  }
  return parts.join('\n\n');
}

export default function LocalReader({ id }: { id: string }) {
  const [book, setBook] = useState<LocalBook | null>(null);
  const [missing, setMissing] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfPages, setPdfPages] = useState<number>(0);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [pdfPage, setPdfPage] = useState(0);
  const [busy, setBusy] = useState(true);
  const [theme, setTheme] = useState<Theme>('dark');
  const [size, setSize] = useState(19);
  const [page, setPage] = useState(0);
  const restored = useRef(false);

  const kind = book ? bookKind(book.name, book.type) : 'other';
  const pages = useMemo(() => (text ? paginate(text) : []), [text]);

  useEffect(() => {
    const t = (localStorage.getItem('rsm4books:theme') as Theme) || 'dark';
    const s = Number(localStorage.getItem('rsm4books:size') || 19);
    if (t === 'dark' || t === 'day' || t === 'paper') setTheme(t);
    if (s >= 15 && s <= 30) setSize(s);
  }, []);

  useEffect(() => {
    let alive = true;
    getLocalBook(id).then(async (b) => {
      if (!alive) return;
      if (!b) {
        setMissing(true);
        setBusy(false);
        return;
      }
      setBook(b);
      const k = bookKind(b.name, b.type);
      try {
        if (k === 'pdf') {
          setPdfUrl(URL.createObjectURL(b.blob));
          try {
            const pdfjs = await import('pdfjs-dist');
            pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER;
            const buf = await b.blob.arrayBuffer();
            const doc = await pdfjs.getDocument({ data: buf }).promise;
            setPdfDoc(doc);
            setPdfPages(doc.numPages);
            const saved = Number(localStorage.getItem(`rsm4books:local:${id}`) || 0);
            if (saved > 0 && saved < doc.numPages) setPdfPage(saved);
          } catch {
            setPdfDoc(null);
          }
        } else if (k === 'text') {
          setText(await b.blob.text());
        } else if (k === 'epub') {
          setText(await epubToText(b.blob));
        }
      } catch {
        setText(null);
      }
      setBusy(false);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (restored.current || !book || !pages.length) return;
    const saved = Number(localStorage.getItem(`rsm4books:local:${id}`) || 0);
    if (saved > 0 && saved < pages.length) setPage(saved);
    restored.current = true;
  }, [book, pages.length, id]);

  useEffect(() => {
    if (book && pages.length) localStorage.setItem(`rsm4books:local:${id}`, String(page));
  }, [page, book, pages.length, id]);

  useEffect(() => {
    if (book && pdfPages) localStorage.setItem(`rsm4books:local:${id}`, String(pdfPage));
  }, [pdfPage, book, pdfPages, id]);

  const go = (dir: 1 | -1) => setPage((p) => Math.min(Math.max(0, p + dir), Math.max(0, pages.length - 1)));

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
          <Link href="/library/" className="flex items-center gap-1 text-xs font-bold opacity-70 transition hover:opacity-100">
            <ArrowRight size={14} /> مكتبتي
          </Link>
          <div className="mx-1 h-4 w-px bg-current opacity-20" />
          <div className="line-clamp-1 flex-1 text-xs font-bold opacity-80">
            {book ? prettyName(book.name) : 'ملف محلي'}
          </div>
          {kind !== 'pdf' && (
            <div className="flex items-center gap-1">
              <button onClick={() => setSize((s) => Math.max(15, s - 1))} aria-label="تصغير الخط" className="grid h-8 w-8 place-items-center rounded-full border border-white/10 opacity-70">
                <Minus size={14} />
              </button>
              <span className="w-7 text-center text-[11px] opacity-60" dir="ltr">{size}</span>
              <button onClick={() => setSize((s) => Math.min(30, s + 1))} aria-label="تكبير الخط" className="grid h-8 w-8 place-items-center rounded-full border border-white/10 opacity-70">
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
        {pages.length > 0 && (
          <div className="h-0.5 w-full bg-black/10">
            <div className="h-full bg-crimson transition-all" style={{ width: `${((page + 1) / pages.length) * 100}%` }} />
          </div>
        )}
      </div>

      {busy && (
        <div className="flex items-center justify-center gap-2 py-24 text-sm opacity-70">
          <Loader2 className="animate-spin" size={18} /> جاري فتح الملف من جهازك...
        </div>
      )}

      {missing && !busy && (
        <div className="mx-auto max-w-xl px-6 py-24 text-center">
          <h1 className="text-xl font-extrabold">هذا الملف غير موجود على هذا الجهاز</h1>
          <p className="mt-3 text-sm opacity-70">
            مكتبتك الخاصة محفوظة داخل المتصفح على جهازك فقط. إن فتحت الموقع من جهاز آخر لن تجد الملفات هنا.
          </p>
          <Link href="/library/" className="mt-6 inline-flex rounded-full bg-gold px-5 py-2 text-sm font-extrabold text-ink">
            العودة إلى مكتبتي
          </Link>
        </div>
      )}

      {!busy && !missing && kind === 'pdf' && (
        <div className="mx-auto max-w-4xl px-2 py-4 sm:px-4">
          {pdfDoc && pdfPages > 0 ? (
            <>
              <div className="flex items-center justify-between px-2 pb-3 text-xs opacity-70">
                <span>صفحة {pdfPage + 1} من {pdfPages}</span>
                <span className="flex items-center gap-2">
                  <button
                    onClick={() => setPdfPage((p) => Math.max(0, p - 1))}
                    disabled={pdfPage === 0}
                    className="rounded-full border border-current/20 px-3 py-1 font-bold disabled:opacity-30"
                  >
                    السابقة
                  </button>
                  <button
                    onClick={() => setPdfPage((p) => Math.min(pdfPages - 1, p + 1))}
                    disabled={pdfPage >= pdfPages - 1}
                    className="rounded-full bg-crimson px-3 py-1 font-bold text-white disabled:opacity-30"
                  >
                    التالية
                  </button>
                </span>
              </div>
              <PdfPage doc={pdfDoc} index={pdfPage} />
              <p className="mt-4 text-center text-[11px] opacity-50">
                عارض PDF مدمج · الملف من جهازك، ولم يُرفع إلى أي خادم.
              </p>
            </>
          ) : pdfUrl ? (
            <div className="px-2">
              <iframe src={pdfUrl} title={book?.name || 'PDF'} className="h-[80vh] w-full rounded-xl border border-black/10 bg-white" />
              <p className="mt-3 text-center text-[11px] opacity-50">عارض PDF المدمج في المتصفح · الملف من جهازك.</p>
            </div>
          ) : null}
        </div>
      )}

      {!busy && !missing && kind !== 'pdf' && (
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          {!text ? (
            <div className="rounded-2xl border border-current/10 p-8 text-center text-sm opacity-70">
              تعذّر استخراج نص هذا الملف. جرّب نسخة PDF.
            </div>
          ) : (
            <>
              <div className="reader-text" style={{ ['--reader-size' as string]: `${size}px` }}>
                {(pages[page] ?? []).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              <div className="mt-10 flex items-center justify-between gap-3 border-t border-current/10 pt-5">
                <button onClick={() => go(-1)} disabled={page === 0} className="inline-flex items-center gap-1 rounded-full border border-current/20 px-4 py-2 text-xs font-bold disabled:opacity-30">
                  <ChevronRight size={14} /> السابق
                </button>
                <span className="text-xs opacity-60" dir="ltr">
                  {page + 1} / {pages.length}
                </span>
                <button onClick={() => go(1)} disabled={page >= pages.length - 1} className="inline-flex items-center gap-1 rounded-full bg-crimson px-4 py-2 text-xs font-bold text-white disabled:opacity-30">
                  التالي <ChevronLeft size={14} />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}


function PdfPage({ doc, index }: { doc: any; index: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const page = await doc.getPage(index + 1);
        const viewport = page.getViewport({ scale: 1 });
        const targetWidth = Math.min(900, ref.current?.parentElement?.clientWidth || 900);
        const scale = targetWidth / viewport.width;
        const scaled = page.getViewport({ scale });
        const canvas = ref.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        canvas.width = Math.floor(scaled.width);
        canvas.height = Math.floor(scaled.height);
        await page.render({ canvasContext: ctx, viewport: scaled, canvas }).promise;
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [doc, index]);

  if (error) return <p className="py-10 text-center text-xs opacity-60">تعذّر عرض هذه الصفحة.</p>;
  return <canvas ref={ref} className="mx-auto w-full rounded-lg bg-white shadow-lg" />;
}
