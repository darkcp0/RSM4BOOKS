'use client';

import { useState } from 'react';
import type { Item } from '@/lib/types';
import { genreLabel } from '@/lib/genres';
import { BASE } from '@/lib/catalog';

const PALETTES: [string, string, string][] = [
  ['#22182B', '#0E0B14', '#D4AF37'],
  ['#14202E', '#0A1119', '#7FB2FF'],
  ['#2A1518', '#12080A', '#E50914'],
  ['#1B2418', '#0B120A', '#9BD17F'],
  ['#231F14', '#120F08', '#E8C766'],
  ['#1A1A26', '#0C0C14', '#A99BFF'],
  ['#122024', '#081214', '#6FE0D0'],
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function Fallback({ item }: { item: Item }) {
  const h = hash(item.id + item.title);
  const [bg, bg2, accent] = PALETTES[h % PALETTES.length];
  return (
    <div
      className="absolute inset-0 flex flex-col justify-between p-3 text-right"
      style={{ background: `radial-gradient(120% 90% at 100% 0%, ${bg} 0%, ${bg2} 70%)` }}
    >
      <div className="flex items-center justify-between">
        <span
          className="rounded px-1.5 py-0.5 text-[9px] font-bold"
          style={{ color: accent, background: accent + '1A' }}
        >
          RSM4BOOKS
        </span>
        <span className="text-[9px] tracking-widest" style={{ color: accent + 'AA' }}>
          {item.year || ''}
        </span>
      </div>
      <div className="mt-2 flex-1">
        <div className="mx-auto mb-2 h-px w-10" style={{ background: accent + '66' }} />
        <div className="line-clamp-4 text-[13px] font-extrabold leading-6 text-white/95">
          {item.title}
        </div>
        <div className="mt-1 line-clamp-2 text-[10px] text-white/55">{item.author}</div>
      </div>
      <div className="flex items-center justify-between text-[9px]">
        <span style={{ color: accent + 'CC' }}>
          {item.genres[0] ? genreLabel(item.genres[0]) : ''}
        </span>
        <span className="text-white/35">★ {item.rating.toFixed(1)}</span>
      </div>
    </div>
  );
}

export default function Cover({
  item,
  className = '',
}: {
  item: Item;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const raw = item.cover;
  const src = raw && !/^https?:/i.test(raw) ? BASE + '/' + raw.replace(/^\/+/, '') : raw;

  return (
    <div className={`relative h-full w-full overflow-hidden bg-card ${className}`}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={item.title}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          onLoad={(e) => {
            const img = e.currentTarget;
            try {
              const c = document.createElement('canvas');
              c.width = 12;
              c.height = 18;
              const ctx = c.getContext('2d');
              if (!ctx) return;
              ctx.drawImage(img, 0, 0, 12, 18);
              const d = ctx.getImageData(0, 0, 12, 18).data;
              let min = 255;
              let max = 0;
              for (let i = 0; i < d.length; i += 4) {
                const v = (d[i] + d[i + 1] + d[i + 2]) / 3;
                if (v < min) min = v;
                if (v > max) max = v;
              }
              if (max - min < 12) setFailed(true);
            } catch {
              /* tainted canvas: keep the image */
            }
          }}
          className="h-full w-full object-cover"
        />
      ) : (
        <Fallback item={item} />
      )}
    </div>
  );
}
