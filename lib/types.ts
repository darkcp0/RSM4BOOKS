export type ItemType = 'novel' | 'book' | 'magazine' | 'comic';

export interface Item {
  id: string;
  title: string;
  author: string;
  type: ItemType;
  genres: string[];
  rating: number;
  ratingsCount: number;
  pages: number;
  year: number;
  lang: string;
  cover?: string | null;
  desc: string;
  source: 'ia' | 'gutenberg' | 'openlibrary' | 'telegram' | 'googlebooks' | 'abjjad' | 'user' | 'wikisource';
  text?: string | null;
  pdf?: string | null;
  scan?: boolean;
  post?: string | null;
  added: string;
  pop: number;
  featured?: boolean;
  licence?: string;
}

export interface CatalogStats {
  total: number;
  byType: Record<string, number>;
  byGenre: Record<string, number>;
  byLang: Record<string, number>;
  sources: Record<string, number>;
  updatedAt: string;
}
