import type { ItemType } from './types';

export interface GenreDef {
  key: string;
  label: string;
  type: ItemType;
  emoji: string;
}

export const GENRES: GenreDef[] = [
  { key: 'action', label: 'أكشن', type: 'novel', emoji: '⚔️' },
  { key: 'mystery', label: 'غموض', type: 'novel', emoji: '🕵️' },
  { key: 'thriller', label: 'إثارة', type: 'novel', emoji: '🔥' },
  { key: 'fantasy', label: 'فانتازيا', type: 'novel', emoji: '🐉' },
  { key: 'adventure', label: 'مغامرات', type: 'novel', emoji: '🧭' },
  { key: 'scifi', label: 'خيال علمي', type: 'novel', emoji: '🚀' },
  { key: 'animals', label: 'حيوانات وحياة برية', type: 'magazine', emoji: '🦁' },
  { key: 'nature', label: 'الطبيعة', type: 'magazine', emoji: '🌿' },
  { key: 'science', label: 'العلوم والفضاء', type: 'magazine', emoji: '🔭' },
  { key: 'comics', label: 'قصص مصورة', type: 'comic', emoji: '💥' },
  { key: 'medicine', label: 'الطب والصحة', type: 'book', emoji: '🩺' },
  { key: 'philosophy', label: 'الفلسفة وعلم النفس', type: 'book', emoji: '🧠' },
  { key: 'religion', label: 'الدين', type: 'book', emoji: '🕌' },
  { key: 'history', label: 'التاريخ', type: 'book', emoji: '🏛️' },
  { key: 'selfdev', label: 'تطوير الذات', type: 'book', emoji: '🌱' },
  { key: 'novel', label: 'روايات', type: 'novel', emoji: '📖' },
  { key: 'magazine', label: 'مجلات', type: 'magazine', emoji: '📰' },
];

export const GENRE_LABEL: Record<string, string> = Object.fromEntries(
  GENRES.map((g) => [g.key, g.label])
);

export const TYPE_LABEL: Record<string, string> = {
  novel: 'رواية',
  book: 'كتاب',
  magazine: 'مجلة',
  comic: 'قصة مصورة',
};

export function genreLabel(key: string): string {
  return GENRE_LABEL[key] ?? key;
}
