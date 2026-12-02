export type MediaType = 'movie' | 'series' | 'music' | 'anime' | 'book';

export type ReadingStatus = 'want_to_read' | 'currently_reading' | 'read';

export type WatchStatus = 'watching' | 'completed' | 'plan_to_watch' | 'dropped';

export type AppLanguage = 'en' | 'fr';

export interface MediaItem {
  id: string;
  title: string;
  type: MediaType;
  year: number;
  director?: string;
  creator?: string;
  author?: string;
  authors?: string[];
  pageCount?: number;
  publisher?: string;
  isbn?: string;
  format?: string;
  goodreadsRating?: number;
  goodreadsRatingsCount?: number;
  runtime?: string;
  seasons?: number;
  genres: string[];
  synopsis: string;
  posterUrl: string;
  backdropUrl: string;
  cast: string[];
  averageRating: number;
  voteCount: number;
  ratingsSource?: string;
  ratingCounts?: Record<number, number>;
  popularity?: number;
  featured?: boolean;
  comingSoon?: boolean; // For music & anime teasers
  isEndingSoonInTheaters?: boolean; // About to leave theaters in France
  nextSeasonInfo?: string; // e.g. "Season 4 premiering Aug 26" or "Season 2"
  nextAirDate?: string; // YYYY-MM-DD
  // Technical & Detailed Metadata
  budget?: number;
  revenue?: number;
  releaseDate?: string;
  status?: string;
  originalLanguage?: string;
  tagline?: string;
  productionCompanies?: string[];
  previewLink?: string;
  infoLink?: string;
  webReaderLink?: string;
  buyLink?: string;
  technicalSpecs?: {
    camera?: string;
    aspectRatio?: string;
    soundMix?: string[];
    cinematography?: string;
    editing?: string;
    negativeFormat?: string;
    productionCountries?: string[];
    keywords?: string[];
    isbn10?: string;
    isbn13?: string;
    printType?: string;
    maturityRating?: string;
    previewLink?: string;
    infoLink?: string;
    webReaderLink?: string;
    buyLink?: string;
  };
}

export interface LogEntry {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  mediaId: string;
  mediaTitle: string;
  mediaType: MediaType;
  mediaPoster: string;
  mediaYear: number;
  rating: number; // 0.5 to 5.0
  liked: boolean;
  watchedDate: string; // YYYY-MM-DD (or Date finished/read)
  rewatch: boolean; // or Re-read
  review?: string;
  notes?: string; // Reading notes / quote excerpts
  readingStatus?: ReadingStatus;
  pagesRead?: number;
  totalPages?: number;
  watchStatus?: WatchStatus;
  currentSeason?: number;
  currentEpisode?: number;
  totalSeasons?: number;
  tags: string[];
  createdAt: string;
  likesCount: number;
}

export interface UserList {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  title: string;
  description: string;
  mediaIds: string[];
  createdAt: string;
  isPrivate?: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  password?: string;
  avatar: string;
  bio: string;
  joinedDate: string;
  favoriteMediaIds: string[]; // Up to 4 favorites
  theme: WallpaperTheme;
  playSoundEffects: boolean;
  followers?: string[];
  following?: string[];
}

export type WallpaperTheme = 'matrix-green' | 'cyber-cyan' | 'amber-crt' | 'monochrome-stark' | 'vista-aurora' | 'vista-ultimate' | 'aero-cyan' | 'win7-harmony' | 'frutiger-aqua';

export interface FilterOptions {
  search: string;
  type: MediaType | 'all';
  genre: string;
  sortBy: 'popular' | 'rating' | 'year-desc' | 'year-asc' | 'title';
  minRating: number;
}
