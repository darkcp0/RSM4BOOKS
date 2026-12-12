import type { CatalogStats, Item } from './types';

export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

let cache: Promise<Item[]> | null = null;

export function loadCatalog(): Promise<Item[]> {
  if (!cache) {
    cache = fetch(`${BASE}/data/catalog.json`)
      .then((r) => {
        if (!r.ok) throw new Error('catalog ' + r.status);
        return r.json();
      })
      .then((d: Item[]) => d)
      .catch((e) => {
        cache = null;
        throw e;
      });
  }
  return cache;
}

let statsCache: Promise<CatalogStats> | null = null;
export function loadStats(): Promise<CatalogStats> {
  if (!statsCache) statsCache = fetch(`${BASE}/data/stats.json`).then((r) => r.json());
  return statsCache;
}

export function findItem(items: Item[] | null | undefined, id: string | null): Item | undefined {
  if (!id || !items) return undefined;
  return items.find((i) => i.id === id);
}

export function fmtCount(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.0', '') + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'k';
  return String(n);
}

export function readHref(item: Item): string {
  return `/read/?id=${encodeURIComponent(item.id)}`;
}

export function titleHref(item: Item): string {
  return `/title/?id=${encodeURIComponent(item.id)}`;
}

export function isReadable(item: Item): boolean {
  return Boolean(item.text || item.pdf || item.scan);
}
