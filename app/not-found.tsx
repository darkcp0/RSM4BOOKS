import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-6 py-28 text-center">
      <h1 className="text-5xl font-black text-gold">404</h1>
      <p className="mt-4 text-lg font-bold">هذه الصفحة غير موجودة</p>
      <Link href="/" className="mt-6 inline-flex rounded-full bg-crimson px-6 py-2.5 text-sm font-extrabold text-white">
        العودة للرئيسية
      </Link>
    </div>
  );
}
