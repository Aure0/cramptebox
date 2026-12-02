import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { UserProfile, WallpaperTheme } from '../types';
import { VISTA_AVATARS } from '../data/avatars';

interface AuthResponse {
  success: boolean;
  error?: string;
}

interface AuthContextType {
  user: UserProfile | null;
  allUsers: UserProfile[];
  activeTheme: WallpaperTheme;
  login: (usernameOrEmail: string, password?: string) => AuthResponse;
  register: (
    username: string,
    email: string,
    password?: string,
    avatarUrl?: string,
    bio?: string
  ) => AuthResponse;
  switchAccount: (userId: string) => void;
  logout: () => void;
  updateProfile: (updated: Partial<UserProfile>) => void;
  setFavoriteMedia: (mediaIds: string[]) => AuthResponse;
  setTheme: (theme: WallpaperTheme) => void;
  toggleSound: () => void;
  getUserById: (userId: string) => UserProfile | undefined;
  toggleFollowUser: (targetUserId: string) => void;
  importUsers: (incomingUsers: UserProfile[]) => number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MOCK_USERNAMES = ['VistaGamer07', 'Cinephile_99', 'RetroViewer', 'VistaFanatic'];
const GUEST_THEME_KEY = 'cramptebox_guest_theme';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [allUsers, setAllUsers] = useState<UserProfile[]>(() => {
    try {
      const saved = localStorage.getItem('cramptebox_users');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed)
        ? parsed.filter(
            (u: UserProfile) =>
              u &&
              u.username &&
              !MOCK_USERNAMES.includes(u.username) &&
              !u.id?.startsWith('mock_')
          )
        : [];
    } catch {
      return [];
    }
  });

  // Respect explicit sign-out across reloads (only restore when a saved user ID exists)
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const savedId = localStorage.getItem('cramptebox_current_user_id');
      if (savedId) {
        return allUsers.find((u) => u.id === savedId) || null;
      }
      return null;
    } catch {
      return null;
    }
  });

  const [guestTheme, setGuestTheme] = useState<WallpaperTheme>(() => {
    try {
      const saved = localStorage.getItem(GUEST_THEME_KEY) as WallpaperTheme | null;
      return saved || 'matrix-green';
    } catch {
      return 'matrix-green';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('cramptebox_users', JSON.stringify(allUsers));
    } catch {
      // Ignore storage error
    }
  }, [allUsers]);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem('cramptebox_current_user_id', user.id);
      } else {
        localStorage.removeItem('cramptebox_current_user_id');
      }
    } catch {
      // Ignore storage error
    }
  }, [user]);

  const activeTheme: WallpaperTheme = user?.theme || guestTheme;

  const getUserById = useCallback(
    (userId: string) => allUsers.find((u) => u.id === userId),
    [allUsers]
  );

  const login = useCallback(
    (usernameOrEmail: string, password?: string): AuthResponse => {
      const term = usernameOrEmail.trim().toLowerCase();
      if (!term) return { success: false, error: 'Please enter your username.' };
      if (!password || !password.trim()) {
        return { success: false, error: 'Password is required to sign in.' };
      }

      const existing = allUsers.find(
        (u) => u.username.toLowerCase() === term || u.email.toLowerCase() === term
      );

      if (!existing) {
        return { success: false, error: 'Account not found. Check your username or create one.' };
      }

      if (existing.password && existing.password !== password.trim()) {
        return { success: false, error: 'Incorrect password. Please try again.' };
      }

      setUser(existing);
      return { success: true };
    },
    [allUsers]
  );

  const register = useCallback(
    (
      username: string,
      email: string,
      password?: string,
      avatarUrl?: string,
      bio?: string
    ): AuthResponse => {
      const trimmedUsername = username.trim();
      const trimmedEmail = email.trim().toLowerCase();

      if (!trimmedUsername) {
        return { success: false, error: 'Username is required.' };
      }
      if (!password || !password.trim()) {
        return { success: false, error: 'Password is required to create an account.' };
      }

      if (allUsers.some((u) => u.username.toLowerCase() === trimmedUsername.toLowerCase())) {
        return { success: false, error: `Username @${trimmedUsername} is already taken.` };
      }

      if (trimmedEmail && allUsers.some((u) => u.email.toLowerCase() === trimmedEmail)) {
        return { success: false, error: `Email ${trimmedEmail} is already registered.` };
      }

      const newUser: UserProfile = {
        id: 'usr_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        username: trimmedUsername,
        email: trimmedEmail || `${trimmedUsername.toLowerCase().replace(/[^a-z0-9]/g, '')}@cramptebox.local`,
        password: password.trim(),
        avatar: avatarUrl || VISTA_AVATARS[Math.floor(Math.random() * VISTA_AVATARS.length)].url,
        bio: bio?.trim() || 'Tracking movies, series, and books on Cramptebox.',
        joinedDate: new Date().toISOString().split('T')[0],
        favoriteMediaIds: [],
        theme: guestTheme,
        playSoundEffects: false,
        followers: [],
        following: [],
      };

      setAllUsers((prev) => [...prev, newUser]);
      setUser(newUser);
      return { success: true };
    },
    [allUsers, guestTheme]
  );

  const switchAccount = useCallback(
    (userId: string) => {
      const target = allUsers.find((u) => u.id === userId);
      if (target) setUser(target);
    },
    [allUsers]
  );

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    (updated: Partial<UserProfile>) => {
      if (!user) return;
      const newProfile = { ...user, ...updated };
      setUser(newProfile);
      setAllUsers((prev) => prev.map((u) => (u.id === user.id ? newProfile : u)));
    },
    [user]
  );

  const setFavoriteMedia = useCallback(
    (mediaIds: string[]): AuthResponse => {
      if (!user) {
        return { success: false, error: 'Sign in required to pin titles to your Top 4.' };
      }
      if (mediaIds.length > 4) {
        return {
          success: false,
          error: 'Your Top 4 Favorites is full (4/4). Unpin a title before adding another.',
        };
      }
      updateProfile({ favoriteMediaIds: mediaIds });
      return { success: true };
    },
    [user, updateProfile]
  );

  const setTheme = useCallback(
    (theme: WallpaperTheme) => {
      setGuestTheme(theme);
      try {
        localStorage.setItem(GUEST_THEME_KEY, theme);
      } catch {
        // Ignore storage error
      }
      if (user) {
        updateProfile({ theme });
      }
    },
    [user, updateProfile]
  );

  const toggleSound = useCallback(() => {
    if (!user) return;
    updateProfile({ playSoundEffects: !user.playSoundEffects });
  }, [user, updateProfile]);

  const toggleFollowUser = useCallback(
    (targetUserId: string) => {
      if (!user || user.id === targetUserId) return;
      const isFollowing = (user.following || []).includes(targetUserId);

      const updatedUserFollowing = isFollowing
        ? (user.following || []).filter((id) => id !== targetUserId)
        : [...(user.following || []), targetUserId];

      updateProfile({ following: updatedUserFollowing });

      setAllUsers((prev) =>
        prev.map((u) => {
          if (u.id === targetUserId) {
            const currentFollowers = u.followers || [];
            const updatedFollowers = isFollowing
              ? currentFollowers.filter((id) => id !== user.id)
              : [...currentFollowers, user.id];
            return { ...u, followers: updatedFollowers };
          }
          return u;
        })
      );
    },
    [user, updateProfile]
  );

  // Merge friend accounts from a shared Cramptebox JSON backup without overwriting existing accounts
  const importUsers = useCallback((incomingUsers: UserProfile[]): number => {
    if (!Array.isArray(incomingUsers) || incomingUsers.length === 0) return 0;
    let added = 0;
    setAllUsers((prev) => {
      const existingIds = new Set(prev.map((u) => u.id));
      const existingNames = new Set(prev.map((u) => u.username.toLowerCase()));
      const novel: UserProfile[] = [];
      for (const u of incomingUsers) {
        if (!u?.id || !u?.username) continue;
        if (!existingIds.has(u.id) && !existingNames.has(u.username.toLowerCase())) {
          existingIds.add(u.id);
          existingNames.add(u.username.toLowerCase());
          novel.push(u);
          added++;
        }
      }
      return novel.length > 0 ? [...prev, ...novel] : prev;
    });
    return added;
  }, []);

  const value = useMemo(
    () => ({
      user,
      allUsers,
      activeTheme,
      login,
      register,
      switchAccount,
      logout,
      updateProfile,
      setFavoriteMedia,
      setTheme,
      toggleSound,
      getUserById,
      toggleFollowUser,
      importUsers,
    }),
    [
      user,
      allUsers,
      activeTheme,
      login,
      register,
      switchAccount,
      logout,
      updateProfile,
      setFavoriteMedia,
      setTheme,
      toggleSound,
      getUserById,
      toggleFollowUser,
      importUsers,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
