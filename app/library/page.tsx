'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Clock, FileUp, Loader2, Lock, Trash2 } from 'lucide-react';
import { useCatalog } from '@/lib/useCatalog';
import { useHistory } from '@/lib/local';
import { deleteLocalBook, listLocalBooks, bookKind, prettyName, putLocalBook, type LocalBook } from '@/lib/localdb';
import Cover from '@/components/Cover';
import Rating from '@/components/Rating';
import { readHref, titleHref } from '@/lib/catalog';
import { GridSkeleton } from '@/components/Skeletons';

function fmtSize(n: number): string {
  if (n > 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
  return Math.max(1, Math.round(n / 1024)) + ' KB';
}

export default function LibraryPage() {
  const { items, loading } = useCatalog();
  const history = useHistory();
  const [local, setLocal] = useState<LocalBook[]>([]);
  const [importing, setImporting] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => {
    listLocalBooks()
      .then(setLocal)
      .catch(() => setLocal([]));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function onFiles(files: FileList | null) {
    if (!files || !files.length) return;
    setImporting(true);
    setNote(null);
    let ok = 0;
    let skipped = 0;
    const existing = await listLocalBooks();
    for (const f of Array.from(files)) {
      const kind = bookKind(f.name, f.type);
      if (kind === 'other') {
        skipped++;
        continue;
      }
      if (existing.some((b) => b.name === f.name && b.size === f.size)) {
        skipped++;
        continue;
      }
      try {
        await putLocalBook({
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: f.name,
          type: f.type || '',
          size: f.size,
          added: Date.now(),
          blob: f,
        });
        ok++;
      } catch {
        skipped++;
      }
    }
    setImporting(false);
    setNote(
      ok
        ? `أُضيف ${ok} ملف${skipped ? ` · تم تجاهل ${skipped}` : ''} إلى مكتبتك الخاصة على هذا الجهاز.`
        : 'لم يُضف أي ملف. الصيغ المدعومة: PDF وEPUB وTXT.'
    );
    if (inputRef.current) inputRef.current.value = '';
    refresh();
  }

  async function remove(id: string) {
    await deleteLocalBook(id);
    refresh();
  }

  const map = new Map((items ?? []).map((i) => [i.id, i]));
  const rows = history.map(([id, p]) => ({ item: map.get(id), p })).filter((r) => r.item);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
      <div className="flex items-center gap-2">
        <BookOpen className="text-gold" size={20} />
        <h1 className="text-2xl font-extrabold sm:text-3xl">مكتبتي</h1>
      </div>

      {/* private, on-device library */}
      <section className="mt-6 rounded-2xl border border-gold/20 bg-gradient-to-l from-gold/[.07] via-card to-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-gold">
              <Lock size={15} /> مكتبتي الخاصة
            </h2>
            <p className="mt-1 text-xs leading-6 text-muted">
              استورد ملفاتك PDF أو EPUB أو TXT من جهازك، وتُفتح في نفس القارئ مع حجم الخط وأوضاع القراءة
              وحفظ آخر صفحة. الملفات تبقى على جهازك فقط ولا تُرفع إلى أي خادم ولا تدخل المستودع.
            </p>
          </div>
          <div>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".pdf,.epub,.txt,application/pdf,application/epub+zip,text/plain"
              onChange={(e) => onFiles(e.target.files)}
              className="hidden"
              id="local-import"
            />
            <label
              htmlFor="local-import"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gold px-4 py-2 text-xs font-extrabold text-ink transition hover:brightness-110"
            >
              {importing ? <Loader2 className="animate-spin" size={14} /> : <FileUp size={14} />}
              استيراد ملفات
            </label>
          </div>
        </div>

        {note && <p className="mt-3 text-[11px] text-gold/90">{note}</p>}

        {local.length > 0 ? (
          <ul className="mt-4 space-y-2">
            {local.map((b) => (
              <li key={b.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.03] p-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-crimson/15 text-[10px] font-black uppercase text-crimson">
                  {bookKind(b.name, b.type) === 'pdf' ? 'PDF' : bookKind(b.name, b.type) === 'epub' ? 'EPUB' : 'TXT'}
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={`/read/?local=${encodeURIComponent(b.id)}`} className="line-clamp-1 text-sm font-bold hover:text-gold">
                    {prettyName(b.name)}
                  </Link>
                  <span className="text-[11px] text-muted">{fmtSize(b.size)} · على هذا الجهاز</span>
                </div>
                <Link href={`/read/?local=${encodeURIComponent(b.id)}`} className="rounded-full bg-crimson px-3 py-1.5 text-[11px] font-bold text-white">
                  اقرأ
                </Link>
                <button onClick={() => remove(b.id)} aria-label="حذف" className="grid h-8 w-8 place-items-center rounded-full text-muted hover:text-crimson">
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-white/10 p-4 text-center text-[11px] text-muted">
            لا ملفات محلية بعد. اضغط «استيراد ملفات» واختر كتبك من الجهاز.
          </p>
        )}
      </section>

      {/* reading history */}
      <div className="mt-10 flex items-center gap-2">
        <Clock className="text-gold" size={18} />
        <h2 className="text-lg font-extrabold">سجل القراءة</h2>
      </div>

      <div className="mt-4">
        {loading ? (
          <GridSkeleton n={4} />
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-card p-10 text-center">
            <p className="text-base font-bold">لا يوجد سجل قراءة بعد</p>
            <p className="mt-2 text-sm text-muted">افتح أي كتاب من المكتبة وسيظهر هنا مع آخر صفحة وصلت إليها.</p>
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
