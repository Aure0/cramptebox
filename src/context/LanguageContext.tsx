import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { AppLanguage } from '../types';
import { setTmdbLanguage } from '../services/tmdb';

const LANG_STORAGE_KEY = 'cramptebox_lang';

const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  en: {
    // Nav & Header
    'nav.explore': 'Explore',
    'nav.movies': 'Movies',
    'nav.series': 'Series',
    'nav.books': 'Books',
    'nav.diary': 'Diary',
    'nav.lists': 'Lists',
    'nav.members': 'Members',
    'nav.logEntry': 'Log entry',
    'nav.signIn': 'Sign in',
    'nav.myProfile': 'My Profile',
    'nav.stats': 'Statistics & Insights',
    'nav.achievements': 'Achievements',
    'nav.addTitle': 'Add Custom Title',
    'nav.importExport': 'Import / Export Data',
    'nav.tmdbKey': 'TMDB API Key',
    'nav.accentTheme': 'Accent theme',
    'nav.signOut': 'Sign out',

    // Explore
    'explore.eyebrow': 'France Theatrical & Television Radar',
    'explore.title': "What's screening in French cinemas and premiering next",
    'explore.subtitle':
      'Live French box-office releases, upcoming cinema premieres, and returning TV seasons — log, rate, and build your personal watchlist in one place.',
    'explore.browseBooks': 'Browse Books Catalog',
    'explore.inTheaters': 'In French theaters',
    'explore.leavingSoon': 'Leaving theaters soon',
    'explore.upcomingReleases': 'Upcoming releases',
    'explore.returningSeries': 'Returning series',
    'explore.allReleases': 'All Releases',
    'explore.nowPlayingTab': 'Now Playing',
    'explore.upcomingFilmsTab': 'Upcoming Films',
    'explore.upcomingSeriesTab': 'Upcoming Series',
    'explore.nowPlayingTitle': 'Now Playing in France',
    'explore.nowPlayingDesc':
      'Current theatrical releases across French cinemas · Titles running 30+ days are marked leaving soon',
    'explore.upcomingTitle': 'Upcoming Movies in France',
    'explore.upcomingDesc':
      'Scheduled theatrical releases over the next 6 months with official release dates',
    'explore.seriesTitle': 'Airing & Returning TV Series',
    'explore.seriesDesc': 'Popular shows with upcoming episodes and next season premiere details',
    'explore.recentLogs': 'Recent Community Logs',
    'explore.inProgress': 'Currently Reading & Watching',
    'explore.updateProgress': 'Update',
    'explore.missingKeyTitle': 'Connect your free TMDB API key',
    'explore.missingKeyDesc':
      'Movies, TV series, and French theater schedules load directly from TMDB using your own browser-saved API key.',
    'explore.setupKeyBtn': 'Set up TMDB API key',

    // Catalog & Books
    'catalog.moviesTitle': 'Movies Directory',
    'catalog.seriesTitle': 'TV Series Directory',
    'catalog.watchlistTitle': 'My Watchlist',
    'catalog.allTitle': 'Full Catalog',
    'books.title': 'Books & Literature',
    'books.currentlyReading': 'Currently Reading',
    'books.searchPlaceholder': 'Search books by title, author, or subject...',

    // Diary
    'diary.title': 'Diary',
    'diary.allActivity': 'All Activity',
    'diary.myDiary': 'My Diary',
    'diary.importExport': 'Import / Export',
    'diary.emptyTitle': 'No diary entries yet',
    'diary.emptyDesc':
      'Record what you watch or read with ratings, dates, and reviews to build your timeline.',
    'diary.logFirst': 'Log your first entry',
    'diary.edit': 'Edit entry',
    'diary.delete': 'Delete entry',

    // Common
    'common.cancel': 'Cancel',
    'common.save': 'Save',
    'common.previous': 'Previous',
    'common.next': 'Next',
    'common.loading': 'Loading...',
    'common.reset': 'Reset',
  },
  fr: {
    // Nav & Header
    'nav.explore': 'Explorer',
    'nav.movies': 'Films',
    'nav.series': 'Séries',
    'nav.books': 'Livres',
    'nav.diary': 'Journal',
    'nav.lists': 'Listes',
    'nav.members': 'Membres',
    'nav.logEntry': 'Ajouter',
    'nav.signIn': 'Connexion',
    'nav.myProfile': 'Mon Profil',
    'nav.stats': 'Statistiques',
    'nav.achievements': 'Succès',
    'nav.addTitle': 'Ajouter un titre',
    'nav.importExport': 'Importer / Exporter',
    'nav.tmdbKey': 'Clé API TMDB',
    'nav.accentTheme': 'Thème couleur',
    'nav.signOut': 'Déconnexion',

    // Explore
    'explore.eyebrow': 'Radar Cinéma & Séries en France',
    'explore.title': 'À l’affiche en France et prochaines sorties',
    'explore.subtitle':
      'Films actuellement en salle en France, sorties cinéma à venir et nouvelles saisons de séries — notez, critiquez et suivez vos envies au même endroit.',
    'explore.browseBooks': 'Catalogue Livres',
    'explore.inTheaters': 'En salle en France',
    'explore.leavingSoon': 'Bientôt retirés',
    'explore.upcomingReleases': 'Prochaines sorties',
    'explore.returningSeries': 'Séries à venir',
    'explore.allReleases': 'Tout voir',
    'explore.nowPlayingTab': 'En salle',
    'explore.upcomingFilmsTab': 'Prochains films',
    'explore.upcomingSeriesTab': 'Séries',
    'explore.nowPlayingTitle': 'Actuellement au cinéma en France',
    'explore.nowPlayingDesc':
      'Sorties en salle populaires en France · Les films à l’affiche depuis 30+ jours sont signalés bientôt retirés',
    'explore.upcomingTitle': 'Prochaines sorties cinéma en France',
    'explore.upcomingDesc':
      'Sorties prévues dans les 6 prochains mois avec leur date officielle',
    'explore.seriesTitle': 'Séries en cours et prochaines saisons',
    'explore.seriesDesc': 'Séries populaires avec les prochains épisodes et saisons annoncées',
    'explore.recentLogs': 'Activité récente',
    'explore.inProgress': 'En cours de lecture & visionnage',
    'explore.updateProgress': 'Mettre à jour',
    'explore.missingKeyTitle': 'Configurez votre clé API TMDB gratuite',
    'explore.missingKeyDesc':
      'Les films, séries et séances françaises sont chargés directement depuis TMDB avec votre propre clé enregistrée dans votre navigateur.',
    'explore.setupKeyBtn': 'Configurer la clé TMDB',

    // Catalog & Books
    'catalog.moviesTitle': 'Catalogue Films',
    'catalog.seriesTitle': 'Catalogue Séries',
    'catalog.watchlistTitle': 'Ma Watchlist',
    'catalog.allTitle': 'Catalogue Complet',
    'books.title': 'Livres & Littérature',
    'books.currentlyReading': 'Lectures en cours',
    'books.searchPlaceholder': 'Rechercher un livre par titre, auteur ou sujet...',

    // Diary
    'diary.title': 'Journal',
    'diary.allActivity': 'Toute l’activité',
    'diary.myDiary': 'Mon journal',
    'diary.importExport': 'Importer / Exporter',
    'diary.emptyTitle': 'Aucune entrée dans le journal',
    'diary.emptyDesc':
      'Notez vos films, séries et livres avec vos dates et avis pour construire votre historique.',
    'diary.logFirst': 'Ajouter ma première entrée',
    'diary.edit': 'Modifier',
    'diary.delete': 'Supprimer',

    // Common
    'common.cancel': 'Annuler',
    'common.save': 'Enregistrer',
    'common.previous': 'Précédent',
    'common.next': 'Suivant',
    'common.loading': 'Chargement...',
    'common.reset': 'Réinitialiser',
  },
};

interface LanguageContextType {
  lang: AppLanguage;
  tmdbLanguage: 'en-US' | 'fr-FR';
  setLang: (lang: AppLanguage) => void;
  toggleLang: () => void;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function getInitialLanguage(): AppLanguage {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') return saved;
    if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('fr')) {
      return 'fr';
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(getInitialLanguage);

  const tmdbLanguage: 'en-US' | 'fr-FR' = lang === 'fr' ? 'fr-FR' : 'en-US';

  useEffect(() => {
    setTmdbLanguage(tmdbLanguage);
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang, tmdbLanguage]);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'fr' : 'en'));
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      return TRANSLATIONS[lang][key] || TRANSLATIONS.en[key] || fallback || key;
    },
    [lang]
  );

  const value = useMemo(
    () => ({ lang, tmdbLanguage, setLang, toggleLang, t }),
    [lang, tmdbLanguage, setLang, toggleLang, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
};
