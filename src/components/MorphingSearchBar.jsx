import React, { useEffect, useState, useRef, useMemo } from 'react';
import { Search, ArrowRight, X, Loader2, Clock, TrendingUp, ArrowUpLeft } from 'lucide-react';
import { autocompleteSuggestions } from '../data/mockResults';

const RECENT_STORAGE_KEY = 'nexus_recent_searches';
const MAX_RECENT = 5;
const MAX_DROPDOWN_ITEMS = 8;

/**
 * MorphingSearchBar
 * Unified single-instance search control that morphs and moves physically across states:
 * - 'idle': Minimal circular 48px glass control with centered search icon
 * - 'expanded': Smoothly expanded ~640px input surface centered under hero
 * - 'transitioning': Same element traveling smoothly to top while showing subtle scan line
 * - 'results': Anchored at the top with persistent interactivity
 */
export const MorphingSearchBar = ({
  searchState,
  isSearching,
  query,
  setQuery,
  onExpand,
  onSubmit,
  onClear,
  onClose,
  inputRef,
  suggestions = [],
  onSelectSuggestion
}) => {
  const isIdle = searchState === 'idle';
  const isExpanded = searchState === 'expanded';
  const isResultsMode = searchState === 'results';

  const containerRef = useRef(null);
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const saved = localStorage.getItem(RECENT_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Automatically focus input when expanding or in results
  useEffect(() => {
    if (isExpanded || isResultsMode) {
      const timer = setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }, 220);
      return () => clearTimeout(timer);
    }
  }, [searchState, inputRef, isExpanded, isResultsMode]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsFocused(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const saveRecentSearch = (term) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, MAX_RECENT);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const removeRecentSearch = (e, term) => {
    e.preventDefault();
    e.stopPropagation();
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item !== term);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Build ranked autocomplete list (prefix matches first, then substring matches)
  const dropdownItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = Array.from(new Set([...recentSearches, ...suggestions, ...autocompleteSuggestions]));

    if (!q) {
      const recents = recentSearches.map((text) => ({ text, type: 'recent' }));
      const trending = autocompleteSuggestions
        .filter((s) => !recentSearches.some((r) => r.toLowerCase() === s.toLowerCase()))
        .slice(0, MAX_DROPDOWN_ITEMS - recents.length)
        .map((text) => ({ text, type: 'trending' }));
      return [...recents, ...trending];
    }

    const prefixMatches = [];
    const containsMatches = [];

    for (const item of pool) {
      const lower = item.toLowerCase();
      if (lower === q) continue; // skip exact duplicate of what's already typed
      const isRecent = recentSearches.some((r) => r.toLowerCase() === lower);
      const entry = { text: item, type: isRecent ? 'recent' : 'suggestion' };

      if (lower.startsWith(q)) {
        prefixMatches.push(entry);
      } else if (lower.includes(q)) {
        containsMatches.push(entry);
      }
    }

    return [...prefixMatches, ...containsMatches].slice(0, MAX_DROPDOWN_ITEMS);
  }, [query, recentSearches, suggestions]);

  const showDropdown = !isIdle && isFocused && dropdownItems.length > 0;

  const selectItem = (text) => {
    saveRecentSearch(text);
    setIsFocused(false);
    setActiveIndex(-1);
    if (onSelectSuggestion) {
      onSelectSuggestion(text);
    } else {
      setQuery(text);
      onSubmit();
    }
  };

  const handleSubmitCurrent = () => {
    if (query.trim()) {
      saveRecentSearch(query);
    }
    setIsFocused(false);
    setActiveIndex(-1);
    onSubmit();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      if (!showDropdown) {
        setIsFocused(true);
        return;
      }
      e.preventDefault();
      setActiveIndex((prev) => (prev < dropdownItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      if (!showDropdown) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : dropdownItems.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showDropdown && activeIndex >= 0 && dropdownItems[activeIndex]) {
        selectItem(dropdownItems[activeIndex].text);
      } else {
        handleSubmitCurrent();
      }
    } else if (e.key === 'Escape') {
      if (showDropdown) {
        setIsFocused(false);
        setActiveIndex(-1);
      } else if (query.trim().length > 0) {
        onClear();
      } else if (isExpanded && onClose) {
        onClose();
      }
    }
  };

  // Highlight matched query portion (Google-style: bolds the suggested completion)
  const renderHighlightedText = (text) => {
    const q = query.trim();
    if (!q) return <span>{text}</span>;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return <span>{text}</span>;
    const before = text.slice(0, idx);
    const match = text.slice(idx, idx + q.length);
    const after = text.slice(idx + q.length);
    return (
      <span>
        {before && <span className="font-semibold text-[#181622]">{before}</span>}
        <span className="font-normal text-[#4d4a5d]">{match}</span>
        {after && <span className="font-semibold text-[#181622]">{after}</span>}
      </span>
    );
  };

  return (
    <div
      ref={containerRef}
      role="search"
      aria-label="Search Nexus AI"
      className="relative flex items-center justify-center select-none"
    >
      <div
        onClick={isIdle ? onExpand : undefined}
        className={`relative flex items-center glass-surface overflow-hidden transition-all duration-[750ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isIdle
            ? 'w-12 h-12 rounded-full cursor-pointer hover:scale-[1.05] active:scale-[0.95] glass-surface-hover justify-center p-0 apple-focus-ring'
            : `w-[90vw] sm:w-[580px] md:w-[680px] h-[52px] glass-surface-active px-4 ${
                showDropdown ? 'rounded-t-2xl rounded-b-none border-b-transparent' : 'rounded-2xl'
              }`
        }`}
      >
        {/* Leading Search Icon */}
        <div
          className={`flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0 ${
            isIdle
              ? 'w-full h-full text-violet-600'
              : 'w-6 h-6 mr-3 text-violet-500'
          }`}
          onClick={isIdle ? onExpand : undefined}
        >
          <Search
            className={`transition-all duration-500 stroke-[1.8] ${
              isIdle
                ? 'w-5 h-5 hover:rotate-12 transition-transform duration-300'
                : 'w-[18px] h-[18px]'
            }`}
          />
        </div>

        {/* Text Input Surface */}
        <div
          className={`flex-1 flex items-center h-full transition-opacity duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isIdle ? 'opacity-0 pointer-events-none w-0 hidden' : 'opacity-100 min-w-0'
          }`}
        >
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setIsFocused(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsFocused(true);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search concepts, articles, or ask Nexus AI..."
            className="w-full bg-transparent border-0 outline-none ring-0 focus:ring-0 focus:outline-none text-[#1b1928] placeholder-[#8c889d] text-[15px] sm:text-[16px] font-normal tracking-tight caret-violet-600 shadow-none"
            aria-label="Search query"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            autoComplete="off"
            tabIndex={isIdle ? -1 : 0}
          />
        </div>

        {/* Trailing Controls (Clear + Submit with Arrow Shift Micro-interaction) */}
        {!isIdle && (
          <div className="flex items-center gap-1.5 ml-2 shrink-0 transition-opacity duration-300">
            {/* Clear Button with 90deg hover rotation */}
            {query.length > 0 && !isSearching && (
              <button
                type="button"
                onClick={onClear}
                aria-label="Clear query"
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#7e7992] hover:text-[#211f30] hover:bg-violet-500/10 active:scale-90 transition-all duration-200 cursor-pointer apple-focus-ring group/clear"
              >
                <X className="w-3.5 h-3.5 stroke-[2] transition-transform duration-200 group-hover/clear:rotate-90" />
              </button>
            )}

            {/* Submit / Loader Button with 2px shift on hover */}
            <button
              type="button"
              onClick={handleSubmitCurrent}
              disabled={!query.trim() || isSearching}
              aria-label={isSearching ? "Searching..." : "Submit search"}
              className={`group/btn w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 apple-focus-ring ${
                isSearching
                  ? 'bg-violet-600/15 text-violet-600 cursor-wait'
                  : query.trim()
                  ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/30 hover:bg-violet-500 active:scale-95 cursor-pointer'
                  : 'bg-violet-500/10 text-[#a09bb3] cursor-not-allowed'
              }`}
            >
              {isSearching ? (
                <Loader2 className="w-4 h-4 animate-spin text-violet-600 stroke-[2.2]" />
              ) : (
                <ArrowRight className="w-4 h-4 stroke-[2] transition-transform duration-200 group-hover/btn:translate-x-[2px]" />
              )}
            </button>
          </div>
        )}

        {/* Apple-style subtle scanning progress line across the bottom edge while fetching */}
        {isSearching && (
          <div className="absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden rounded-b-2xl pointer-events-none">
            <div className="w-full h-full bg-gradient-to-r from-transparent via-violet-600 to-transparent animate-scan-progress" />
          </div>
        )}
      </div>

      {/* Google-style Autocomplete Suggestions Dropdown */}
      {showDropdown && (
        <ul
          role="listbox"
          aria-label="Search suggestions"
          className="absolute top-full left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border border-t-0 border-violet-500/20 rounded-b-2xl shadow-xl shadow-violet-950/10 py-1.5 max-h-[340px] overflow-y-auto"
        >
          <div className="mx-4 mb-1 border-t border-violet-500/10" />
          {dropdownItems.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <li
                key={item.text}
                role="option"
                aria-selected={isActive}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectItem(item.text);
                }}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`flex items-center justify-between px-4 py-2.5 text-sm cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-violet-500/10 text-violet-950'
                    : 'text-[#211f30] hover:bg-violet-500/5'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.type === 'recent' ? (
                    <Clock className="w-4 h-4 text-violet-500/70 shrink-0" />
                  ) : item.type === 'trending' ? (
                    <TrendingUp className="w-4 h-4 text-fuchsia-500/70 shrink-0" />
                  ) : (
                    <Search className="w-4 h-4 text-[#8c889d] shrink-0" />
                  )}
                  <span className="truncate">{renderHighlightedText(item.text)}</span>
                </div>

                <div className="flex items-center gap-1.5 ml-2 shrink-0">
                  {item.type === 'recent' && (
                    <button
                      type="button"
                      onMouseDown={(e) => removeRecentSearch(e, item.text)}
                      aria-label={`Remove ${item.text} from recent searches`}
                      className="p-1 rounded-full text-[#8c889d] hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setQuery(item.text);
                      setActiveIndex(-1);
                    }}
                    aria-label={`Fill search bar with ${item.text}`}
                    title="Fill search bar"
                    className="p-1 rounded-full text-[#8c889d] hover:text-violet-700 hover:bg-violet-500/10 transition-colors cursor-pointer"
                  >
                    <ArrowUpLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
