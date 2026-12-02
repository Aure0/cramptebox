import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useMedia } from '../context/MediaContext';
import { useLanguage } from '../context/LanguageContext';
import { WallpaperTheme } from '../types';
import { fetchTmdbStats, hasTmdbApiKey, TmdbStats } from '../services/tmdb';
import { BarChart2, Award, PlusSquare, Clapperboard, KeyRound } from 'lucide-react';

interface VistaTaskbarProps {
  onOpenLogModal: () => void;
  onOpenAddMediaModal: () => void;
  onOpenAuthModal: () => void;
  onOpenTmdbKeyModal?: () => void;
  tmdbKeyVersion?: number;
  activeView: string;
  setActiveView: (view: string) => void;
}

const THEME_SWATCHES: { id: WallpaperTheme; label: string; color: string }[] = [
  { id: 'matrix-green', label: 'Emerald Cinema', color: '#10b981' },
  { id: 'cyber-cyan', label: 'Arctic Cyan', color: '#38bdf8' },
  { id: 'amber-crt', label: 'Amber Projector', color: '#f59e0b' },
  { id: 'monochrome-stark', label: 'Monochrome Silver', color: '#e4e4e7' },
];

export const VistaTaskbar: React.FC<VistaTaskbarProps> = ({
  onOpenAddMediaModal,
  onOpenTmdbKeyModal,
  tmdbKeyVersion = 0,
  setActiveView,
}) => {
  const { activeTheme, setTheme } = useAuth();
  const { logs, watchlist } = useMedia();
  const { lang, t } = useLanguage();
  const [tmdbStats, setTmdbStats] = useState<TmdbStats | null>(null);

  useEffect(() => {
    let isMounted = true;
    if (!hasTmdbApiKey()) {
      setTmdbStats(null);
      return;
    }
    fetchTmdbStats().then((stats) => {
      if (isMounted && stats.totalTitles > 0) {
        setTmdbStats(stats);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [tmdbKeyVersion]);

  return (
    <footer className="w-full border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
        {/* Left: Brand & Real Catalog Metrics */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
            <Clapperboard size={14} className="cb-accent-text" />
            Cramptebox
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          {tmdbStats ? (
            <>
              <span className="font-mono tabular-nums text-[11px]">
                {tmdbStats.totalTitles.toLocaleString()}{' '}
                {lang === 'fr' ? 'titres TMDB' : 'TMDB titles'}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
            </>
          ) : (
            onOpenTmdbKeyModal && (
              <>
                <button
                  type="button"
                  onClick={onOpenTmdbKeyModal}
                  className="inline-flex items-center gap-1 text-amber-400 hover:underline cursor-pointer text-[11px]"
                >
                  <KeyRound size={11} />
                  <span>{lang === 'fr' ? 'Configurer clé TMDB' : 'Set TMDB key'}</span>
                </button>
                <span className="text-slate-600" aria-hidden="true">·</span>
              </>
            )
          )}
          <span className="font-mono tabular-nums text-[11px]">
            {logs.length} {lang === 'fr' ? 'entrées' : 'logs'}
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[11px]">
            {watchlist.length} watchlist
          </span>
        </div>

        {/* Right: Utility Shortcuts & Theme Swatches */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveView('stats')}
              className="inline-flex items-center gap-1.5 hover:text-slate-100 transition-colors cursor-pointer"
            >
              <BarChart2 size={13} className="cb-accent-text" />
              <span>{lang === 'fr' ? 'Stats' : 'Stats'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('achievements')}
              className="inline-flex items-center gap-1.5 hover:text-slate-100 transition-colors cursor-pointer"
            >
              <Award size={13} className="text-amber-400" />
              <span>{t('nav.achievements')}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddMediaModal}
              className="inline-flex items-center gap-1.5 hover:text-slate-100 transition-colors cursor-pointer"
            >
              <PlusSquare size={13} />
              <span>{lang === 'fr' ? 'Ajouter un titre' : 'Add title'}</span>
            </button>
          </div>

          <div className="h-3.5 w-px bg-[var(--border-subtle)] hidden sm:block" />

          <div className="flex items-center gap-1.5" role="group" aria-label="Color theme">
            {THEME_SWATCHES.map((swatch) => {
              const isSelected = activeTheme === swatch.id;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => setTheme(swatch.id)}
                  title={swatch.label}
                  aria-label={`Switch to ${swatch.label} theme`}
                  className={`w-4 h-4 rounded-full cursor-pointer transition-transform duration-150 ${
                    isSelected
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-[var(--bg-inset)] scale-110'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: swatch.color }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
};
