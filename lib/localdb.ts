'use client';

export interface LocalBook {
  id: string;
  name: string;
  type: string;
  size: number;
  added: number;
  blob: Blob;
}

const DB_NAME = 'rsm4books-local';
const STORE = 'books';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putLocalBook(book: LocalBook): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(book);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function listLocalBooks(): Promise<LocalBook[]> {
  const db = await openDB();
  const items = await new Promise<LocalBook[]>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve((req.result as LocalBook[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return items.sort((a, b) => b.added - a.added);
}

export async function getLocalBook(id: string): Promise<LocalBook | undefined> {
  const db = await openDB();
  const item = await new Promise<LocalBook | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(id);
    req.onsuccess = () => resolve(req.result as LocalBook | undefined);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return item;
}

export async function deleteLocalBook(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export function bookKind(name: string, type: string): 'pdf' | 'epub' | 'text' | 'other' {
  const n = name.toLowerCase();
  if (n.endsWith('.pdf') || type === 'application/pdf') return 'pdf';
  if (n.endsWith('.epub') || type === 'application/epub+zip') return 'epub';
  if (n.endsWith('.txt') || type.startsWith('text/')) return 'text';
  return 'other';
}

export function prettyName(name: string): string {
  return name.replace(/\.(pdf|epub|txt)$/i, '').replace(/[_]+/g, ' ').trim();
}
