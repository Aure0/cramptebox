import React, { useState, useEffect, Suspense, lazy, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MediaProvider } from './context/MediaContext';
import { LanguageProvider } from './context/LanguageContext';
import { LogEntry, MediaItem } from './types';
import { hasTmdbApiKey } from './services/tmdb';
import { HeaderNav } from './components/HeaderNav';
import { VistaTaskbar } from './components/VistaTaskbar';
import { ExploreView } from './components/views/ExploreView';
import { Loader2 } from 'lucide-react';

const SKIP_TMDB_PROMPT_KEY = 'cramptebox_tmdb_prompt_skipped';

// Lazy-load secondary views and modals to keep initial bundle lean and startup fast
const CatalogView = lazy(() =>
  import('./components/views/CatalogView').then((m) => ({ default: m.CatalogView }))
);
const BooksView = lazy(() =>
  import('./components/views/BooksView').then((m) => ({ default: m.BooksView }))
);
const ProfileView = lazy(() =>
  import('./components/views/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const DiaryView = lazy(() =>
  import('./components/views/DiaryView').then((m) => ({ default: m.DiaryView }))
);
const ListsView = lazy(() =>
  import('./components/views/ListsView').then((m) => ({ default: m.ListsView }))
);
const UsersView = lazy(() =>
  import('./components/views/UsersView').then((m) => ({ default: m.UsersView }))
);
const StatsView = lazy(() =>
  import('./components/views/StatsView').then((m) => ({ default: m.StatsView }))
);
const AchievementsView = lazy(() =>
  import('./components/views/AchievementsView').then((m) => ({ default: m.AchievementsView }))
);
const LogMediaModal = lazy(() =>
  import('./components/LogMediaModal').then((m) => ({ default: m.LogMediaModal }))
);
const MediaDetailModal = lazy(() =>
  import('./components/MediaDetailModal').then((m) => ({ default: m.MediaDetailModal }))
);
const AddMediaModal = lazy(() =>
  import('./components/AddMediaModal').then((m) => ({ default: m.AddMediaModal }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const TmdbKeyModal = lazy(() =>
  import('./components/TmdbKeyModal').then((m) => ({ default: m.TmdbKeyModal }))
);
const ImportExportModal = lazy(() =>
  import('./components/ImportExportModal').then((m) => ({ default: m.ImportExportModal }))
);

const ViewFallback: React.FC = () => (
  <div className="py-20 flex items-center justify-center gap-2 text-xs text-slate-400">
    <Loader2 size={16} className="animate-spin cb-accent-text" />
    <span>Loading view...</span>
  </div>
);

function MainApp() {
  const { activeTheme } = useAuth();

  const [activeView, setActiveView] = useState<string>('explore');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);

  const [logModalOpen, setLogModalOpen] = useState<boolean>(false);
  const [logInitialMedia, setLogInitialMedia] = useState<MediaItem | undefined>(undefined);
  const [editingLog, setEditingLog] = useState<LogEntry | undefined>(undefined);
  const [selectedMediaDetail, setSelectedMediaDetail] = useState<MediaItem | null>(null);
  const [addMediaModalOpen, setAddMediaModalOpen] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [importExportModalOpen, setImportExportModalOpen] = useState<boolean>(false);

  // TMDB API key onboarding & version counter to trigger view reloads when key changes
  const [tmdbKeyVersion, setTmdbKeyVersion] = useState<number>(0);
  const [tmdbKeyModalOpen, setTmdbKeyModalOpen] = useState<boolean>(() => {
    if (hasTmdbApiKey()) return false;
    try {
      return sessionStorage.getItem(SKIP_TMDB_PROMPT_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [isFirstLaunchKeyPrompt, setIsFirstLaunchKeyPrompt] = useState<boolean>(() => !hasTmdbApiKey());

  const hasTmdbKey = hasTmdbApiKey();
  const themeClass = `bg-theme-${activeTheme}`;

  useEffect(() => {
    document.body.className = `${themeClass} min-h-screen antialiased`;
  }, [themeClass]);

  const handleOpenQuickLog = useCallback((media: MediaItem) => {
    setEditingLog(undefined);
    setLogInitialMedia(media);
    setLogModalOpen(true);
  }, []);

  const handleOpenNewLog = useCallback(() => {
    setEditingLog(undefined);
    setLogInitialMedia(undefined);
    setLogModalOpen(true);
  }, []);

  const handleEditLog = useCallback((log: LogEntry) => {
    setLogInitialMedia(undefined);
    setEditingLog(log);
    setLogModalOpen(true);
  }, []);

  const handleOpenMediaDetail = useCallback((media: MediaItem) => {
    setSelectedMediaDetail(media);
  }, []);

  const handleNavigate = useCallback((view: string) => {
    if (view !== 'profile') setViewingUserId(null);
    setActiveView(view);
  }, []);

  const handleOpenAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const handleOpenAddMediaModal = useCallback(() => setAddMediaModalOpen(true), []);
  const handleOpenImportExport = useCallback(() => setImportExportModalOpen(true), []);
  const handleClearViewingUser = useCallback(() => setViewingUserId(null), []);

  const handleOpenTmdbKeyModal = useCallback(() => {
    setIsFirstLaunchKeyPrompt(false);
    setTmdbKeyModalOpen(true);
  }, []);

  const handleCloseTmdbKeyModal = useCallback(() => {
    setTmdbKeyModalOpen(false);
    setIsFirstLaunchKeyPrompt(false);
    if (!hasTmdbApiKey()) {
      try {
        sessionStorage.setItem(SKIP_TMDB_PROMPT_KEY, '1');
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const handleTmdbKeySaved = useCallback(() => {
    setTmdbKeyVersion((v) => v + 1);
    try {
      sessionStorage.removeItem(SKIP_TMDB_PROMPT_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <div className={`min-h-screen ${themeClass} cb-canvas flex flex-col relative`}>
      <HeaderNav
        activeView={activeView}
        setActiveView={handleNavigate}
        onClearViewingUser={handleClearViewingUser}
        onOpenLogModal={handleOpenNewLog}
        onOpenAddMediaModal={handleOpenAddMediaModal}
        onOpenAuthModal={handleOpenAuthModal}
        onOpenTmdbKeyModal={handleOpenTmdbKeyModal}
        onOpenImportExport={handleOpenImportExport}
        hasTmdbKey={hasTmdbKey}
        setSearchQuery={setSearchQuery}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Suspense fallback={<ViewFallback />}>
          {activeView === 'explore' && (
            <ExploreView
              onSelectMedia={handleOpenMediaDetail}
              onQuickLog={handleOpenQuickLog}
              onEditLog={handleEditLog}
              onOpenTmdbKeyModal={handleOpenTmdbKeyModal}
              tmdbKeyVersion={tmdbKeyVersion}
              searchQuery={searchQuery}
              onSetSearchQuery={setSearchQuery}
              onOpenBooksView={() => handleNavigate('books')}
            />
          )}

          {activeView === 'movies' && (
            <CatalogView
              typeFilter="movie"
              onSelectMedia={handleOpenMediaDetail}
              onQuickLog={handleOpenQuickLog}
              onOpenTmdbKeyModal={handleOpenTmdbKeyModal}
              tmdbKeyVersion={tmdbKeyVersion}
              searchQuery={searchQuery}
              onSetSearchQuery={setSearchQuery}
            />
          )}

          {activeView === 'series' && (
            <CatalogView
              typeFilter="series"
              onSelectMedia={handleOpenMediaDetail}
              onQuickLog={handleOpenQuickLog}
              onOpenTmdbKeyModal={handleOpenTmdbKeyModal}
              tmdbKeyVersion={tmdbKeyVersion}
              searchQuery={searchQuery}
              onSetSearchQuery={setSearchQuery}
            />
          )}

          {activeView === 'books' && (
            <BooksView
              onSelectMedia={handleOpenMediaDetail}
              onQuickLog={handleOpenQuickLog}
              onEditLog={handleEditLog}
              searchQuery={searchQuery}
              onSetSearchQuery={setSearchQuery}
              onOpenAuthModal={handleOpenAuthModal}
            />
          )}

          {activeView === 'diary' && (
            <DiaryView
              onSelectMedia={handleOpenMediaDetail}
              onOpenLogModal={handleOpenNewLog}
              onEditLog={handleEditLog}
              onOpenImportExport={handleOpenImportExport}
            />
          )}

          {activeView === 'lists' && (
            <ListsView
              onSelectMedia={handleOpenMediaDetail}
              onQuickLog={handleOpenQuickLog}
              onOpenAuthModal={handleOpenAuthModal}
            />
          )}

          {activeView === 'watchlist' && (
            <CatalogView
              typeFilter="watchlist"
              onSelectMedia={handleOpenMediaDetail}
              onQuickLog={handleOpenQuickLog}
              onOpenTmdbKeyModal={handleOpenTmdbKeyModal}
              tmdbKeyVersion={tmdbKeyVersion}
              searchQuery={searchQuery}
              onSetSearchQuery={setSearchQuery}
            />
          )}

          {activeView === 'users' && (
            <UsersView
              onSelectUser={(id) => {
                setViewingUserId(id);
                setActiveView('profile');
              }}
              onSelectMedia={handleOpenMediaDetail}
              onOpenAuthModal={handleOpenAuthModal}
            />
          )}

          {activeView === 'stats' && (
            <StatsView
              onSelectMedia={handleOpenMediaDetail}
              onQuickLog={handleOpenQuickLog}
              onOpenAuthModal={handleOpenAuthModal}
              onOpenAchievements={() => handleNavigate('achievements')}
            />
          )}

          {activeView === 'achievements' && (
            <AchievementsView
              onSelectMedia={handleOpenMediaDetail}
              onOpenAuthModal={handleOpenAuthModal}
            />
          )}

          {activeView === 'profile' && (
            <ProfileView
              viewingUserId={viewingUserId}
              onClearViewingUser={handleClearViewingUser}
              onSelectMedia={handleOpenMediaDetail}
              onQuickLog={handleOpenQuickLog}
              onEditLog={handleEditLog}
              onOpenAuthModal={handleOpenAuthModal}
              onOpenStats={() => handleNavigate('stats')}
            />
          )}
        </Suspense>
      </main>

      {/* Lazy-Loaded Modals */}
      <Suspense fallback={null}>
        {logModalOpen && (
          <LogMediaModal
            initialMedia={logInitialMedia}
            editingLog={editingLog}
            onClose={() => {
              setLogModalOpen(false);
              setLogInitialMedia(undefined);
              setEditingLog(undefined);
            }}
            onOpenAuthModal={handleOpenAuthModal}
          />
        )}

        {selectedMediaDetail && (
          <MediaDetailModal
            media={selectedMediaDetail}
            onClose={() => setSelectedMediaDetail(null)}
            onLogMedia={(media) => {
              setSelectedMediaDetail(null);
              handleOpenQuickLog(media);
            }}
            onSelectGenre={(genre) => {
              const isBook = selectedMediaDetail.type === 'book';
              const isSeries = selectedMediaDetail.type === 'series';
              setSelectedMediaDetail(null);
              setActiveView(isBook ? 'books' : isSeries ? 'series' : 'movies');
              setSearchQuery((prev) =>
                prev.trim().toLowerCase() === genre.trim().toLowerCase() ? '' : genre
              );
            }}
            onSelectPerson={(person) => {
              const isBook = selectedMediaDetail.type === 'book';
              const isSeries = selectedMediaDetail.type === 'series';
              setSelectedMediaDetail(null);
              setActiveView(isBook ? 'books' : isSeries ? 'series' : 'movies');
              setSearchQuery((prev) =>
                prev.trim().toLowerCase() === person.trim().toLowerCase() ? '' : person
              );
            }}
          />
        )}

        {addMediaModalOpen && (
          <AddMediaModal onClose={() => setAddMediaModalOpen(false)} />
        )}

        {authModalOpen && <AuthModal onClose={() => setAuthModalOpen(false)} />}

        {tmdbKeyModalOpen && (
          <TmdbKeyModal
            isFirstLaunch={isFirstLaunchKeyPrompt}
            onClose={handleCloseTmdbKeyModal}
            onSaved={handleTmdbKeySaved}
          />
        )}

        {importExportModalOpen && (
          <ImportExportModal onClose={() => setImportExportModalOpen(false)} />
        )}
      </Suspense>

      <VistaTaskbar
        onOpenLogModal={handleOpenNewLog}
        onOpenAddMediaModal={handleOpenAddMediaModal}
        onOpenAuthModal={handleOpenAuthModal}
        onOpenTmdbKeyModal={handleOpenTmdbKeyModal}
        tmdbKeyVersion={tmdbKeyVersion}
        activeView={activeView}
        setActiveView={handleNavigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <MediaProvider>
          <MainApp />
        </MediaProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
