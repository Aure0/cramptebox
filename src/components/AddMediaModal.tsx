import React, { useState } from 'react';
import { AeroWindow } from './AeroWindow';
import { MediaType } from '../types';
import { useMedia } from '../context/MediaContext';
import { PlusSquare, Check } from 'lucide-react';

interface AddMediaModalProps {
  onClose: () => void;
}

function createPlaceholderSvg(label: string, width: number, height: number): string {
  const safe = label.replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#10151e"/><rect x="12" y="12" width="${width - 24}" height="${height - 24}" rx="8" fill="none" stroke="#334155" stroke-width="1.5"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="18" font-weight="600">${safe}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const AddMediaModal: React.FC<AddMediaModalProps> = ({ onClose }) => {
  const { addCustomMedia } = useMedia();

  const [title, setTitle] = useState('');
  const [type, setType] = useState<MediaType>('movie');
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [creatorName, setCreatorName] = useState('');
  const [runtime, setRuntime] = useState('');
  const [seasons, setSeasons] = useState<number | undefined>(undefined);
  const [pageCount, setPageCount] = useState<number | undefined>(undefined);
  const [genresInput, setGenresInput] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [castInput, setCastInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const genres = genresInput
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);

    const cast = castInput
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const fallbackPoster = createPlaceholderSvg(title.trim().slice(0, 22), 400, 600);
    const fallbackBackdrop = createPlaceholderSvg(title.trim().slice(0, 28), 1000, 420);

    addCustomMedia({
      title: title.trim(),
      type,
      year: Number(year) || new Date().getFullYear(),
      director: type === 'movie' ? creatorName.trim() || undefined : undefined,
      creator: type === 'series' || type === 'anime' ? creatorName.trim() || undefined : undefined,
      author: type === 'book' ? creatorName.trim() || undefined : undefined,
      authors: type === 'book' && creatorName.trim() ? [creatorName.trim()] : undefined,
      runtime: type !== 'series' && type !== 'book' ? runtime.trim() || undefined : undefined,
      seasons: type === 'series' && seasons ? Number(seasons) : undefined,
      pageCount: type === 'book' && pageCount ? Number(pageCount) : undefined,
      genres: genres.length ? genres : ['General'],
      synopsis: synopsis.trim() || 'Custom entry added to your Cramptebox catalog.',
      posterUrl: posterUrl.trim() || fallbackPoster,
      backdropUrl: fallbackBackdrop,
      cast: cast.length ? cast : [],
    });

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl">
        <AeroWindow
          title="Add Custom Title"
          icon={<PlusSquare size={15} className="cb-accent-text" />}
          onClose={onClose}
          maxWidth="max-w-xl"
        >
          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Title <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter title..."
                  className="input-term text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Category</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as MediaType)}
                  className="input-term text-xs"
                >
                  <option value="movie">Movie</option>
                  <option value="series">TV Series</option>
                  <option value="book">Book</option>
                  <option value="anime">Anime</option>
                  <option value="music">Music</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Year</label>
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="input-term font-mono text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  {type === 'book' ? 'Author' : type === 'series' ? 'Creator' : 'Director'}
                </label>
                <input
                  type="text"
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  placeholder={type === 'book' ? 'Author name' : 'Director / Creator'}
                  className="input-term text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  {type === 'book' ? 'Pages' : type === 'series' ? 'Seasons' : 'Runtime'}
                </label>
                {type === 'book' ? (
                  <input
                    type="number"
                    min={1}
                    placeholder="e.g. 320"
                    value={pageCount || ''}
                    onChange={(e) => setPageCount(Number(e.target.value) || undefined)}
                    className="input-term font-mono text-xs"
                  />
                ) : type === 'series' ? (
                  <input
                    type="number"
                    min={1}
                    placeholder="e.g. 3"
                    value={seasons || ''}
                    onChange={(e) => setSeasons(Number(e.target.value) || undefined)}
                    className="input-term font-mono text-xs"
                  />
                ) : (
                  <input
                    type="text"
                    placeholder="e.g. 2h 15m"
                    value={runtime}
                    onChange={(e) => setRuntime(e.target.value)}
                    className="input-term text-xs"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Genres (comma separated)
              </label>
              <input
                type="text"
                value={genresInput}
                onChange={(e) => setGenresInput(e.target.value)}
                placeholder="e.g. Drama, Sci-Fi, Mystery"
                className="input-term text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Synopsis</label>
              <textarea
                rows={2}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Brief summary..."
                className="input-term text-xs resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Poster / Cover URL (optional)
                </label>
                <input
                  type="url"
                  value={posterUrl}
                  onChange={(e) => setPosterUrl(e.target.value)}
                  placeholder="https://..."
                  className="input-term text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  {type === 'book' ? 'Additional contributors' : 'Cast (comma separated)'}
                </label>
                <input
                  type="text"
                  value={castInput}
                  onChange={(e) => setCastInput(e.target.value)}
                  placeholder="Name 1, Name 2"
                  className="input-term text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
              <button type="button" onClick={onClose} className="btn-term text-xs">
                Cancel
              </button>
              <button type="submit" className="btn-term btn-term-primary text-xs">
                <Check size={14} /> Add to catalog
              </button>
            </div>
          </form>
        </AeroWindow>
      </div>
    </div>
  );
};
