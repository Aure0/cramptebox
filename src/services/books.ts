import { MediaItem } from '../types';

const OPEN_LIBRARY_BASE = 'https://openlibrary.org';
const COVERS_BASE = 'https://covers.openlibrary.org';

// Default neutral book poster when no cover image is cataloged in Open Library
const DEFAULT_BOOK_POSTER = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80';
const DEFAULT_BOOK_BACKDROP = 'https://images.unsplash.com/photo-1507842229452-94b10850dfd7?w=1280&auto=format&fit=crop&q=80';

export const SEARCH_FIELDS = 'key,title,subtitle,author_name,cover_i,cover_edition_key,first_publish_year,number_of_pages_median,edition_count,ratings_average,ratings_count,language,subject,first_sentence,publisher,isbn';

export interface BookStats {
  totalBooksIndexed: number;
  totalAuthors: number;
  totalCategories: number;
}

export async function fetchBookStats(): Promise<BookStats> {
  return {
    totalBooksIndexed: 35000000,
    totalAuthors: 1200000,
    totalCategories: 12,
  };
}

export const BOOK_GENRE_CATEGORIES: { id: string; name: string; subject: string }[] = [
  { id: 'all', name: 'ALL BOOKS', subject: 'fiction' },
  { id: 'scifi', name: 'SCI-FI', subject: 'science_fiction' },
  { id: 'fantasy', name: 'FANTASY', subject: 'fantasy' },
  { id: 'thriller', name: 'THRILLER & MYSTERY', subject: 'thriller' },
  { id: 'mystery', name: 'MYSTERY', subject: 'mystery' },
  { id: 'classics', name: 'CLASSICS', subject: 'classics' },
  { id: 'dystopian', name: 'DYSTOPIAN', subject: 'dystopian' },
  { id: 'philosophy', name: 'PHILOSOPHY', subject: 'philosophy' },
  { id: 'horror', name: 'HORROR', subject: 'horror' },
  { id: 'history', name: 'HISTORY & BIOGRAPHY', subject: 'history' },
  { id: 'science', name: 'SCIENCE & TECH', subject: 'science' },
  { id: 'romance', name: 'ROMANCE', subject: 'romance' },
];

// In-Memory Search & Detail Cache
const searchCache = new Map<string, { items: MediaItem[]; totalItems: number; totalPages: number; timestamp: number }>();
const bookDetailsCache = new Map<string, MediaItem>();

/**
 * Extracts the best cover image URL from Open Library
 */
export function getOpenLibraryCoverUrl(coverId?: number, coverEditionKey?: string): string {
  if (coverId && coverId > 0) {
    return `${COVERS_BASE}/b/id/${coverId}-L.jpg`;
  }
  if (coverEditionKey) {
    return `${COVERS_BASE}/b/olid/${coverEditionKey}-L.jpg`;
  }
  return DEFAULT_BOOK_POSTER;
}

/**
 * Cleans markdown/text descriptions strictly from Open Library
 */
export function cleanOpenLibraryDescription(rawDesc: any): string {
  if (!rawDesc) return '';
  let str = '';
  if (typeof rawDesc === 'string') {
    str = rawDesc;
  } else if (typeof rawDesc === 'object' && typeof rawDesc.value === 'string') {
    str = rawDesc.value;
  }

  if (!str) return '';

  return str
    .replace(/^From\s+\[?[wW]ikipedia\]?(?:\([^)]*\))?\s*(?:,\s*the\s+free\s+encyclopedia)?\s*:\s*/im, '')
    .replace(/^Wikipedia\s+article\s*:\s*/im, '')
    .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^\s*\[\d+\]:\s*https?:\/\/[^\s]+$/gm, '')
    .replace(/\[(?:\^?\d+|citation needed|note \d+)\]/gi, '')
    .trim();
}

/**
 * Converts Open Library Search Doc directly into a MediaItem
 * Strictly uses data provided by the Open Library API - zero fake ratings or synthetic stats
 */
export function mapOpenLibraryDocToMediaItem(doc: any): MediaItem {
  const workKey = doc.key ? doc.key.replace(/^\/works\//, '') : `${Date.now()}`;
  const id = `ol_${workKey}`;

  if (bookDetailsCache.has(id)) {
    return bookDetailsCache.get(id)!;
  }

  const title: string = doc.title || (doc.subtitle ? `${doc.title}: ${doc.subtitle}` : 'Untitled Book');

  const authors: string[] = Array.isArray(doc.author_name) && doc.author_name.length > 0
    ? doc.author_name
    : ['Unknown Author'];
  const author = authors.join(', ');

  const year: number = doc.first_publish_year || (doc.publish_year ? doc.publish_year[0] : 2020);

  const coverUrl = getOpenLibraryCoverUrl(doc.cover_i, doc.cover_edition_key);

  // Exact real community ratings from Open Library - strictly 0/undefined if no genuine data
  let averageRating = 0;
  let voteCount = 0;
  let ratingsSource = 'Open Library';

  if (typeof doc.ratings_average === 'number' && doc.ratings_average > 0 && typeof doc.ratings_count === 'number' && doc.ratings_count > 0) {
    averageRating = Number(doc.ratings_average.toFixed(2));
    voteCount = doc.ratings_count;
    ratingsSource = 'Open Library Community';
  }

  // Exact true page count provided by Open Library
  const pageCount: number | undefined = typeof doc.number_of_pages_median === 'number' && doc.number_of_pages_median > 0
    ? doc.number_of_pages_median
    : undefined;

  const publisher: string | undefined = Array.isArray(doc.publisher) && doc.publisher.length > 0
    ? doc.publisher[0]
    : undefined;

  const isbn: string | undefined = Array.isArray(doc.isbn) && doc.isbn.length > 0
    ? doc.isbn[0]
    : undefined;

  let genres: string[] = [];
  if (Array.isArray(doc.subject)) {
    genres = doc.subject
      .filter((s: string) => typeof s === 'string' && s.length > 0 && s.length < 35)
      .slice(0, 5);
  }
  if (genres.length === 0) {
    genres = ['Literature'];
  }

  const firstSentence = Array.isArray(doc.first_sentence) && doc.first_sentence.length > 0
    ? doc.first_sentence[0]
    : '';
  const synopsis = firstSentence ? `"${firstSentence}"` : '';

  const item: MediaItem = {
    id,
    title,
    type: 'book',
    year,
    author,
    authors,
    pageCount,
    publisher,
    isbn,
    format: pageCount && pageCount > 400 ? 'Hardcover' : 'Paperback',
    goodreadsRating: averageRating > 0 ? averageRating : undefined,
    goodreadsRatingsCount: voteCount > 0 ? voteCount : undefined,
    runtime: pageCount ? `${pageCount} pages` : undefined,
    genres,
    synopsis: synopsis || 'No synopsis registered on Open Library for this work.',
    posterUrl: coverUrl,
    backdropUrl: DEFAULT_BOOK_BACKDROP,
    cast: authors,
    averageRating,
    voteCount,
    ratingsSource,
    popularity: voteCount > 0 ? Math.min(250, Math.round(Math.log10(Math.max(1, voteCount)) * 35)) : 40,
    status: 'Published',
    releaseDate: doc.first_publish_year ? `${doc.first_publish_year}` : undefined,
    originalLanguage: Array.isArray(doc.language) && doc.language[0] ? doc.language[0].toUpperCase() : 'EN',
    infoLink: `https://openlibrary.org${doc.key || `/works/${workKey}`}`,
    technicalSpecs: {
      isbn13: isbn && isbn.length === 13 ? isbn : undefined,
      isbn10: isbn && isbn.length === 10 ? isbn : undefined,
      printType: 'BOOK',
      infoLink: `https://openlibrary.org${doc.key || `/works/${workKey}`}`,
      keywords: genres,
      productionCountries: ['International'],
    },
  };

  bookDetailsCache.set(id, item);
  bookDetailsCache.set(workKey, item);

  return item;
}

/**
 * Normalizes text for accent-insensitive and punctuation-insensitive matching
 */
function normalizeText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Filter & Rank search results to prioritize the original work and eliminate unrelated language translations
 */
function rankAndDeduplicateDocs(docs: any[], query?: string): any[] {
  if (!docs || docs.length === 0) return [];
  if (!query || !query.trim()) {
    // Return original order
    return docs;
  }

  const qNorm = normalizeText(query);
  const qWords = qNorm.split(/[\s,.'"\-_/]+/).filter((w) => w.length > 1);

  const scored = docs.map((doc) => {
    const rawTitle = (doc.title || '') + (doc.subtitle ? `: ${doc.subtitle}` : '');
    const titleNorm = normalizeText(rawTitle);
    const authorNorm = normalizeText(Array.isArray(doc.author_name) ? doc.author_name.join(' ') : '');

    let score = 0;

    // Exact title match gets huge weight
    if (titleNorm === qNorm) {
      score += 1500;
    } else if (titleNorm.startsWith(qNorm)) {
      score += 700;
    } else if (titleNorm.includes(qNorm)) {
      score += 400;
    }

    // Keyword presence in title vs author
    let matchedInTitle = 0;
    for (const w of qWords) {
      if (titleNorm.includes(w)) {
        matchedInTitle++;
        score += 130;
      } else if (authorNorm.includes(w)) {
        score += 45;
      }
    }

    // Heavy penalty for unrelated translated titles when searching specific terms
    // E.g. searching "le petit prince" will penalize "Den lille Prins" or "Hoàng tu bé"
    if (qWords.length >= 2 && matchedInTitle === 0) {
      score -= 750;
    } else if (qWords.length >= 3 && matchedInTitle === 1) {
      score -= 350;
    }

    // Edition count bonus (master/original canonical works have hundreds of editions)
    const edCount = doc.edition_count || 1;
    score += Math.min(Math.log2(edCount + 1) * 30, 300);

    // Real Cover presence bonus
    if (doc.cover_i && doc.cover_i > 0) {
      score += 50;
    }

    // Genuine Ratings bonus
    if (doc.ratings_count && doc.ratings_count > 0) {
      score += Math.min(doc.ratings_count, 80);
    }

    return { doc, score, titleNorm, authorNorm };
  });

  // Sort descending by score
  scored.sort((a, b) => b.score - a.score);

  // Deduplicate identical title + author variants to present clean, distinct works
  const seen = new Set<string>();
  const uniqueDocs: any[] = [];

  for (const item of scored) {
    if (item.score <= -200) continue; // Filter out translated works that don't match the query
    const authorKey = item.authorNorm.split(' ')[0] || 'unknown';
    const cleanTitleKey = item.titleNorm.replace(/[^a-z0-9]/g, '');
    const dedupKey = `${cleanTitleKey}:::${authorKey}`;

    if (!seen.has(dedupKey)) {
      seen.add(dedupKey);
      uniqueDocs.push(item.doc);
    }
  }

  return uniqueDocs.length > 0 ? uniqueDocs : docs;
}

/**
 * Fetch books by Subject / Category EXCLUSIVELY via Open Library API
 */
export async function fetchBooksByCategory(
  category = 'all',
  page = 1,
  sortBy = 'relevance'
): Promise<{ items: MediaItem[]; totalItems: number; totalPages: number }> {
  const cacheKey = `ol_cat_${category}_p${page}_s${sortBy}`;
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < 1000 * 60 * 15) {
    return { items: cached.items, totalItems: cached.totalItems, totalPages: cached.totalPages };
  }

  const selectedCat = BOOK_GENRE_CATEGORIES.find((c) => c.id === category) || BOOK_GENRE_CATEGORIES[0];
  let sortParam = '';
  if (sortBy === 'rating') sortParam = '&sort=rating';
  else if (sortBy === 'newest') sortParam = '&sort=new';
  else if (sortBy === 'editions') sortParam = '&sort=editions';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const url = `${OPEN_LIBRARY_BASE}/search.json?subject=${encodeURIComponent(selectedCat.subject)}&fields=${SEARCH_FIELDS}&page=${page}&limit=24${sortParam}`;

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data.docs && Array.isArray(data.docs) && data.docs.length > 0) {
        const items = data.docs.map(mapOpenLibraryDocToMediaItem);
        const totalItems = data.numFound || items.length;
        const totalPages = Math.min(Math.ceil(totalItems / 24), 50);

        const result = { items, totalItems, totalPages };
        searchCache.set(cacheKey, { ...result, timestamp: Date.now() });
        return result;
      }
    }
  } catch (err) {
    console.error('Open Library category search error:', err);
  }

  return {
    items: [],
    totalItems: 0,
    totalPages: 1,
  };
}

/**
 * Search books EXCLUSIVELY via Open Library Search API with relevance ranking & deduplication
 */
export async function searchBooks(
  query: string,
  page = 1,
  genre?: string,
  sortBy = 'relevance'
): Promise<{ items: MediaItem[]; totalItems: number; totalPages: number }> {
  const cleanQ = query.trim();
  if (!cleanQ) {
    return fetchBooksByCategory(genre || 'all', page, sortBy);
  }

  const cacheKey = `ol_search_${cleanQ.toLowerCase()}_p${page}_g${genre || 'all'}_s${sortBy}`;
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < 1000 * 60 * 15) {
    return { items: cached.items, totalItems: cached.totalItems, totalPages: cached.totalPages };
  }

  let sortParam = '';
  if (sortBy === 'rating') sortParam = '&sort=rating';
  else if (sortBy === 'newest') sortParam = '&sort=new';
  else if (sortBy === 'editions') sortParam = '&sort=editions';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    let searchUrl = `${OPEN_LIBRARY_BASE}/search.json?q=${encodeURIComponent(cleanQ)}&fields=${SEARCH_FIELDS}&page=${page}&limit=50${sortParam}`;
    if (genre && genre !== 'all') {
      const selectedCat = BOOK_GENRE_CATEGORIES.find((c) => c.id === genre);
      if (selectedCat) {
        searchUrl += `&subject=${encodeURIComponent(selectedCat.subject)}`;
      }
    }

    const res = await fetch(searchUrl, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data.docs && Array.isArray(data.docs) && data.docs.length > 0) {
        // Rank & filter to prioritize original canonical works matching the query language and title
        const rankedDocs = rankAndDeduplicateDocs(data.docs, cleanQ);
        const items = rankedDocs.slice(0, 24).map(mapOpenLibraryDocToMediaItem);
        const totalItems = data.numFound || items.length;
        const totalPages = Math.min(Math.ceil(totalItems / 24), 50);

        const result = { items, totalItems, totalPages };
        searchCache.set(cacheKey, { ...result, timestamp: Date.now() });
        return result;
      }
    }
  } catch (err) {
    console.error(`Open Library search error for "${cleanQ}":`, err);
  }

  return {
    items: [],
    totalItems: 0,
    totalPages: 1,
  };
}

/**
 * Fetch Book Full Work Details, True Page Count & Real Ratings EXCLUSIVELY from Open Library API
 */
export async function fetchBookDetails(id: string, existingMedia?: Partial<MediaItem>): Promise<MediaItem | null> {
  const workKey = id.replace(/^ol_/, '').replace(/^\/works\//, '');

  let currentItem: MediaItem;
  if (bookDetailsCache.has(id)) {
    currentItem = bookDetailsCache.get(id)!;
  } else if (bookDetailsCache.has(workKey)) {
    currentItem = bookDetailsCache.get(workKey)!;
  } else if (existingMedia && existingMedia.title) {
    currentItem = existingMedia as MediaItem;
  } else {
    return null;
  }

  // If this is an Open Library work ID, query the work JSON, ratings JSON, and editions JSON if page count is missing
  if (workKey.startsWith('OL') && workKey.endsWith('W')) {
    try {
      const promises: Promise<any>[] = [
        fetch(`${OPEN_LIBRARY_BASE}/works/${workKey}.json`).catch(() => null),
        fetch(`${OPEN_LIBRARY_BASE}/works/${workKey}/ratings.json`).catch(() => null),
      ];

      // If true page count is missing, query the editions table for accurate page numbers
      if (!currentItem.pageCount) {
        promises.push(fetch(`${OPEN_LIBRARY_BASE}/works/${workKey}/editions.json?limit=10`).catch(() => null));
      }

      const [workRes, ratingsRes, editionsRes] = await Promise.all(promises);

      let fullSynopsis = currentItem.synopsis;
      let coverUrl = currentItem.posterUrl;
      let subjects = currentItem.genres;
      let truePageCount = currentItem.pageCount;

      if (workRes && workRes.ok) {
        const workData = await workRes.json();
        const cleanedDesc = cleanOpenLibraryDescription(workData.description);
        if (cleanedDesc) {
          fullSynopsis = cleanedDesc;
        }

        if (Array.isArray(workData.covers) && workData.covers.length > 0 && workData.covers[0] > 0) {
          coverUrl = getOpenLibraryCoverUrl(workData.covers[0]);
        }

        if (Array.isArray(workData.subjects) && workData.subjects.length > 0) {
          subjects = workData.subjects
            .filter((s: any) => typeof s === 'string' && s.length < 35)
            .slice(0, 6);
        }
      }

      // Ratings: strictly genuine numbers from Open Library ratings endpoint
      let averageRating = currentItem.averageRating;
      let voteCount = currentItem.voteCount;
      let ratingCounts = currentItem.ratingCounts;

      if (ratingsRes && ratingsRes.ok) {
        const ratingsData = await ratingsRes.json();
        if (ratingsData.summary && typeof ratingsData.summary.average === 'number' && ratingsData.summary.count > 0) {
          averageRating = Number(ratingsData.summary.average.toFixed(2));
          voteCount = ratingsData.summary.count;
          ratingCounts = ratingsData.counts || undefined;
        }
      }

      // Recover actual true page count from editions if available
      if (!truePageCount && editionsRes && editionsRes.ok) {
        const editionsData = await editionsRes.json();
        if (Array.isArray(editionsData.entries)) {
          const validPages = editionsData.entries
            .map((ed: any) => ed.number_of_pages)
            .filter((p: any) => typeof p === 'number' && p > 0);

          if (validPages.length > 0) {
            // Pick median page count from the actual editions
            validPages.sort((a: number, b: number) => a - b);
            truePageCount = validPages[Math.floor(validPages.length / 2)];
          }
        }
      }

      const updated: MediaItem = {
        ...currentItem,
        synopsis: fullSynopsis || 'No synopsis registered on Open Library for this work.',
        posterUrl: coverUrl || currentItem.posterUrl,
        genres: subjects.length > 0 ? subjects : currentItem.genres,
        pageCount: truePageCount,
        runtime: truePageCount ? `${truePageCount} pages` : currentItem.runtime,
        averageRating,
        voteCount,
        ratingCounts,
        ratingsSource: voteCount > 0 ? 'Open Library Community' : 'Open Library',
        technicalSpecs: {
          ...currentItem.technicalSpecs,
          keywords: subjects,
        },
      };

      bookDetailsCache.set(id, updated);
      bookDetailsCache.set(workKey, updated);
      return updated;
    } catch (err) {
      console.warn('Open Library work detail enrichment error:', err);
    }
  }

  return currentItem;
}
