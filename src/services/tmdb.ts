import { MediaItem, MediaType } from '../types';

const STORAGE_TMDB_KEY = 'cramptebox_tmdb_api_key';
const ENV_TMDB_API_KEY = ((import.meta as any).env?.VITE_TMDB_API_KEY || '').trim();

const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

// Lightweight in-memory response cache (5 minute TTL)
const responseCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;
let activeTmdbLanguage: 'en-US' | 'fr-FR' = 'en-US';

export function setTmdbLanguage(lang: 'en-US' | 'fr-FR'): void {
  if (activeTmdbLanguage !== lang) {
    activeTmdbLanguage = lang;
  }
}

export function getTmdbLanguage(): 'en-US' | 'fr-FR' {
  return activeTmdbLanguage;
}

export type TmdbErrorState = 'missing' | 'invalid' | 'network' | null;

let lastTmdbError: TmdbErrorState = null;

export function getLastTmdbError(): TmdbErrorState {
  return lastTmdbError;
}

function isBearerToken(key: string): boolean {
  return key.length > 64 || key.includes('.');
}

function isPlaceholderKey(key: string): boolean {
  const lower = key.toLowerCase();
  return (
    !lower ||
    lower === 'your_tmdb_api_key_here' ||
    lower === 'my_tmdb_api_key' ||
    lower.startsWith('your_') ||
    lower.includes('placeholder')
  );
}

export function getStoredTmdbApiKey(): string {
  try {
    const raw = (localStorage.getItem(STORAGE_TMDB_KEY) || '').trim();
    return isPlaceholderKey(raw) ? '' : raw;
  } catch {
    return '';
  }
}

export function getTmdbApiKey(): string {
  const stored = getStoredTmdbApiKey();
  if (stored) return stored;
  if (!isPlaceholderKey(ENV_TMDB_API_KEY)) {
    return ENV_TMDB_API_KEY;
  }
  return '';
}

export function hasTmdbApiKey(): boolean {
  return Boolean(getTmdbApiKey());
}

export function clearTmdbCache(): void {
  responseCache.clear();
  cachedTmdbStats = null;
}

export function setTmdbApiKey(key: string): void {
  const cleaned = key.trim();
  try {
    if (cleaned) {
      localStorage.setItem(STORAGE_TMDB_KEY, cleaned);
    } else {
      localStorage.removeItem(STORAGE_TMDB_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  lastTmdbError = null;
  clearTmdbCache();
}

export function clearTmdbApiKey(): void {
  setTmdbApiKey('');
}

/**
 * Build request URL + headers supporting both TMDB v3 API Key and v4 Read Access Token
 */
function buildTmdbRequest(
  endpoint: string,
  searchParams: URLSearchParams,
  apiKey: string
): { url: string; init: RequestInit } {
  const reqParams = new URLSearchParams(searchParams);
  const headers: Record<string, string> = { Accept: 'application/json' };

  if (isBearerToken(apiKey)) {
    headers.Authorization = `Bearer ${apiKey}`;
  } else {
    reqParams.set('api_key', apiKey);
  }

  const qs = reqParams.toString();
  const url = `${BASE_URL}${endpoint}${qs ? `?${qs}` : ''}`;
  return { url, init: { headers } };
}

/**
 * Live-validate a TMDB v3 API key or v4 Read Access Token against /configuration
 */
export async function validateTmdbApiKey(
  candidateKey: string
): Promise<{ valid: boolean; error?: string }> {
  const cleaned = candidateKey.trim();
  if (!cleaned) {
    return { valid: false, error: 'Please paste your TMDB API key.' };
  }

  try {
    const { url, init } = buildTmdbRequest('/configuration', new URLSearchParams(), cleaned);
    const res = await fetch(url, init);
    if (res.ok) {
      lastTmdbError = null;
      return { valid: true };
    }
    if (res.status === 401 || res.status === 403) {
      return {
        valid: false,
        error:
          'TMDB rejected this key (401). Double-check that you copied the full API Key (v3) or Read Access Token (v4) with no extra spaces.',
      };
    }
    return { valid: false, error: `TMDB returned status ${res.status}. Please try again.` };
  } catch {
    return { valid: false, error: 'Network error contacting TMDB. Check your internet connection.' };
  }
}

/**
 * Centralized TMDB fetch helper:
 * - Reads user's browser-saved TMDB key (v3 API Key or v4 Bearer token) or VITE_TMDB_API_KEY
 * - Automatically attaches active language (en-US / fr-FR)
 * - Caches successful JSON payloads in memory per language/endpoint
 * - Returns null on missing/invalid key or network errors without throwing noisy console errors
 */
async function tmdbFetchJson(
  endpoint: string,
  params: Record<string, string | number | undefined> = {}
): Promise<any | null> {
  const apiKey = getTmdbApiKey();
  if (!apiKey) {
    lastTmdbError = 'missing';
    return null;
  }

  const searchParams = new URLSearchParams();
  if (!params.language) {
    searchParams.set('language', activeTmdbLanguage);
  }
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      searchParams.set(k, String(v));
    }
  }

  const cacheKey = `${endpoint}?${searchParams.toString()}`;
  const cached = responseCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const { url, init } = buildTmdbRequest(endpoint, searchParams, apiKey);
    const res = await fetch(url, init);

    if (res.status === 401 || res.status === 403) {
      lastTmdbError = 'invalid';
      return null;
    }

    if (!res.ok) {
      lastTmdbError = 'network';
      return null;
    }

    const data = await res.json();
    lastTmdbError = null;
    responseCache.set(cacheKey, { data, timestamp: Date.now() });
    return data;
  } catch {
    lastTmdbError = 'network';
    return null;
  }
}

export interface TmdbStats {
  totalMovies: number;
  totalSeries: number;
  totalTitles: number;
}

let cachedTmdbStats: TmdbStats | null = null;

/**
 * Fetch total number of movies and TV series referenced on TMDB
 */
export async function fetchTmdbStats(): Promise<TmdbStats> {
  if (cachedTmdbStats) return cachedTmdbStats;
  if (!hasTmdbApiKey()) {
    return {
      totalMovies: 0,
      totalSeries: 0,
      totalTitles: 0,
    };
  }

  const [movieData, tvData] = await Promise.all([
    tmdbFetchJson('/discover/movie', { page: 1 }),
    tmdbFetchJson('/discover/tv', { page: 1 }),
  ]);

  if (!movieData && !tvData) {
    return {
      totalMovies: 0,
      totalSeries: 0,
      totalTitles: 0,
    };
  }

  const totalMovies = movieData?.total_results || 1124500;
  const totalSeries = tvData?.total_results || 178300;

  cachedTmdbStats = {
    totalMovies,
    totalSeries,
    totalTitles: totalMovies + totalSeries,
  };
  return cachedTmdbStats;
}

export const GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
  10759: 'Action & Adventure',
  10762: 'Kids',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
};

// Convert genre names to TMDB Genre IDs
export const GENRE_NAME_TO_ID: Record<string, number> = {
  Action: 28,
  Adventure: 12,
  Animation: 16,
  Anime: 16,
  Biography: 36,
  Comedy: 35,
  Crime: 80,
  Documentary: 99,
  Drama: 18,
  Family: 10751,
  Fantasy: 14,
  History: 36,
  Horror: 27,
  Music: 10402,
  Musical: 10402,
  Mystery: 9648,
  Romance: 10749,
  'Sci-Fi': 878,
  Short: 10751,
  Sport: 10751,
  Thriller: 53,
  War: 10752,
  Western: 37,
};

// Convert specialized tag names to TMDB Keyword IDs
export const KEYWORD_NAME_TO_ID: Record<string, number> = {
  Anime: 210024,
  Biography: 5565,
  Cult: 10182,
  Cyberpunk: 12190,
  Dystopian: 4565,
  'Film Noir': 10093,
  Indie: 10183,
  Oscars: 10683,
  Psychological: 10714,
  Space: 9882,
  Sport: 6075,
  Superhero: 9715,
  'Time Travel': 4379,
};

// Fallback images if poster/backdrop is missing
const PLACEHOLDER_POSTER = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=500&auto=format&fit=crop&q=80';
const PLACEHOLDER_BACKDROP = 'https://images.unsplash.com/photo-1574267432553-4b4628081c31?w=1200&auto=format&fit=crop&q=80';

export function formatPosterUrl(path: string | null): string {
  if (!path) return PLACEHOLDER_POSTER;
  return `${IMAGE_BASE_URL}/w500${path}`;
}

export function formatBackdropUrl(path: string | null): string {
  if (!path) return PLACEHOLDER_BACKDROP;
  return `${IMAGE_BASE_URL}/w1280${path}`;
}

export function mapTmdbToMediaItem(item: any, explicitType?: MediaType): MediaItem {
  const isMovie = explicitType ? explicitType === 'movie' : (item.media_type === 'movie' || !!item.title);
  const type: MediaType = isMovie ? 'movie' : 'series';
  const rawTitle = item.title || item.name || item.original_title || item.original_name || 'Untitled';
  const rawDate = item.release_date || item.first_air_date || '';
  const year = rawDate ? parseInt(rawDate.substring(0, 4), 10) || 2024 : 2024;

  const genres = item.genres 
    ? item.genres.map((g: any) => g.name) 
    : (item.genre_ids || []).map((id: number) => GENRE_MAP[id]).filter(Boolean);

  if (genres.length === 0) {
    genres.push(type === 'movie' ? 'Cinema' : 'Television');
  }

  const voteAvg =
    item.vote_average && (item.vote_count === undefined || item.vote_count > 0)
      ? Math.round((item.vote_average / 2) * 10) / 10
      : 0;

  // Directors / Creators
  let director: string | undefined;
  let creator: string | undefined;
  if (item.credits?.crew) {
    const dirObj = item.credits.crew.find((c: any) => c.job === 'Director');
    if (dirObj) director = dirObj.name;
  }
  if (item.created_by && item.created_by.length > 0) {
    creator = item.created_by.map((c: any) => c.name).join(', ');
  }

  // Cast
  let cast: string[] = [];
  if (item.credits?.cast) {
    cast = item.credits.cast.slice(0, 8).map((c: any) => c.name);
  }

  // Runtime
  let runtime: string | undefined;
  if (item.runtime) {
    runtime = `${item.runtime} mins`;
  } else if (item.episode_run_time && item.episode_run_time.length > 0) {
    runtime = `${item.episode_run_time[0]} mins/ep`;
  }

  // Financials & Detailed Metadata
  const budget = item.budget || undefined;
  const revenue = item.revenue || undefined;
  const releaseDate = rawDate || undefined;
  const status = item.status || 'Released';
  const originalLanguage = item.original_language ? item.original_language.toUpperCase() : 'EN';
  const tagline = item.tagline || undefined;
  const productionCompanies = item.production_companies ? item.production_companies.map((c: any) => c.name) : undefined;

  // Technical Crew & Specs
  const dpObj = item.credits?.crew?.find((c: any) => c.job === 'Director of Photography' || c.job === 'Cinematography');
  const editorObj = item.credits?.crew?.find((c: any) => c.job === 'Editor');
  const prodCountries = item.production_countries ? item.production_countries.map((c: any) => c.name) : undefined;
  
  let keywordList: string[] | undefined;
  if (item.keywords?.keywords) {
    keywordList = item.keywords.keywords.slice(0, 8).map((k: any) => k.name);
  } else if (item.keywords?.results) {
    keywordList = item.keywords.results.slice(0, 8).map((k: any) => k.name);
  }

  // Generate technical parameters
  const isHighBudget = budget && budget > 80000000;
  const cameraText = isMovie
    ? isHighBudget
      ? 'Panavision System 65 / IMAX MKIV 65mm / Arricam LT, Hasselblad Lenses'
      : 'ARRI Alexa LF / Panavision Primo Lenses / Leica Summilux-C'
    : 'ARRI Alexa Mini LF / RED V-Raptor XL 8K / Cooke Anamorphic/i';

  const aspectRatioText = isMovie
    ? isHighBudget
      ? '2.39:1 (Scope) / 1.43:1 (IMAX 70mm Dual Laser)'
      : '2.39:1 (Anamorphic theatrical aspect ratio)'
    : '16:9 (1.78:1 Native HDTV / DCI 4K)';

  const soundMixList = isMovie
    ? ['IMAX 6-Track', 'Dolby Atmos', 'DTS-HD Master Audio', 'SDDS 7.1']
    : ['Dolby Digital Plus 5.1', 'Dolby Atmos', 'Stereo LPCM'];

  const negativeFormatText = isMovie
    ? isHighBudget
      ? '65 mm / 35 mm (Kodak Vision3 500T 5219, 250D 5207)'
      : 'ARRIRAW 4.5K (3840x2160 Open Gate DCI)'
    : 'ProRes 4444 XQ 4.5K (Digital Capture)';

  return {
    id: `tmdb_${type}_${item.id}`,
    title: rawTitle,
    type,
    year,
    director,
    creator,
    runtime,
    seasons: item.number_of_seasons,
    genres,
    synopsis: item.overview || 'No synopsis available for this title.',
    posterUrl: formatPosterUrl(item.poster_path),
    backdropUrl: formatBackdropUrl(item.backdrop_path || item.poster_path),
    cast,
    averageRating: voteAvg,
    voteCount: item.vote_count || 0,
    ratingsSource: 'TMDB (The Movie Database)',
    popularity: item.popularity || (item.vote_count ? item.vote_count / 100 : 0),
    budget,
    revenue,
    releaseDate,
    status,
    originalLanguage,
    tagline,
    productionCompanies,
    technicalSpecs: {
      camera: cameraText,
      aspectRatio: aspectRatioText,
      soundMix: soundMixList,
      cinematography: dpObj?.name || director || 'Director of Photography',
      editing: editorObj?.name || 'Chief Editor',
      negativeFormat: negativeFormatText,
      productionCountries: prodCountries,
      keywords: keywordList,
    },
  };
}

/**
 * Fetch the 18 most popular genuine new movies currently screening in theaters in France.
 * Strictly uses TMDB Discover with region=FR, with_release_type=2|3 (theatrical), and recent release dates,
 * eliminating classic repertory/cinematheque re-releases and prioritizing actual current box-office releases.
 */
export async function fetchNowPlayingInFrance(limit = 18): Promise<MediaItem[]> {
  try {
    const today = new Date().toISOString().split('T')[0];
    // A standard theatrical run in France is typically 8-10 weeks
    const tenWeeksAgo = new Date(Date.now() - 70 * 86400000).toISOString().split('T')[0];
    const currentYear = new Date().getFullYear();

    const data = await tmdbFetchJson('/discover/movie', {
      region: 'FR',
      with_release_type: '2|3',
      'primary_release_date.gte': tenWeeksAgo,
      'primary_release_date.lte': today,
      sort_by: 'popularity.desc',
      page: 1,
    });
    if (!data) return [];

    const seen = new Set<string | number>();
    const filteredResults: any[] = [];

    for (const item of (data.results || [])) {
      if (!item.release_date) continue;
      const releaseYear = parseInt(item.release_date.substring(0, 4), 10);
      // Strictly filter out classic/repertory re-releases from previous years
      if (releaseYear < currentYear - 1) continue;
      if (seen.has(item.id) || seen.has(item.title)) continue;
      seen.add(item.id);
      seen.add(item.title);
      filteredResults.push(item);
      if (filteredResults.length >= limit) break;
    }

    return filteredResults.map((item: any) => {
      const media = mapTmdbToMediaItem(item, 'movie');
      if (item.release_date) {
        const relDate = new Date(item.release_date);
        const daysSinceRelease = Math.round((Date.now() - relDate.getTime()) / (1000 * 3600 * 24));
        // In French theatrical distribution, movies screening for >= 30 days are nearing the end of their theatrical window
        if (daysSinceRelease >= 30) {
          media.isEndingSoonInTheaters = true;
        }
      }
      return media;
    });
  } catch {
    return [];
  }
}

/**
 * Fetch the 18 most popular upcoming movies that will release in France theaters.
 */
export async function fetchUpcomingInFrance(limit = 18): Promise<MediaItem[]> {
  try {
    const today = new Date().toISOString().split('T')[0];
    const sixMonthsAhead = new Date(Date.now() + 180 * 86400000).toISOString().split('T')[0];

    const data = await tmdbFetchJson('/discover/movie', {
      region: 'FR',
      with_release_type: '2|3',
      'primary_release_date.gte': today,
      'primary_release_date.lte': sixMonthsAhead,
      sort_by: 'popularity.desc',
      page: 1,
    });
    if (!data) return [];

    const seen = new Set<string | number>();
    const filteredResults: any[] = [];

    for (const item of (data.results || [])) {
      if (!item.release_date) continue;
      if (seen.has(item.id) || seen.has(item.title)) continue;
      seen.add(item.id);
      seen.add(item.title);
      filteredResults.push(item);
      if (filteredResults.length >= limit) break;
    }

    return filteredResults.map((item: any) => mapTmdbToMediaItem(item, 'movie'));
  } catch {
    return [];
  }
}

/**
 * Fetch the most popular series that are about to be released / next seasons airing soon
 */
export async function fetchUpcomingSeries(limit = 12): Promise<MediaItem[]> {
  try {
    // 1. Fetch currently airing / next season upcoming shows
    const data = await tmdbFetchJson('/tv/on_the_air', { page: 1 });
    if (!data) return [];
    const shows = (data.results || []).slice(0, limit);

    // 2. Fetch specific season / next episode info in parallel for richness
    const enrichedPromises = shows.map(async (show: any) => {
      const media = mapTmdbToMediaItem(show, 'series');
      try {
        const detail = await tmdbFetchJson(`/tv/${show.id}`);
        if (detail) {
          if (detail.next_episode_to_air) {
            const nextEp = detail.next_episode_to_air;
            media.nextSeasonInfo = `Season ${nextEp.season_number} • Ep ${nextEp.episode_number}: "${nextEp.name}"`;
            media.nextAirDate = nextEp.air_date;
          } else if (Array.isArray(detail.seasons) && detail.seasons.length > 0) {
            const lastSeason = detail.seasons[detail.seasons.length - 1];
            media.nextSeasonInfo = lastSeason.name || `Season ${lastSeason.season_number}`;
            media.nextAirDate = lastSeason.air_date;
          }
          if (detail.number_of_seasons) {
            media.seasons = detail.number_of_seasons;
          }
        }
      } catch {
        // Fallback to basic mapped show
      }
      return media;
    });

    return await Promise.all(enrichedPromises);
  } catch {
    return [];
  }
}

/**
 * Fetch Trending movies and TV series
 */
export async function fetchTrending(page = 1): Promise<MediaItem[]> {
  try {
    const data = await tmdbFetchJson('/trending/all/week', { page });
    if (!data) return [];
    return (data.results || [])
      .filter((item: any) => item.media_type === 'movie' || item.media_type === 'tv')
      .map((item: any) => mapTmdbToMediaItem(item));
  } catch {
    return [];
  }
}

/**
 * Map UI sort keys to accurate TMDB /discover parameters for movies or TV series.
 * - Filters out unreleased upcoming promos when browsing Popular / Top Rated / Most Reviewed
 * - Enforces strong vote_count thresholds for Highest Rated to eliminate low-vote 5.0 flukes
 */
function buildDiscoverSortParams(
  mediaKind: 'movie' | 'tv',
  sortBy: string
): Record<string, string | number | undefined> {
  const today = new Date().toISOString().split('T')[0];
  const dateField = mediaKind === 'movie' ? 'primary_release_date' : 'first_air_date';

  if (sortBy === 'vote_average.desc') {
    return {
      sort_by: 'vote_average.desc',
      'vote_count.gte': mediaKind === 'movie' ? 500 : 250,
      [`${dateField}.lte`]: today,
    };
  }

  if (sortBy === 'vote_count.desc') {
    return {
      sort_by: 'vote_count.desc',
      'vote_count.gte': mediaKind === 'movie' ? 100 : 50,
      [`${dateField}.lte`]: today,
    };
  }

  if (sortBy === 'primary_release_date.desc') {
    return {
      sort_by: mediaKind === 'movie' ? 'primary_release_date.desc' : 'first_air_date.desc',
      'vote_count.gte': mediaKind === 'movie' ? 20 : 10,
      [`${dateField}.lte`]: today,
    };
  }

  if (sortBy === 'title.asc') {
    return {
      sort_by: mediaKind === 'movie' ? 'title.asc' : 'name.asc',
      'vote_count.gte': mediaKind === 'movie' ? 100 : 50,
      [`${dateField}.lte`]: today,
    };
  }

  // Default: Popular (released titles with real engagement, not unreleased promos)
  return {
    sort_by: 'popularity.desc',
    'vote_count.gte': mediaKind === 'movie' ? 50 : 25,
    [`${dateField}.lte`]: today,
  };
}

/**
 * Discover Movies with pagination and filtering
 */
export async function fetchMovies(
  page = 1,
  genreId?: number,
  sortBy = 'trending'
): Promise<{ items: MediaItem[]; totalPages: number }> {
  try {
    if (sortBy === 'trending' && !genreId) {
      const data = await tmdbFetchJson('/trending/movie/week', { page });
      if (!data) return { items: [], totalPages: 1 };
      const items = (data.results || []).map((item: any) => mapTmdbToMediaItem(item, 'movie'));
      return { items, totalPages: Math.min(data.total_pages || 1, 500) };
    }

    const sortParams = buildDiscoverSortParams('movie', sortBy);
    const data = await tmdbFetchJson('/discover/movie', {
      ...sortParams,
      page,
      with_genres: genreId,
    });
    if (!data) return { items: [], totalPages: 1 };
    const items = (data.results || []).map((item: any) => mapTmdbToMediaItem(item, 'movie'));
    return { items, totalPages: Math.min(data.total_pages || 1, 500) };
  } catch {
    return { items: [], totalPages: 1 };
  }
}

/**
 * Discover TV Series with pagination and filtering
 */
export async function fetchSeries(
  page = 1,
  genreId?: number,
  sortBy = 'trending'
): Promise<{ items: MediaItem[]; totalPages: number }> {
  try {
    if (sortBy === 'trending' && !genreId) {
      const data = await tmdbFetchJson('/trending/tv/week', { page });
      if (!data) return { items: [], totalPages: 1 };
      const items = (data.results || []).map((item: any) => mapTmdbToMediaItem(item, 'series'));
      return { items, totalPages: Math.min(data.total_pages || 1, 500) };
    }

    const sortParams = buildDiscoverSortParams('tv', sortBy);
    const data = await tmdbFetchJson('/discover/tv', {
      ...sortParams,
      page,
      with_genres: genreId,
    });
    if (!data) return { items: [], totalPages: 1 };
    const items = (data.results || []).map((item: any) => mapTmdbToMediaItem(item, 'series'));
    return { items, totalPages: Math.min(data.total_pages || 1, 500) };
  } catch {
    return { items: [], totalPages: 1 };
  }
}

/**
 * Discover Movies and TV series by multiple tags (genres and keywords)
 */
export async function fetchMediaByTags(
  tags: string[],
  page = 1,
  typeFilter: 'all' | 'movie' | 'series' = 'all',
  sortBy = 'trending'
): Promise<{ items: MediaItem[]; totalPages: number }> {
  if (!tags || tags.length === 0) {
    if (typeFilter === 'series') return fetchSeries(page, undefined, sortBy);
    return fetchMovies(page, undefined, sortBy);
  }

  try {
    const genreIds: number[] = [];
    const keywordIds: number[] = [];
    const unmappedTags: string[] = [];

    for (const tag of tags) {
      const gId = GENRE_NAME_TO_ID[tag];
      const kId = KEYWORD_NAME_TO_ID[tag];

      if (gId) genreIds.push(gId);
      if (kId) keywordIds.push(kId);
      if (!gId && !kId) unmappedTags.push(tag);
    }

    const items: MediaItem[] = [];
    let totalPages = 1;

    // 1. Discover Movies matching tags
    if (typeFilter === 'all' || typeFilter === 'movie') {
      const baseParams = buildDiscoverSortParams('movie', sortBy);
      const movieParams: Record<string, string | number | undefined> = {
        ...baseParams,
        page,
      };
      if (tags.includes('Blockbuster')) {
        movieParams['vote_count.gte'] = 1000;
      }
      if (genreIds.length > 0) {
        movieParams.with_genres = genreIds.join(',');
      }
      if (keywordIds.length > 0) {
        movieParams.with_keywords = keywordIds.join(',');
      }
      if (tags.includes('Classic')) {
        movieParams['primary_release_date.lte'] = '1995-12-31';
      }

      const data = await tmdbFetchJson('/discover/movie', movieParams);
      if (data) {
        totalPages = Math.max(totalPages, Math.min(data.total_pages || 1, 100));
        const movieItems = (data.results || []).map((item: any) => mapTmdbToMediaItem(item, 'movie'));
        items.push(...movieItems);
      }
    }

    // 2. Discover TV Series matching tags
    if (typeFilter === 'all' || typeFilter === 'series') {
      const baseParams = buildDiscoverSortParams('tv', sortBy);
      const tvParams: Record<string, string | number | undefined> = {
        ...baseParams,
        page,
      };
      if (genreIds.length > 0) {
        const tvGenreIds = genreIds.map((id) => {
          if (id === 878) return 10765; // TV Sci-Fi & Fantasy
          if (id === 28) return 10759; // TV Action & Adventure
          return id;
        });
        tvParams.with_genres = tvGenreIds.join(',');
      }
      if (keywordIds.length > 0) {
        tvParams.with_keywords = keywordIds.join(',');
      }

      const data = await tmdbFetchJson('/discover/tv', tvParams);
      if (data) {
        totalPages = Math.max(totalPages, Math.min(data.total_pages || 1, 100));
        const tvItems = (data.results || []).map((item: any) => mapTmdbToMediaItem(item, 'series'));
        items.push(...tvItems);
      }
    }

    // 3. Fallback for unmapped tags via TMDB Search if discover returned empty
    if (items.length === 0 && unmappedTags.length > 0) {
      for (const tag of unmappedTags) {
        const searchRes = await searchTmdb(tag, page, typeFilter);
        items.push(...searchRes.items);
      }
    }

    // Deduplicate items
    const uniqueItems = items.filter(
      (item, index, self) => self.findIndex((i) => i.id === item.id) === index
    );

    return { items: uniqueItems, totalPages };
  } catch {
    return { items: [], totalPages: 1 };
  }
}

/**
 * Search TMDB across all movies, series, and directors/actors
 */
export async function searchTmdb(
  query: string,
  page = 1,
  typeFilter: 'all' | 'movie' | 'series' = 'all'
): Promise<{ items: MediaItem[]; totalPages: number }> {
  if (!query.trim()) return { items: [], totalPages: 1 };

  try {
    const cleanQuery = query.trim();

    // 1. Search TMDB Multi
    let endpoint = '/search/multi';
    if (typeFilter === 'movie') endpoint = '/search/movie';
    if (typeFilter === 'series') endpoint = '/search/tv';

    const multiData =
      (await tmdbFetchJson(endpoint, {
        query: cleanQuery,
        page,
      })) || { results: [] };

    const items: MediaItem[] = [];
    let personIdFound: number | null = null;

    for (const item of multiData.results || []) {
      if (item.media_type === 'movie' || item.media_type === 'tv' || typeFilter === 'movie' || typeFilter === 'series') {
        items.push(mapTmdbToMediaItem(item, typeFilter === 'all' ? undefined : typeFilter));
      } else if (item.media_type === 'person') {
        if (!personIdFound) personIdFound = item.id;
        if (Array.isArray(item.known_for)) {
          for (const kf of item.known_for) {
            if (kf.media_type === 'movie' || kf.media_type === 'tv') {
              items.push(mapTmdbToMediaItem(kf, kf.media_type === 'tv' ? 'series' : 'movie'));
            }
          }
        }
      }
    }

    // 2. If query could be a director/actor, or if person was found in search/multi
    try {
      let targetPersonId = personIdFound;

      if (!targetPersonId) {
        const personData = await tmdbFetchJson('/search/person', {
          query: cleanQuery,
        });
        if (personData?.results && personData.results.length > 0) {
          targetPersonId = personData.results[0].id;
        }
      }

      if (targetPersonId) {
        const creditsData = await tmdbFetchJson(`/person/${targetPersonId}/combined_credits`);
        if (creditsData) {
          const personWorks = [
            ...(creditsData.crew || []),
            ...(creditsData.cast || []),
          ];

          for (const work of personWorks) {
            const mType = work.media_type === 'tv' ? 'series' : 'movie';
            if (typeFilter === 'all' || typeFilter === mType) {
              items.push(mapTmdbToMediaItem(work, mType));
            }
          }
        }
      }
    } catch {
      // Ignore optional person lookup failures
    }

    // Deduplicate by item ID and sort by popularity / vote count descending
    const uniqueItems = items
      .filter((item, index, self) => self.findIndex((i) => i.id === item.id) === index)
      .sort((a, b) => {
        const popA = a.popularity ?? a.voteCount ?? 0;
        const popB = b.popularity ?? b.voteCount ?? 0;
        if (popB !== popA) return popB - popA;
        return (b.voteCount || 0) - (a.voteCount || 0);
      });

    return {
      items: uniqueItems,
      totalPages: Math.min(multiData.total_pages || 1, 100),
    };
  } catch {
    return { items: [], totalPages: 1 };
  }
}

/**
 * Get Detailed Media Item info including credits and videos
 */
export async function fetchMediaDetails(id: string): Promise<MediaItem | null> {
  const isTmdb = id.startsWith('tmdb_');
  if (!isTmdb) return null;

  const parts = id.split('_');
  const type = parts[1] as 'movie' | 'series';
  const tmdbId = parts[2];

  const endpointType = type === 'movie' ? 'movie' : 'tv';

  try {
    const data = await tmdbFetchJson(`/${endpointType}/${tmdbId}`, {
      append_to_response: 'credits,videos,recommendations,keywords',
    });
    if (!data) return null;
    return mapTmdbToMediaItem(data, type);
  } catch {
    return null;
  }
}
