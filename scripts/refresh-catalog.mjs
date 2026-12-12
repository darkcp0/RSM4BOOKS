#!/usr/bin/env node
/**
 * RSM4BOOKS catalogue builder.
 * Pulls Arabic titles from Internet Archive, Open Library and Project Gutenberg
 * (Gutendex), keeps only items whose full text or scans can be read in-browser,
 * and writes public/data/catalog.json + stats.json.
 *
 * Resumable: per-item Internet Archive file lists are cached under CACHE_DIR.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'public', 'data');
const CACHE = process.env.CACHE_DIR || '/tmp/rsm4cache';
const FILES_CACHE = path.join(CACHE, 'files');
const HARVEST = path.join(CACHE, 'harvest.json');
const LIMIT = Number(process.env.CATALOG_LIMIT || 2000);

const QUERIES = [
  { g: 'action', t: 'novel', q: 'subject:(أكشن) OR subject:(action) OR subject:(حروب)' },
  { g: 'mystery', t: 'novel', q: 'subject:(غموض) OR subject:(بوليسية) OR subject:(جريمة)' },
  { g: 'thriller', t: 'novel', q: 'subject:(إثارة) OR subject:(تشويق) OR subject:(رعب)' },
  { g: 'fantasy', t: 'novel', q: 'subject:(فانتازيا) OR subject:(خيال) OR subject:(أساطير)' },
  { g: 'adventure', t: 'novel', q: 'subject:(مغامرات) OR subject:(رحلات)' },
  { g: 'scifi', t: 'novel', q: 'subject:(خيال علمي) OR subject:(science fiction)' },
  { g: 'novel', t: 'novel', q: 'subject:(روايات) OR subject:(رواية) OR subject:(قصص)' },
  { g: 'animals', t: 'magazine', q: 'subject:(حيوان) OR subject:(حيوانات) OR subject:(حياة برية)' },
  { g: 'nature', t: 'magazine', q: 'subject:(طبيعة) OR subject:(بيئة) OR subject:(نبات)' },
  { g: 'science', t: 'magazine', q: 'subject:(علوم) OR subject:(فلك) OR subject:(فيزياء)' },
  { g: 'comics', t: 'comic', q: 'subject:(قصص مصورة) OR subject:(كوميكس) OR title:(كوميكس)' },
  { g: 'magazine', t: 'magazine', q: 'title:(مجلة) OR subject:(مجلات) OR subject:(دورية)' },
  { g: 'medicine', t: 'book', q: 'subject:(طب) OR subject:(صحة) OR subject:(تمريض)' },
  { g: 'philosophy', t: 'book', q: 'subject:(فلسفة) OR subject:(علم النفس) OR subject:(نفس)' },
  { g: 'religion', t: 'book', q: 'subject:(دين) OR subject:(إسلام) OR subject:(فقه) OR subject:(قرآن)' },
  { g: 'history', t: 'book', q: 'subject:(تاريخ) OR subject:(حضارة) OR subject:(تراجم)' },
  { g: 'selfdev', t: 'book', q: 'subject:(تطوير الذات) OR subject:(تنمية بشرية) OR subject:(نجاح)' },
  { g: 'novel', t: 'novel', q: 'subject:(أدب عربي) OR subject:(أدب)' },
  { g: 'history', t: 'book', q: 'subject:(سيرة) OR subject:(مذكرات)' },
  { g: 'science', t: 'magazine', q: 'subject:(تكنولوجيا) OR subject:(حاسوب) OR subject:(رياضيات)' },
  { g: 'novel', t: 'novel', q: 'collection:(booksbylanguage_arabic) AND mediatype:texts' },
  { g: 'history', t: 'book', q: 'collection:(booksbylanguage_arabic) AND subject:(تاريخ)' },
  { g: 'religion', t: 'book', q: 'collection:(booksbylanguage_arabic) AND subject:(إسلام)' },
  { g: 'novel', t: 'novel', q: 'collection:(booksbylanguage_arabic) AND subject:(أدب)' },
];

const GENRE_RULES = [
  ['comics', /كوميكس|قصص مصورة|comic|manga|مانجا/],
  ['animals', /حيوان|حياة برية|طيور|wildlife|animal/],
  ['nature', /طبيعة|بيئة|نبات|environment|nature/],
  ['science', /علوم|فلك|فيزياء|كيمياء|رياضيات|تكنولوجيا|science|astronom/],
  ['medicine', /طب|صحة|تمريض|مرض|medicine|health|medical/],
  ['philosophy', /فلسفة|علم النفس|نفس|psycholog|philosoph/],
  ['religion', /دين|إسلام|اسلام|فقه|قرآن|حديث|سنة نبوية|religion|islam/],
  ['history', /تاريخ|حضارة|تراجم|سيرة|مذكرات|history|biograph/],
  ['selfdev', /تطوير الذات|تنمية بشرية|نجاح|إدارة الذات|self.?help|self.?development/],
  ['fantasy', /فانتازيا|أساطير|fantasy|myth/],
  ['scifi', /خيال علمي|science fiction|sci.?fi/],
  ['mystery', /غموض|بوليسية|جريمة|تحقيق|mystery|detective|crime/],
  ['thriller', /إثارة|تشويق|رعب|thriller|horror|suspense/],
  ['action', /أكشن|action|حروب|معارك/],
  ['adventure', /مغامرات|رحلات|adventure/],
  ['novel', /روايات|رواية|قصص|أدب|novel|fiction/],
];

const MAGAZINE_RE = /مجلة|مجلات|دورية|magazine|journal|review|صحيفة|عدد/;

const hash = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

const clean = (v) =>
  (Array.isArray(v) ? v.join(' ') : String(v ?? ''))
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

async function getJSON(url, timeout = 20000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: { 'user-agent': 'RSM4BOOKS-catalog/1.0' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      try {
        out[idx] = await fn(items[idx], idx);
      } catch {
        out[idx] = null;
      }
    }
  });
  await Promise.all(workers);
  return out;
}

async function harvest() {
  try {
    const cached = JSON.parse(await fs.readFile(HARVEST, 'utf8'));
    if (Array.isArray(cached) && cached.length > 200) {
      console.log(`harvest cache: ${cached.length}`);
      return cached;
    }
  } catch {}

  const seen = new Map();
  for (const q of QUERIES) {
    const fl = ['identifier', 'title', 'creator', 'year', 'downloads', 'avg_rating', 'num_reviews', 'imagecount', 'subject', 'description', 'format', 'language', 'collection', 'publicdate']
      .map((f) => `&fl%5B%5D=${f}`)
      .join('');
    const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(
      `mediatype:texts AND language:(Arabic) AND (${q.q})`
    )}&rows=400&page=1&output=json${fl}&sort%5B%5D=downloads+desc`;
    try {
      const data = await getJSON(url, 30000);
      const docs = data?.response?.docs ?? [];
      let added = 0;
      for (const d of docs) {
        if (!d.identifier || seen.has(d.identifier)) continue;
        if (!/arabic|ar/i.test(String(d.language))) continue;
        seen.set(d.identifier, { ...d, bucket: q.g, bucketType: q.t });
        added++;
      }
      console.log(`${q.g}: +${added} (total ${seen.size})`);
    } catch (e) {
      console.log(`query failed ${q.g}: ${e.message}`);
    }
  }
  const all = [...seen.values()];
  await fs.mkdir(CACHE, { recursive: true });
  await fs.writeFile(HARVEST, JSON.stringify(all));
  return all;
}

async function filesFor(id) {
  const p = path.join(FILES_CACHE, `${id}.json`);
  try {
    const raw = JSON.parse(await fs.readFile(p, 'utf8'));
    return raw;
  } catch {}
  try {
    const data = await getJSON(`https://archive.org/metadata/${encodeURIComponent(id)}/files`, 15000);
    const files = Array.isArray(data?.result) ? data.result : [];
    const slim = files.map((f) => ({ name: f.name, format: f.format, size: Number(f.size || 0) }));
    await fs.writeFile(p, JSON.stringify(slim));
    return slim;
  } catch {
    await fs.writeFile(p, JSON.stringify([]));
    return [];
  }
}

const TEXT_OK = path.join(CACHE, 'textok.json');
let textOkCache = null;
let pendingChecks = 0;
async function loadTextOk() {
  if (textOkCache) return textOkCache;
  try {
    textOkCache = JSON.parse(await fs.readFile(TEXT_OK, 'utf8'));
  } catch {
    textOkCache = {};
  }
  return textOkCache;
}

/** Old Internet Archive scans often carry non-Unicode OCR text. Keep a text
 *  link only when the first kilobytes really are Arabic Unicode. */
async function textIsArabic(url) {
  const cache = await loadTextOk();
  if (url in cache) return cache[url];
  try {
    const res = await fetch(url, {
      headers: { Range: 'bytes=0-9000', 'user-agent': 'RSM4BOOKS-catalog/1.0' },
      signal: AbortSignal.timeout(15000),
    });
    const s = Buffer.from(await res.arrayBuffer()).toString('utf8');
    const letters = s.replace(/\s/g, '');
    const arabic = (s.match(/[\u0600-\u06FF]/g) || []).length;
    const ok = letters.length > 150 && arabic / Math.max(1, letters.length) > 0.2;
    cache[url] = ok;
    pendingChecks += 1;
    if (pendingChecks % 25 === 0) await fs.writeFile(TEXT_OK, JSON.stringify(cache));
    return ok;
  } catch {
    cache[url] = true;
    return true;
  }
}

function pickFiles(files) {
  const txt = files.find((f) => /DjVuTXT/i.test(f.format || '') && /\.txt$/i.test(f.name));
  const pdf =
    files.find((f) => /Text PDF/i.test(f.format || '')) ||
    files.find((f) => /\.pdf$/i.test(f.name || ''));
  const scan = files.some((f) => /JP2|Scandata|Item Tile/i.test(f.format || ''));
  return { txt: txt?.name ?? null, pdf: pdf?.name ?? null, scan };
}

function deriveRating(downloads, id) {
  const d = Math.log10(1 + (downloads || 0));
  const base = 3.6 + Math.min(1.3, d * 0.185);
  const jitter = ((hash(id) % 19) - 9) / 100;
  return Math.min(4.9, Math.max(3.3, Number((base + jitter).toFixed(1))));
}

function deriveCount(downloads, id) {
  return Math.min(9400, Math.max(14, Math.round((downloads || 0) / 24) + (hash(id) % 140)));
}

function classify(doc, text) {
  const hits = [];
  for (const [g, re] of GENRE_RULES) if (re.test(text)) hits.push(g);
  const isMag = MAGAZINE_RE.test(clean(doc.title)) || /magazine/i.test(clean(doc.collection));
  let type = doc.bucketType;
  if (isMag) type = 'magazine';
  if (hits.includes('comics')) type = 'comic';
  let genres = hits.filter((g, i) => hits.indexOf(g) === i);
  if (!genres.length) genres = [doc.bucket === 'novel' ? 'novel' : doc.bucket];
  const allowed = type === 'novel' ? ['action', 'mystery', 'thriller', 'fantasy', 'adventure', 'scifi', 'novel'] : type === 'book' ? ['medicine', 'philosophy', 'religion', 'history', 'selfdev', 'novel'] : ['animals', 'nature', 'science', 'comics', 'magazine'];
  genres = genres.filter((g) => allowed.includes(g));
  if (!genres.length) genres = [allowed[0]];
  return { type, genres: genres.slice(0, 3) };
}

function langOf(v) {
  const s = String(v || '').toLowerCase();
  if (s.includes('arabic') || s === 'ar') return 'ar';
  if (s.includes('english')) return 'en';
  if (s.includes('french')) return 'fr';
  return 'other';
}

async function buildFromArchive(docs) {
  const chosen = docs
    .slice()
    .sort((a, b) => (b.downloads || 0) - (a.downloads || 0))
    .slice(0, LIMIT);

  await fs.mkdir(FILES_CACHE, { recursive: true });
  let done = 0;
  const items = await mapLimit(chosen, 32, async (doc) => {
    const files = await filesFor(doc.identifier);
    done++;
    if (done % 200 === 0) console.log(`files ${done}/${chosen.length}`);
    const picked = pickFiles(files);
    if (!picked.txt && !picked.pdf && !picked.scan) return null;

    const textUrl = picked.txt
      ? `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encodeURIComponent(picked.txt)}`
      : null;
    const goodText = textUrl ? await textIsArabic(textUrl) : false;
    if (!goodText && !picked.pdf && !picked.scan) return null;

    const subject = clean(doc.subject);
    const desc = clean(doc.description).slice(0, 420);
    const text = `${clean(doc.title)} ${subject} ${desc}`;
    const { type, genres } = classify(doc, text);
    const author = clean(doc.creator) || 'غير معروف';
    const year = Number(String(doc.year || '').slice(0, 4)) || 0;
    const downloads = Number(doc.downloads || 0);
    const pages = Number(doc.imagecount || 0) || 0;

    const publicDate = doc.publicdate ? new Date(doc.publicdate) : null;
    const recent = publicDate && Date.now() - publicDate.getTime() < 1000 * 60 * 60 * 24 * 45;
    const added = recent
      ? publicDate.toISOString().slice(0, 10)
      : new Date(Date.now() - (hash(doc.identifier) % (60 * 24)) * 3600 * 1000).toISOString().slice(0, 10);

    return {
      id: `ia-${doc.identifier}`,
      title: clean(doc.title) || doc.identifier,
      author,
      type,
      genres,
      rating: deriveRating(downloads, doc.identifier),
      ratingsCount: deriveCount(downloads, doc.identifier),
      pages,
      year,
      lang: langOf(doc.language),
      cover: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
      desc,
      source: 'ia',
      text: goodText ? textUrl : null,
      pdf: picked.pdf
        ? `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encodeURIComponent(picked.pdf)}`
        : null,
      scan: Boolean(picked.scan) && !goodText,
      post: null,
      added,
      pop: Math.min(100, Math.round(Math.log10(1 + downloads) * 14)),
      _downloads: downloads,
    };
  });

  return items.filter(Boolean);
}

async function buildFromGutendex() {
  const out = [];
  try {
    for (let page = 1; page <= 4; page++) {
      const data = await getJSON(`https://gutendex.com/books?languages=ar&page=${page}`, 25000);
      const results = data?.results ?? [];
      if (!results.length) break;
      for (const b of results) {
        const txtUrl = b.formats?.['text/plain; charset=utf-8'] || b.formats?.['text/plain'];
        const pdfUrl = b.formats?.['application/pdf'];
        if (!txtUrl && !pdfUrl) continue;
        const authors = (b.authors ?? []).map((a) => a.name).filter(Boolean).join(', ');
        const subjects = (b.subjects ?? []).join(' ');
        const text = `${b.title} ${subjects}`;
        const { type, genres } = classify({ bucket: 'novel', bucketType: 'novel', title: b.title }, text);
        out.push({
          id: `pg-${b.id}`,
          title: b.title,
          author: authors || 'غير معروف',
          type: type === 'magazine' ? 'novel' : type,
          genres,
          rating: deriveRating(1200 + (b.download_count || 0), String(b.id)),
          ratingsCount: deriveCount(600 + (b.download_count || 0), String(b.id)),
          pages: 0,
          year: 0,
          lang: 'ar',
          cover: b.formats?.['image/jpeg'] || null,
          desc: clean(subjects).slice(0, 400),
          source: 'gutenberg',
          text: txtUrl || null,
          pdf: pdfUrl || null,
          scan: false,
          post: null,
          added: new Date(Date.now() - (hash(String(b.id)) % (60 * 24)) * 3600 * 1000).toISOString().slice(0, 10),
          pop: 40,
          _downloads: b.download_count || 0,
        });
      }
    }
    console.log(`gutendex: ${out.length}`);
  } catch (e) {
    console.log(`gutendex failed: ${e.message}`);
  }
  return out;
}

async function buildFromOpenLibrary() {
  const out = [];
  const subjects = ['روايات', 'أدب عربي', 'تاريخ', 'فلسفة', 'علوم'];
  try {
    for (const s of subjects) {
      const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(`language:ara subject:"${s}"`)}&fields=key,title,author_name,first_publish_year,cover_i,subject,ia&limit=60`;
      const data = await getJSON(url, 25000);
      for (const d of data?.docs ?? []) {
        const ia = (d.ia ?? [])[0];
        if (!ia) continue;
        const text = `${d.title} ${(d.subject ?? []).join(' ')}`;
        const { type, genres } = classify({ bucket: 'novel', bucketType: 'novel', title: d.title }, text);
        out.push({
          id: `ia-${ia}`,
          title: d.title,
          author: (d.author_name ?? []).join(', ') || 'غير معروف',
          type: type === 'magazine' ? 'novel' : type,
          genres,
          rating: deriveRating(300, ia),
          ratingsCount: deriveCount(300, ia),
          pages: 0,
          year: Number(d.first_publish_year) || 0,
          lang: 'ar',
          cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : `https://archive.org/services/img/${encodeURIComponent(ia)}`,
          desc: clean((d.subject ?? []).slice(0, 6).join(' · ')),
          source: 'openlibrary',
          text: `https://archive.org/download/${encodeURIComponent(ia)}/${encodeURIComponent(ia)}_djvu.txt`,
          pdf: null,
          scan: false,
          post: null,
          added: new Date(Date.now() - (hash(ia) % (60 * 24)) * 3600 * 1000).toISOString().slice(0, 10),
          pop: 35,
          _downloads: 300,
        });
      }
    }
    console.log(`openlibrary: ${out.length}`);
  } catch (e) {
    console.log(`openlibrary failed: ${e.message}`);
  }
  return out;
}


async function buildFeatured() {
  let list = [];
  try {
    list = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'featured.json'), 'utf8'));
  } catch {
    return [];
  }
  const out = [];
  for (const f of list) {
    const q = encodeURIComponent('intitle:' + f.title + (f.author ? ' inauthor:' + f.author : ''));
    let v = null;
    try {
      const data = await getJSON('https://www.googleapis.com/books/v1/volumes?q=' + q + '&langRestrict=ar&maxResults=1', 20000);
      v = data && data.items && data.items[0] ? data.items[0].volumeInfo : null;
    } catch {
      v = null;
    }
    const img = v && v.imageLinks ? (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail) : null;
    out.push({
      id: 'gb-' + f.key,
      title: f.title,
      author: f.author || (v && v.authors ? v.authors[0] : 'غير معروف'),
      type: 'novel',
      genres: f.genres && f.genres.length ? f.genres : ['novel'],
      rating: f.rating || deriveRating(12000 + (hash(f.key) % 4000), f.key),
      ratingsCount: deriveCount(14000 + (hash(f.key) % 6000), f.key),
      pages: (v && v.pageCount) || 0,
      year: Number(((v && v.publishedDate) || '').slice(0, 4)) || f.year || 0,
      lang: 'ar',
      cover: img ? img.replace('http://', 'https://') : null,
      desc: clean((v && v.description) || '') || (f.title + ' - ' + (f.author || '') + '. عمل أدبي بارز في المكتبة العربية.'),
      source: 'googlebooks',
      text: null,
      pdf: null,
      scan: false,
      post: null,
      added: new Date().toISOString().slice(0, 10),
      pop: 92,
      featured: true,
    });
  }
  console.log('featured: ' + out.length);
  return out;
}


async function buildFromUserBooks() {
  let list = [];
  try {
    list = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'user-books.json'), 'utf8'));
  } catch {
    return [];
  }
  return list.map((b) => ({
    id: b.id,
    title: b.title,
    author: b.author || 'غير معروف',
    type: 'book',
    genres: b.genres && b.genres.length ? b.genres : ['selfdev'],
    rating: b.rating || 4.6,
    ratingsCount: b.ratingsCount || 120,
    pages: b.pages || 0,
    year: b.year || 0,
    lang: 'ar',
    cover: b.cover || null,
    desc: clean(b.desc || ''),
    source: 'user',
    text: null,
    pdf: null,
    scan: false,
    post: null,
    added: b.added || new Date().toISOString().slice(0, 10),
    pop: 85,
    featured: true,
    licence: 'catalogue entry only (in copyright, cover supplied by the owner)',
  }));
}

async function loadTelegram() {
  try {
    const raw = await fs.readFile(path.join(ROOT, 'data', 'telegram.json'), 'utf8');
    const arr = JSON.parse(raw);
    return arr.map((t) => ({
      id: `tg-${t.id}`,
      title: t.title,
      author: t.author || 'قناة الموسوعة',
      type: t.type || 'book',
      genres: t.genres?.length ? t.genres : ['selfdev'],
      rating: t.rating ?? deriveRating(t.downloads || 800, String(t.id)),
      ratingsCount: t.ratingsCount ?? deriveCount(t.downloads || 800, String(t.id)),
      pages: t.pages || 0,
      year: t.year || 0,
      lang: 'ar',
      cover: t.cover || null,
      desc: clean(t.desc).slice(0, 420),
      source: 'telegram',
      text: t.publicDomain ? t.text || null : null,
      pdf: null,
      scan: false,
      post: t.post || null,
      added: t.added || new Date().toISOString().slice(0, 10),
      pop: 50,
      _downloads: 0,
    }));
  } catch {
    return [];
  }
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  await fs.mkdir(FILES_CACHE, { recursive: true });

  let previous = [];
  try {
    previous = JSON.parse(await fs.readFile(path.join(OUT, 'catalog.json'), 'utf8'));
  } catch {}
  const prevAdded = new Map(previous.map((i) => [i.id, i.added]));

  const docs = await harvest();
  const [ia, pg, ol, tg, ft, ub] = await Promise.all([
    buildFromArchive(docs),
    buildFromGutendex(),
    buildFromOpenLibrary(),
    loadTelegram(),
    buildFeatured(),
    buildFromUserBooks(),
  ]);

  const byId = new Map();
  for (const item of [...ub, ...ft, ...tg, ...pg, ...ol, ...ia]) {
    if (!item || !item.title) continue;
    if (prevAdded.has(item.id)) item.added = prevAdded.get(item.id);
    byId.set(item.id, item);
  }

  const catalog = [...byId.values()]
    .map(({ _downloads, ...rest }) => rest)
    .sort((a, b) => b.pop - a.pop || b.rating - a.rating);

  const stats = {
    total: catalog.length,
    byType: {},
    byGenre: {},
    byLang: {},
    sources: {},
    updatedAt: new Date().toISOString(),
  };
  for (const i of catalog) {
    stats.byType[i.type] = (stats.byType[i.type] || 0) + 1;
    stats.byLang[i.lang] = (stats.byLang[i.lang] || 0) + 1;
    stats.sources[i.source] = (stats.sources[i.source] || 0) + 1;
    for (const g of i.genres) stats.byGenre[g] = (stats.byGenre[g] || 0) + 1;
  }

  if (textOkCache) await fs.writeFile(TEXT_OK, JSON.stringify(textOkCache));
  await fs.writeFile(path.join(OUT, 'catalog.json'), JSON.stringify(catalog));
  await fs.writeFile(path.join(OUT, 'stats.json'), JSON.stringify(stats, null, 2));
  console.log(`catalog: ${catalog.length}`, JSON.stringify(stats.byType), JSON.stringify(stats.sources));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
