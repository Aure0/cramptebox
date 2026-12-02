import React, { useMemo, useState } from 'react';
import { useMedia } from '../../context/MediaContext';
import { useAuth } from '../../context/AuthContext';
import { MediaItem } from '../../types';
import { MediaCard } from '../MediaCard';
import { List, Plus, Check, Trash2, Search } from 'lucide-react';
import { AeroWindow } from '../AeroWindow';

interface ListsViewProps {
  onSelectMedia: (media: MediaItem) => void;
  onQuickLog: (media: MediaItem) => void;
  onOpenAuthModal?: () => void;
}

export const ListsView: React.FC<ListsViewProps> = ({
  onSelectMedia,
  onQuickLog,
  onOpenAuthModal,
}) => {
  const { userLists, mediaList, createCustomList, deleteCustomList, getMediaById } = useMedia();
  const { user } = useAuth();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [listTitle, setListTitle] = useState('');
  const [listDescription, setListDescription] = useState('');
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const [pickerSearch, setPickerSearch] = useState('');

  const filteredCatalog = useMemo(() => {
    const term = pickerSearch.trim().toLowerCase();
    if (!term) return mediaList.slice(0, 80);
    return mediaList
      .filter(
        (m) =>
          m.title.toLowerCase().includes(term) ||
          (m.director || m.creator || m.author || '').toLowerCase().includes(term) ||
          String(m.year).includes(term)
      )
      .slice(0, 80);
  }, [mediaList, pickerSearch]);

  const handleToggleMedia = (id: string) => {
    setSelectedMediaIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const resetForm = () => {
    setListTitle('');
    setListDescription('');
    setSelectedMediaIds([]);
    setPickerSearch('');
  };

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!listTitle.trim() || selectedMediaIds.length === 0) return;

    createCustomList(listTitle.trim(), listDescription.trim(), selectedMediaIds);
    setShowCreateModal(false);
    resetForm();
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="cb-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <List size={18} className="cb-accent-text" />
            <h1 className="text-xl font-bold tracking-tight text-slate-100">Collections</h1>
          </div>
          <p className="text-xs text-slate-400">
            Curated lists of films, series, and books ({userLists.length} {userLists.length === 1 ? 'list' : 'lists'}).
          </p>
        </div>

        {user ? (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="btn-term btn-term-primary text-xs self-start sm:self-auto"
          >
            <Plus size={14} /> New collection
          </button>
        ) : (
          onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="btn-term text-xs self-start sm:self-auto"
            >
              Sign in to create a list
            </button>
          )
        )}
      </div>

      {/* Lists */}
      {userLists.length === 0 ? (
        <div className="cb-panel p-12 text-center space-y-3 border-dashed">
          <List size={28} className="mx-auto text-slate-600" />
          <p className="text-sm font-medium text-slate-300">No collections yet</p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Group your favorite directors, seasonal watchlists, or reading syllabi into custom lists.
          </p>
          {user && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="btn-term btn-term-primary text-xs mt-1"
            >
              <Plus size={14} /> Create your first collection
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {userLists.map((list) => {
            const listMedia = list.mediaIds
              .map((id) => getMediaById(id))
              .filter((m): m is MediaItem => m !== undefined);
            const isOwner = user?.id === list.userId;

            return (
              <section key={list.id} className="cb-panel p-5 space-y-4">
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-base font-bold text-slate-100">{list.title}</h2>
                    {list.description && (
                      <p className="text-xs text-slate-400 leading-relaxed">{list.description}</p>
                    )}
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-0.5">
                      <span className="font-medium text-slate-300">@{list.userName}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{listMedia.length} titles</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{list.createdAt}</span>
                    </div>
                  </div>

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => deleteCustomList(list.id)}
                      className="p-1.5 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors flex-shrink-0"
                      title="Delete collection"
                      aria-label={`Delete collection ${list.title}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>

                {listMedia.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No cached titles available for this list yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {listMedia.map((m) => (
                      <MediaCard
                        key={m.id}
                        media={m}
                        onSelect={onSelectMedia}
                        onQuickLog={onQuickLog}
                        size="sm"
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Create List Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setShowCreateModal(false)}
        >
          <div className="w-full max-w-xl" onClick={(e) => e.stopPropagation()}>
            <AeroWindow
              title="New Collection"
              icon={<List size={15} className="cb-accent-text" />}
              onClose={() => setShowCreateModal(false)}
              maxWidth="max-w-xl"
            >
              <form onSubmit={handleCreateList} className="space-y-4 text-xs">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Collection title <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={listTitle}
                    onChange={(e) => setListTitle(e.target.value)}
                    placeholder="e.g. Essential French New Wave"
                    className="input-term text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={listDescription}
                    onChange={(e) => setListDescription(e.target.value)}
                    placeholder="What ties these titles together?"
                    className="input-term text-xs resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300">
                      Select titles
                    </label>
                    <span className="text-[11px] font-mono tabular-nums cb-accent-text font-semibold">
                      {selectedMediaIds.length} selected
                    </span>
                  </div>

                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={pickerSearch}
                      onChange={(e) => setPickerSearch(e.target.value)}
                      placeholder="Filter discovered titles..."
                      className="input-term pl-9 text-xs"
                    />
                  </div>

                  <div className="max-h-56 overflow-y-auto cb-inset p-1.5 space-y-1">
                    {filteredCatalog.length === 0 ? (
                      <p className="text-center text-slate-500 py-6 text-xs">
                        No matching titles in your catalog cache. Browse Movies, Series, or Books first.
                      </p>
                    ) : (
                      filteredCatalog.map((m) => {
                        const selected = selectedMediaIds.includes(m.id);
                        return (
                          <button
                            type="button"
                            key={m.id}
                            onClick={() => handleToggleMedia(m.id)}
                            className={`w-full p-2 rounded border text-left flex items-center justify-between gap-3 transition-colors ${
                              selected
                                ? 'cb-accent-soft border-[var(--accent-border)]'
                                : 'border-transparent hover:bg-[var(--bg-surface)] text-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={m.posterUrl}
                                alt={m.title}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="w-6 h-9 object-cover rounded-sm border border-[var(--border-subtle)] flex-shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-medium truncate text-slate-100">{m.title}</p>
                                <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                                  {m.year || '—'} · {m.type}
                                </p>
                              </div>
                            </div>

                            {selected && <Check size={14} className="cb-accent-text flex-shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      resetForm();
                    }}
                    className="btn-term text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!listTitle.trim() || selectedMediaIds.length === 0}
                    className="btn-term btn-term-primary text-xs disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Check size={14} /> Save collection
                  </button>
                </div>
              </form>
            </AeroWindow>
          </div>
        </div>
      )}
    </div>
  );
};
