import React, { useState, useRef } from 'react';
import { AeroWindow } from './AeroWindow';
import { useAuth } from '../context/AuthContext';
import { useMedia, CrampteboxBackupPayload } from '../context/MediaContext';
import { useLanguage } from '../context/LanguageContext';
import { LogEntry, MediaItem, ReadingStatus } from '../types';
import {
  Download,
  Upload,
  FileSpreadsheet,
  FileJson,
  CheckCircle2,
  AlertTriangle,
  Users,
} from 'lucide-react';

interface ImportExportModalProps {
  onClose: () => void;
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, escaped quotes, and multiline reviews
 */
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell !== '')) rows.push(row);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.replace(/^\uFEFF/, '').trim());
  return rows.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    return obj;
  });
}

function escapeCsvCell(val: string | number | boolean | undefined): string {
  const str = val === undefined || val === null ? '' : String(val);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function createPlaceholderPoster(title: string, badge: string): string {
  const safeTitle = title.slice(0, 22).replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="480" viewBox="0 0 320 480"><rect width="100%" height="100%" fill="#10151e"/><rect x="12" y="12" width="296" height="456" rx="8" fill="none" stroke="#334155" stroke-width="1.5"/><text x="50%" y="44%" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="13" font-weight="600">${badge}</text><text x="50%" y="52%" text-anchor="middle" fill="#e2e8f0" font-family="sans-serif" font-size="16" font-weight="700">${safeTitle}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function normalizeDate(raw?: string): string {
  if (!raw) return new Date().toISOString().split('T')[0];
  const cleaned = raw.trim().replace(/\//g, '-');
  const match = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
  }
  return new Date().toISOString().split('T')[0];
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const ImportExportModal: React.FC<ImportExportModalProps> = ({ onClose }) => {
  const { user, allUsers, importUsers } = useAuth();
  const { logs, watchlist, userLists, mediaList, importLogsBatch, importBackupPayload } = useMedia();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';

  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const letterboxdInputRef = useRef<HTMLInputElement>(null);
  const goodreadsInputRef = useRef<HTMLInputElement>(null);

  const handleExportJson = () => {
    const referencedIds = new Set<string>(watchlist);
    logs.forEach((l) => referencedIds.add(l.mediaId));
    userLists.forEach((list) => list.mediaIds.forEach((id) => referencedIds.add(id)));

    const payload: CrampteboxBackupPayload & { users: typeof allUsers } = {
      version: 2,
      exportedAt: new Date().toISOString(),
      users: allUsers,
      logs,
      watchlist,
      userLists,
      mediaCatalog: mediaList.filter((m) => referencedIds.has(m.id) || m.id.startsWith('custom_')),
    };

    const dateTag = new Date().toISOString().split('T')[0];
    triggerDownload(
      `cramptebox-backup-${dateTag}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    setStatus({
      type: 'success',
      text: isFr
        ? `Sauvegarde exportée (${logs.length} entrées, ${allUsers.length} comptes, ${userLists.length} listes).`
        : `Backup exported (${logs.length} logs, ${allUsers.length} accounts, ${userLists.length} lists).`,
    });
  };

  const handleExportCsv = () => {
    const headers = [
      'Title',
      'Year',
      'Type',
      'Rating',
      'WatchedDate',
      'Rewatch',
      'Liked',
      'Status',
      'Progress',
      'Tags',
      'Review',
    ];
    const targetLogs = user ? logs.filter((l) => l.userId === user.id) : logs;
    const rows = targetLogs.map((l) => {
      const progress =
        l.mediaType === 'book' && l.pagesRead !== undefined
          ? `${l.pagesRead}/${l.totalPages || '?'} pages`
          : l.mediaType === 'series' && l.currentSeason
          ? `S${l.currentSeason}E${l.currentEpisode || 1}`
          : '';
      const statusVal = l.readingStatus || l.watchStatus || '';
      return [
        l.mediaTitle,
        l.mediaYear,
        l.mediaType,
        l.rating,
        l.watchedDate,
        l.rewatch ? 'Yes' : 'No',
        l.liked ? 'Yes' : 'No',
        statusVal,
        progress,
        (l.tags || []).join(', '),
        l.review || '',
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const dateTag = new Date().toISOString().split('T')[0];
    triggerDownload(`cramptebox-diary-${dateTag}.csv`, csv, 'text/csv;charset=utf-8;');
    setStatus({
      type: 'success',
      text: isFr
        ? `Export CSV terminé (${targetLogs.length} entrées).`
        : `Diary CSV exported (${targetLogs.length} entries).`,
    });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const usersAdded = Array.isArray(parsed.users) ? importUsers(parsed.users) : 0;
      const res = importBackupPayload(parsed);

      setStatus({
        type: 'success',
        text: isFr
          ? `Import fusionné : +${res.logsAdded} entrées, +${res.listsAdded} listes, +${res.watchlistAdded} watchlist, +${usersAdded} compte(s).`
          : `Merged backup: +${res.logsAdded} logs, +${res.listsAdded} lists, +${res.watchlistAdded} watchlist items, +${usersAdded} account(s).`,
      });
    } catch {
      setStatus({
        type: 'error',
        text: isFr
          ? 'Fichier JSON invalide. Sélectionnez une sauvegarde Cramptebox (.json).'
          : 'Invalid JSON file. Please choose a valid Cramptebox backup (.json).',
      });
    }
  };

  const handleImportLetterboxdCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!user) {
      setStatus({
        type: 'error',
        text: isFr
          ? 'Connectez-vous d’abord à votre compte avant d’importer un CSV.'
          : 'Please sign in to your account before importing a CSV.',
      });
      return;
    }

    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length === 0) {
        setStatus({
          type: 'error',
          text: isFr ? 'Aucune ligne valide trouvée dans le CSV.' : 'No valid rows found in CSV.',
        });
        return;
      }

      const newMedia: MediaItem[] = [];
      const newLogs: LogEntry[] = [];

      rows.forEach((r, idx) => {
        const title = r['Name'] || r['Title'] || r['Film'];
        if (!title) return;
        const year = parseInt(r['Year'] || '', 10) || new Date().getFullYear();
        const rating = Math.min(5, Math.max(0.5, parseFloat(r['Rating'] || '0') || 3.5));
        const watchedDate = normalizeDate(r['Watched Date'] || r['Date'] || r['WatchedDate']);
        const rewatch = /^(yes|true|1)$/i.test(r['Rewatch'] || '');
        const tags = (r['Tags'] || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        const review = r['Review'] || undefined;

        const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${year}`;
        const mediaId = `imported_movie_${slug}`;
        const poster = createPlaceholderPoster(title, 'FILM');

        newMedia.push({
          id: mediaId,
          title,
          type: 'movie',
          year,
          genres: ['Imported'],
          synopsis: review || 'Imported from Letterboxd CSV.',
          posterUrl: poster,
          backdropUrl: poster,
          cast: [],
          averageRating: 0,
          voteCount: 0,
        });

        newLogs.push({
          id: `imp_lb_${Date.now()}_${idx}`,
          userId: user.id,
          userName: user.username,
          userAvatar: user.avatar,
          mediaId,
          mediaTitle: title,
          mediaType: 'movie',
          mediaPoster: poster,
          mediaYear: year,
          rating,
          liked: rating >= 4.5,
          watchedDate,
          rewatch,
          review,
          tags: tags.length ? tags : ['letterboxd-import'],
          createdAt: new Date().toISOString(),
          likesCount: 0,
        });
      });

      const added = importLogsBatch(newLogs, newMedia);
      setStatus({
        type: 'success',
        text: isFr
          ? `${added} film(s) importé(s) depuis Letterboxd !`
          : `Imported ${added} film entries from Letterboxd CSV!`,
      });
    } catch {
      setStatus({
        type: 'error',
        text: isFr
          ? 'Impossible de lire ce fichier CSV Letterboxd.'
          : 'Could not parse this Letterboxd CSV file.',
      });
    }
  };

  const handleImportGoodreadsCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!user) {
      setStatus({
        type: 'error',
        text: isFr
          ? 'Connectez-vous d’abord à votre compte avant d’importer un CSV.'
          : 'Please sign in to your account before importing a CSV.',
      });
      return;
    }

    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length === 0) {
        setStatus({
          type: 'error',
          text: isFr ? 'Aucune ligne valide trouvée dans le CSV.' : 'No valid rows found in CSV.',
        });
        return;
      }

      const newMedia: MediaItem[] = [];
      const newLogs: LogEntry[] = [];

      rows.forEach((r, idx) => {
        const title = r['Title'];
        if (!title) return;
        const author = r['Author'] || r['Author l-f'] || undefined;
        const year =
          parseInt(r['Original Publication Year'] || r['Year Published'] || '', 10) ||
          new Date().getFullYear();
        const pages = parseInt(r['Number of Pages'] || '', 10) || undefined;
        const rawRating = parseFloat(r['My Rating'] || '0');
        const rating = rawRating > 0 ? Math.min(5, Math.max(0.5, rawRating)) : 3.5;
        const watchedDate = normalizeDate(r['Date Read'] || r['Date Added']);
        const rawShelf = (r['Exclusive Shelf'] || '').toLowerCase();
        const readingStatus: ReadingStatus =
          rawShelf === 'currently-reading'
            ? 'currently_reading'
            : rawShelf === 'to-read'
            ? 'want_to_read'
            : 'read';
        const review = r['My Review'] || undefined;
        const isbn = (r['ISBN13'] || r['ISBN'] || '').replace(/[="]/g, '').trim() || undefined;

        const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${year}`;
        const mediaId = `imported_book_${slug}`;
        const poster = isbn
          ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`
          : createPlaceholderPoster(title, 'BOOK');

        newMedia.push({
          id: mediaId,
          title,
          type: 'book',
          year,
          author,
          authors: author ? [author] : undefined,
          pageCount: pages,
          isbn,
          genres: ['Literature'],
          synopsis: review || 'Imported from Goodreads CSV.',
          posterUrl: poster,
          backdropUrl: poster,
          cast: author ? [author] : [],
          averageRating: 0,
          voteCount: 0,
        });

        newLogs.push({
          id: `imp_gr_${Date.now()}_${idx}`,
          userId: user.id,
          userName: user.username,
          userAvatar: user.avatar,
          mediaId,
          mediaTitle: title,
          mediaType: 'book',
          mediaPoster: poster,
          mediaYear: year,
          rating,
          liked: rating >= 4.5,
          watchedDate,
          rewatch: false,
          review,
          readingStatus,
          pagesRead: readingStatus === 'read' ? pages : 0,
          totalPages: pages,
          tags: ['goodreads-import'],
          createdAt: new Date().toISOString(),
          likesCount: 0,
        });
      });

      const added = importLogsBatch(newLogs, newMedia);
      setStatus({
        type: 'success',
        text: isFr
          ? `${added} livre(s) importé(s) depuis Goodreads !`
          : `Imported ${added} book entries from Goodreads CSV!`,
      });
    } catch {
      setStatus({
        type: 'error',
        text: isFr
          ? 'Impossible de lire ce fichier CSV Goodreads.'
          : 'Could not parse this Goodreads CSV file.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl">
        <AeroWindow
          title={isFr ? 'Importer / Exporter vos données' : 'Import & Export Data'}
          icon={<FileJson size={15} className="cb-accent-text" />}
          onClose={onClose}
          maxWidth="max-w-xl"
        >
          <div className="space-y-4 text-xs">
            {/* Friend Sync / Backup Section */}
            <section className="cb-inset p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <Users size={16} className="cb-accent-text shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-slate-100">
                    {isFr ? 'Sauvegarde & Partage entre amis (JSON)' : 'Backup & Share with Friends (JSON)'}
                  </h3>
                  <p className="text-slate-400 leading-relaxed">
                    {isFr
                      ? 'Exportez vos comptes, journaux, listes et watchlist dans un fichier JSON pour sauvegarder vos données ou fusionner l’activité d’un ami sans aucun serveur.'
                      : 'Export accounts, diary logs, lists, and watchlist to a JSON file to back up your data or merge a friend’s activity on GitHub Pages with no server required.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap pt-1">
                <button type="button" onClick={handleExportJson} className="btn-term btn-term-primary text-xs">
                  <Download size={13} />
                  <span>{isFr ? 'Exporter sauvegarde JSON' : 'Export JSON backup'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => jsonInputRef.current?.click()}
                  className="btn-term text-xs"
                >
                  <Upload size={13} />
                  <span>{isFr ? 'Importer / Fusionner JSON' : 'Import & merge JSON'}</span>
                </button>
                <input
                  ref={jsonInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </div>
            </section>

            {/* CSV Import / Export */}
            <section className="cb-inset p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <FileSpreadsheet size={16} className="cb-accent-text shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-slate-100">
                    {isFr ? 'Import Letterboxd & Goodreads / Export CSV' : 'Letterboxd & Goodreads CSV'}
                  </h3>
                  <p className="text-slate-400 leading-relaxed">
                    {isFr
                      ? 'Importez votre historique depuis Letterboxd (diary.csv / ratings.csv) ou Goodreads (goodreads_library_export.csv), ou exportez votre journal au format CSV.'
                      : 'Import your history from Letterboxd (diary.csv / ratings.csv) or Goodreads (goodreads_library_export.csv), or download your diary as a CSV spreadsheet.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() => letterboxdInputRef.current?.click()}
                  className="btn-term text-xs"
                >
                  <Upload size={13} />
                  <span>{isFr ? 'Importer CSV Letterboxd' : 'Import Letterboxd CSV'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => goodreadsInputRef.current?.click()}
                  className="btn-term text-xs"
                >
                  <Upload size={13} />
                  <span>{isFr ? 'Importer CSV Goodreads' : 'Import Goodreads CSV'}</span>
                </button>
                <button type="button" onClick={handleExportCsv} className="btn-term text-xs">
                  <Download size={13} />
                  <span>{isFr ? 'Exporter journal CSV' : 'Export Diary CSV'}</span>
                </button>

                <input
                  ref={letterboxdInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleImportLetterboxdCsv}
                  className="hidden"
                />
                <input
                  ref={goodreadsInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleImportGoodreadsCsv}
                  className="hidden"
                />
              </div>
            </section>

            {status && (
              <div
                className={`p-3 rounded-md border flex items-center gap-2 ${
                  status.type === 'success'
                    ? 'cb-accent-soft'
                    : 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                }`}
              >
                {status.type === 'success' ? (
                  <CheckCircle2 size={14} className="shrink-0" />
                ) : (
                  <AlertTriangle size={14} className="text-rose-400 shrink-0" />
                )}
                <span>{status.text}</span>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-[var(--border-subtle)]">
              <button type="button" onClick={onClose} className="btn-term text-xs">
                {isFr ? 'Fermer' : 'Close'}
              </button>
            </div>
          </div>
        </AeroWindow>
      </div>
    </div>
  );
};
