'use client';

import { useEffect, useState } from 'react';
import { loadCatalog } from './catalog';
import type { Item } from './types';

export function useCatalog() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadCatalog()
      .then((d) => alive && setItems(d))
      .catch((e) => alive && setError(String(e)));
    return () => {
      alive = false;
    };
  }, []);

  return { items, loading: !items && !error, error };
}
