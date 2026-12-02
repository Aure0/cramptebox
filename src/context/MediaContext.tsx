import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react';
import { MediaItem, LogEntry, UserList } from '../types';
import { INITIAL_MEDIA_CATALOG, INITIAL_LOGS, INITIAL_USER_LISTS } from '../data/initialCatalog';
import { useAuth } from './AuthContext';

export interface CrampteboxBackupPayload {
  version: number;
  exportedAt: string;
  logs: LogEntry[];
  watchlist: string[];
  userLists: UserList[];
  mediaCatalog: MediaItem[];
}

interface MediaContextType {
  mediaList: MediaItem[];
  logs: LogEntry[];
  watchlist: string[];
  userLists: UserList[];
  logMedia: (entry: Omit<LogEntry, 'id' | 'createdAt' | 'likesCount'>) => void;
  updateLog: (id: string, updates: Partial<LogEntry>) => void;
  deleteLog: (id: string) => void;
  toggleWatchlist: (mediaId: string) => void;
  isInWatchlist: (mediaId: string) => boolean;
  toggleLikeLog: (logId: string) => void;
  addCustomMedia: (item: Omit<MediaItem, 'id' | 'averageRating' | 'voteCount'>) => MediaItem;
  registerMediaItem: (item: MediaItem) => void;
  registerMediaItems: (items: MediaItem[]) => void;
  createCustomList: (title: string, description: string, mediaIds: string[]) => void;
  deleteCustomList: (listId: string) => void;
  importLogsBatch: (entries: LogEntry[], newMedia?: MediaItem[]) => number;
  importBackupPayload: (payload: Partial<CrampteboxBackupPayload>) => {
    logsAdded: number;
    listsAdded: number;
    watchlistAdded: number;
  };
  getMediaById: (id: string) => MediaItem | undefined;
  getLogsForMedia: (mediaId: string) => LogEntry[];
  getLogsForUser: (userId: string) => LogEntry[];
  getWatchlistMedia: () => MediaItem[];
}

const MediaContext = createContext<MediaContextType | undefined>(undefined);

const MOCK_USERNAMES = ['VistaGamer07', 'Cinephile_99', 'RetroViewer', 'VistaFanatic'];
const MAX_CACHED_CATALOG_ITEMS = 400;

export const MediaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  const [mediaList, setMediaList] = useState<MediaItem[]>(() => {
    try {
      const saved = localStorage.getItem('mediabox_catalog');
      const parsed: MediaItem[] = saved ? JSON.parse(saved) : INITIAL_MEDIA_CATALOG;
      const seen = new Set<string>();
      const unique: MediaItem[] = [];
      for (const item of parsed) {
        if (item?.id && !seen.has(item.id)) {
          seen.add(item.id);
          unique.push(item);
        }
      }
      return unique;
    } catch {
      return INITIAL_MEDIA_CATALOG;
    }
  });

  const [logs, setLogs] = useState<LogEntry[]>(() => {
    try {
      const saved = localStorage.getItem('mediabox_logs');
      const parsed = saved ? JSON.parse(saved) : INITIAL_LOGS;
      return Array.isArray(parsed)
        ? parsed.filter(
            (l: LogEntry) =>
              l &&
              l.userName &&
              !MOCK_USERNAMES.includes(l.userName) &&
              !l.id?.startsWith('mock_')
          )
        : [];
    } catch {
      return [];
    }
  });

  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('mediabox_watchlist');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [userLists, setUserLists] = useState<UserList[]>(() => {
    try {
      const saved = localStorage.getItem('mediabox_lists');
      const parsed = saved ? JSON.parse(saved) : INITIAL_USER_LISTS;
      return Array.isArray(parsed)
        ? parsed.filter(
            (list: UserList) =>
              list &&
              list.userName &&
              !MOCK_USERNAMES.includes(list.userName) &&
              !list.id?.startsWith('mock_')
          )
        : [];
    } catch {
      return [];
    }
  });

  // O(1) lookup indices
  const mediaById = useMemo(() => {
    const map = new Map<string, MediaItem>();
    for (const item of mediaList) {
      map.set(item.id, item);
    }
    return map;
  }, [mediaList]);

  const watchlistSet = useMemo(() => new Set(watchlist), [watchlist]);

  // Debounced localStorage write for large catalog to avoid blocking UI frames
  const catalogSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (catalogSaveTimerRef.current) {
      clearTimeout(catalogSaveTimerRef.current);
    }
    catalogSaveTimerRef.current = setTimeout(() => {
      try {
        const referencedIds = new Set<string>(watchlist);
        logs.forEach((l) => referencedIds.add(l.mediaId));
        userLists.forEach((list) => list.mediaIds.forEach((id) => referencedIds.add(id)));

        const toPersist =
          mediaList.length <= MAX_CACHED_CATALOG_ITEMS
            ? mediaList
            : [
                ...mediaList.filter((m) => referencedIds.has(m.id) || m.id.startsWith('custom_')),
                ...mediaList
                  .filter((m) => !referencedIds.has(m.id) && !m.id.startsWith('custom_'))
                  .slice(0, MAX_CACHED_CATALOG_ITEMS),
              ];

        localStorage.setItem('mediabox_catalog', JSON.stringify(toPersist));
      } catch {
        // Ignore storage quota overflow gracefully
      }
    }, 350);

    return () => {
      if (catalogSaveTimerRef.current) {
        clearTimeout(catalogSaveTimerRef.current);
      }
    };
  }, [mediaList, logs, watchlist, userLists]);

  useEffect(() => {
    try {
      localStorage.setItem('mediabox_logs', JSON.stringify(logs));
    } catch {
      // Ignore storage error
    }
  }, [logs]);

  useEffect(() => {
    try {
      localStorage.setItem('mediabox_watchlist', JSON.stringify(watchlist));
    } catch {
      // Ignore storage error
    }
  }, [watchlist]);

  useEffect(() => {
    try {
      localStorage.setItem('mediabox_lists', JSON.stringify(userLists));
    } catch {
      // Ignore storage error
    }
  }, [userLists]);

  // Cleanly append log without nested setState inside updater or clobbering TMDB/Open Library ratings
  const logMedia = useCallback(
    (entryData: Omit<LogEntry, 'id' | 'createdAt' | 'likesCount'>) => {
      const newLog: LogEntry = {
        ...entryData,
        id: 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        createdAt: new Date().toISOString(),
        likesCount: 0,
      };
      setLogs((prevLogs) => [newLog, ...prevLogs]);
    },
    []
  );

  const updateLog = useCallback((id: string, updates: Partial<LogEntry>) => {
    setLogs((prev) =>
      prev.map((log) => (log.id === id ? { ...log, ...updates, id: log.id } : log))
    );
  }, []);

  const deleteLog = useCallback((id: string) => {
    setLogs((prev) => prev.filter((l) => l.id !== id));
  }, []);

  const toggleWatchlist = useCallback((mediaId: string) => {
    setWatchlist((prev) =>
      prev.includes(mediaId) ? prev.filter((id) => id !== mediaId) : [...prev, mediaId]
    );
  }, []);

  const isInWatchlist = useCallback((mediaId: string) => watchlistSet.has(mediaId), [watchlistSet]);

  const toggleLikeLog = useCallback((logId: string) => {
    setLogs((prev) =>
      prev.map((log) => (log.id === logId ? { ...log, likesCount: log.likesCount + 1 } : log))
    );
  }, []);

  const registerMediaItem = useCallback((item: MediaItem) => {
    setMediaList((prev) => {
      const idx = prev.findIndex((m) => m.id === item.id);
      if (idx !== -1) {
        const existing = prev[idx];
        const hasNewDetails =
          (item.director && !existing.director) ||
          (item.runtime && !existing.runtime) ||
          item.cast.length > existing.cast.length ||
          item.synopsis.length > existing.synopsis.length ||
          item.title !== existing.title;
        if (!hasNewDetails) return prev;
        const copy = [...prev];
        copy[idx] = { ...existing, ...item };
        return copy;
      }
      return [item, ...prev];
    });
  }, []);

  const registerMediaItems = useCallback((items: MediaItem[]) => {
    if (!items || items.length === 0) return;
    setMediaList((prev) => {
      const indexById = new Map<string, number>();
      prev.forEach((m, i) => indexById.set(m.id, i));
      const next = [...prev];
      const novel: MediaItem[] = [];
      let changed = false;

      for (const item of items) {
        if (!item?.id) continue;
        const existingIdx = indexById.get(item.id);
        if (existingIdx !== undefined) {
          // Update localized title/synopsis when language switches
          if (next[existingIdx].title !== item.title || next[existingIdx].synopsis !== item.synopsis) {
            next[existingIdx] = { ...next[existingIdx], ...item };
            changed = true;
          }
        } else {
          indexById.set(item.id, -1);
          novel.push(item);
          changed = true;
        }
      }

      if (!changed) return prev;
      return novel.length > 0 ? [...novel, ...next] : next;
    });
  }, []);

  const addCustomMedia = useCallback(
    (itemData: Omit<MediaItem, 'id' | 'averageRating' | 'voteCount'>) => {
      const newItem: MediaItem = {
        ...itemData,
        id: 'custom_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5),
        averageRating: 0,
        voteCount: 0,
      };
      setMediaList((prev) => [newItem, ...prev]);
      return newItem;
    },
    []
  );

  const createCustomList = useCallback(
    (title: string, description: string, mediaIds: string[]) => {
      if (!user) return;
      const newList: UserList = {
        id: 'list_' + Date.now(),
        userId: user.id,
        userName: user.username,
        userAvatar: user.avatar,
        title,
        description,
        mediaIds,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setUserLists((prev) => [newList, ...prev]);
    },
    [user]
  );

  const deleteCustomList = useCallback((listId: string) => {
    setUserLists((prev) => prev.filter((list) => list.id !== listId));
  }, []);

  const importLogsBatch = useCallback(
    (entries: LogEntry[], newMedia: MediaItem[] = []): number => {
      if (newMedia.length > 0) {
        registerMediaItems(newMedia);
      }
      if (!entries.length) return 0;

      let addedCount = 0;
      setLogs((prev) => {
        const existingFingerprints = new Set(
          prev.map(
            (l) => `${l.userId}::${l.mediaTitle.toLowerCase()}::${l.watchedDate}::${l.rating}`
          )
        );
        const novel: LogEntry[] = [];
        for (const entry of entries) {
          const fp = `${entry.userId}::${entry.mediaTitle.toLowerCase()}::${entry.watchedDate}::${entry.rating}`;
          if (!existingFingerprints.has(fp)) {
            existingFingerprints.add(fp);
            novel.push(entry);
            addedCount++;
          }
        }
        return novel.length > 0 ? [...novel, ...prev] : prev;
      });
      return addedCount;
    },
    [registerMediaItems]
  );

  const importBackupPayload = useCallback(
    (payload: Partial<CrampteboxBackupPayload>) => {
      if (Array.isArray(payload.mediaCatalog) && payload.mediaCatalog.length > 0) {
        registerMediaItems(payload.mediaCatalog);
      }

      let logsAdded = 0;
      if (Array.isArray(payload.logs) && payload.logs.length > 0) {
        setLogs((prev) => {
          const existingIds = new Set(prev.map((l) => l.id));
          const novel = payload.logs!.filter((l) => l?.id && !existingIds.has(l.id));
          logsAdded = novel.length;
          return novel.length > 0 ? [...novel, ...prev] : prev;
        });
      }

      let listsAdded = 0;
      if (Array.isArray(payload.userLists) && payload.userLists.length > 0) {
        setUserLists((prev) => {
          const existingIds = new Set(prev.map((list) => list.id));
          const novel = payload.userLists!.filter((list) => list?.id && !existingIds.has(list.id));
          listsAdded = novel.length;
          return novel.length > 0 ? [...novel, ...prev] : prev;
        });
      }

      let watchlistAdded = 0;
      if (Array.isArray(payload.watchlist) && payload.watchlist.length > 0) {
        setWatchlist((prev) => {
          const existing = new Set(prev);
          const novel = payload.watchlist!.filter((id) => typeof id === 'string' && !existing.has(id));
          watchlistAdded = novel.length;
          return novel.length > 0 ? [...prev, ...novel] : prev;
        });
      }

      return { logsAdded, listsAdded, watchlistAdded };
    },
    [registerMediaItems]
  );

  const getMediaById = useCallback((id: string) => mediaById.get(id), [mediaById]);

  const getLogsForMedia = useCallback(
    (mediaId: string) => logs.filter((l) => l.mediaId === mediaId),
    [logs]
  );

  const getLogsForUser = useCallback(
    (userId: string) => logs.filter((l) => l.userId === userId),
    [logs]
  );

  const getWatchlistMedia = useCallback(
    () =>
      watchlist
        .map((id) => mediaById.get(id))
        .filter((item): item is MediaItem => item !== undefined),
    [watchlist, mediaById]
  );

  const value = useMemo(
    () => ({
      mediaList,
      logs,
      watchlist,
      userLists,
      logMedia,
      updateLog,
      deleteLog,
      toggleWatchlist,
      isInWatchlist,
      toggleLikeLog,
      addCustomMedia,
      registerMediaItem,
      registerMediaItems,
      createCustomList,
      deleteCustomList,
      importLogsBatch,
      importBackupPayload,
      getMediaById,
      getLogsForMedia,
      getLogsForUser,
      getWatchlistMedia,
    }),
    [
      mediaList,
      logs,
      watchlist,
      userLists,
      logMedia,
      updateLog,
      deleteLog,
      toggleWatchlist,
      isInWatchlist,
      toggleLikeLog,
      addCustomMedia,
      registerMediaItem,
      registerMediaItems,
      createCustomList,
      deleteCustomList,
      importLogsBatch,
      importBackupPayload,
      getMediaById,
      getLogsForMedia,
      getLogsForUser,
      getWatchlistMedia,
    ]
  );

  return <MediaContext.Provider value={value}>{children}</MediaContext.Provider>;
};

export const useMedia = () => {
  const context = useContext(MediaContext);
  if (!context) {
    throw new Error('useMedia must be used within a MediaProvider');
  }
  return context;
};
