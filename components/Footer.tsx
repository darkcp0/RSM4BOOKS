import Link from 'next/link';
import { BookOpen } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-white/5 bg-[#080A0E]">
      <div className="mx-auto grid max-w-[1600px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-crimson/15 text-crimson">
              <BookOpen size={18} />
            </span>
            <span className="text-lg font-extrabold">
              <span className="text-gold">RSM4</span>
              <span className="text-crimson">BOOKS</span>
            </span>
          </div>
          <p className="mt-3 max-w-sm text-sm leading-7 text-muted">
            مكتبة رقمية للقراءة: روايات وتشويق، مجلات مصورة، وكتب معرفية. النصوص الكاملة تُعرض فقط
            للكتب المتاحة في الملك العام أو المرخّصة بشكل مفتوح.
          </p>
        </div>
        <div className="text-sm">
          <div className="mb-3 font-bold text-white/90">تنقّل</div>
          <ul className="space-y-2 text-muted">
            <li><Link href="/" className="hover:text-gold">الرئيسية</Link></li>
            <li><Link href="/search/" className="hover:text-gold">استكشاف المكتبة</Link></li>
            <li><Link href="/list/" className="hover:text-gold">قائمتي</Link></li>
            <li><Link href="/library/" className="hover:text-gold">مكتبتي وسجل القراءة</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <div className="mb-3 font-bold text-white/90">المصادر</div>
          <ul className="space-y-2 text-muted">
            <li><a href="https://openlibrary.org" target="_blank" rel="noreferrer" className="hover:text-gold">Open Library</a></li>
            <li><a href="https://www.gutenberg.org" target="_blank" rel="noreferrer" className="hover:text-gold">Project Gutenberg</a></li>
            <li><a href="https://archive.org" target="_blank" rel="noreferrer" className="hover:text-gold">Internet Archive</a></li>
            <li><a href="https://www.hindawi.org" target="_blank" rel="noreferrer" className="hover:text-gold">مؤسسة هنداوي</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/5 py-5 text-center text-xs text-muted/70">
        RSM4BOOKS · تحديث تلقائي يومي للفهرس · {new Date().getFullYear()}
      </div>
    </footer>
  );
}
