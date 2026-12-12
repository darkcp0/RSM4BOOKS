'use client';

import { useCallback, useEffect, useState } from 'react';

const LIST_KEY = 'rsm4books:list';
const PROGRESS_KEY = 'rsm4books:progress';
const EVENT = 'rsm4books:change';

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* storage full or blocked */
  }
}

export interface Progress {
  page: number;
  total: number;
  mode?: 'text' | 'scan' | 'pdf';
  at: number;
}

export function useMyList() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setIds(read<string[]>(LIST_KEY, []));
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggle = useCallback((id: string) => {
    const cur = read<string[]>(LIST_KEY, []);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur];
    write(LIST_KEY, next);
    return next.includes(id);
  }, []);

  return { ids, toggle, has: (id: string) => ids.includes(id) };
}

export function useProgress(id?: string) {
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    if (!id) return;
    const all = read<Record<string, Progress>>(PROGRESS_KEY, {});
    setProgress(all[id] ?? null);
  }, [id]);

  const save = useCallback(
    (p: Progress) => {
      if (!id) return;
      const all = read<Record<string, Progress>>(PROGRESS_KEY, {});
      all[id] = p;
      write(PROGRESS_KEY, all);
      setProgress(p);
    },
    [id]
  );

  return { progress, save };
}

export function allProgress(): Record<string, Progress> {
  return read<Record<string, Progress>>(PROGRESS_KEY, {});
}

export function useHistory() {
  const [entries, setEntries] = useState<[string, Progress][]>([]);
  useEffect(() => {
    const sync = () =>
      setEntries(
        Object.entries(allProgress()).sort((a, b) => (b[1].at ?? 0) - (a[1].at ?? 0))
      );
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return entries;
}
