import React, { useState } from 'react';
import { ALL_TAGS } from '../data/tags';
import { Tag, Search, X, Check, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';

interface TagSelectorDropdownProps {
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
  onClearTags: () => void;
  onSelectMultipleTags?: (tags: string[]) => void;
}

export const TagSelectorDropdown: React.FC<TagSelectorDropdownProps> = ({
  selectedTags,
  onToggleTag,
  onClearTags,
  onSelectMultipleTags,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [tagSearchQuery, setTagSearchQuery] = useState<string>('');

  const filteredTags = ALL_TAGS.filter((t) =>
    t.toLowerCase().includes(tagSearchQuery.trim().toLowerCase())
  );

  const hasSelections = selectedTags.length > 0;

  const handleSelectAllFiltered = () => {
    if (!onSelectMultipleTags) return;
    const combined = Array.from(new Set([...selectedTags, ...filteredTags]));
    onSelectMultipleTags(combined);
  };

  return (
    <div className="cb-panel overflow-hidden text-xs select-none">
      {/* Active Selected Tags Bar */}
      {hasSelections && (
        <div className="px-3.5 py-2.5 bg-[var(--accent-soft)] border-b border-[var(--accent-border)] flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-semibold cb-accent-text">
              <Tag size={13} />
              Active tags ({selectedTags.length}):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {selectedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onToggleTag(tag)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-canvas)]/70 border border-[var(--accent-border)] text-slate-100 font-medium hover:text-rose-300 cursor-pointer transition-colors"
                  title={`Remove ${tag}`}
                >
                  <span>{tag}</span>
                  <X size={11} />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onClearTags}
            className="text-xs text-slate-300 hover:text-rose-400 font-medium flex items-center gap-1 cursor-pointer transition-colors"
          >
            <RotateCcw size={12} />
            <span>Clear tags</span>
          </button>
        </div>
      )}

      {/* Toggle Header */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Tag size={14} className="cb-accent-text" />
          <span className="font-semibold text-slate-200">
            Browse by tags &amp; themes
          </span>
          <span className="text-slate-500 font-mono tabular-nums text-[11px]">
            ({ALL_TAGS.length})
          </span>
        </div>

        <div className="flex items-center gap-2 text-slate-400">
          {hasSelections && (
            <span className="cb-accent-text font-semibold">{selectedTags.length} selected</span>
          )}
          {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </div>
      </button>

      {/* Collapsible Tag Picker */}
      {isOpen && (
        <div className="p-3.5 bg-[var(--bg-inset)] border-t border-[var(--border-subtle)] space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
            <div className="relative flex-1">
              <Search
                size={13}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
              />
              <input
                type="text"
                value={tagSearchQuery}
                onChange={(e) => setTagSearchQuery(e.target.value)}
                placeholder="Filter tags (e.g. Sci-Fi, Film Noir, Cyberpunk)..."
                className="input-term pl-8 pr-7 py-1.5 text-xs"
              />
              {tagSearchQuery && (
                <button
                  type="button"
                  onClick={() => setTagSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-100 cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {onSelectMultipleTags && filteredTags.length > 0 && (
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                className="btn-term text-xs py-1.5 px-3"
              >
                Select visible ({filteredTags.length})
              </button>
            )}
          </div>

          {filteredTags.length === 0 ? (
            <div className="p-4 text-center text-slate-500">
              No tags match "{tagSearchQuery}".
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-52 overflow-y-auto pr-1">
              {filteredTags.map((tag) => {
                const isSelected = selectedTags.some(
                  (t) => t.toLowerCase() === tag.toLowerCase()
                );
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onToggleTag(tag)}
                    className={`px-2.5 py-1 rounded border text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)] font-semibold'
                        : 'bg-[var(--bg-surface)] text-slate-300 border-[var(--border-subtle)] hover:border-[var(--accent-border)] hover:text-slate-100'
                    }`}
                  >
                    {isSelected && <Check size={11} className="shrink-0" />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
