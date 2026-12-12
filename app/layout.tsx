import type { Metadata } from 'next';
import { Tajawal } from 'next/font/google';
import './globals.css';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';

const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '700', '800'],
  variable: '--font-tajawal',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'RSM4BOOKS | مكتبة رقمية للقراءة',
  description:
    'RSM4BOOKS مكتبة رقمية بأسلوب نتفليكس: روايات وتشويق، مجلات مصورة، وكتب معرفية، مع قارئ مدمج وبحث فوري.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={tajawal.variable}>
      <body className="min-h-screen bg-ink font-sans text-[#E7E9EE] antialiased">
        <Nav />
        <main className="min-h-[70vh]">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
