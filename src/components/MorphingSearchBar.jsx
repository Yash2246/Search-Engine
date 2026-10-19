import React, { useEffect } from 'react';
import { Search, ArrowRight, X, Loader2 } from 'lucide-react';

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
  inputRef
}) => {
  const isIdle = searchState === 'idle';
  const isExpanded = searchState === 'expanded';
  const isTransitioning = searchState === 'transitioning';
  const isResultsMode = searchState === 'results';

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

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSubmit();
    } else if (e.key === 'Escape') {
      if (query.trim().length > 0) {
        onClear();
      } else if (isExpanded) {
        onClose();
      }
    }
  };

  return (
    <div
      role="search"
      aria-label="Search Aether"
      className="relative flex items-center justify-center select-none"
    >
      <div
        onClick={isIdle ? onExpand : undefined}
        className={`relative flex items-center glass-surface overflow-hidden transition-all duration-[750ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isIdle
            ? 'w-12 h-12 rounded-full cursor-pointer hover:scale-[1.05] active:scale-[0.95] glass-surface-hover justify-center p-0 apple-focus-ring'
            : 'w-[90vw] sm:w-[580px] md:w-[680px] h-[52px] rounded-2xl glass-surface-active px-4'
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
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search ideas, concepts, architectural guides..."
            className="w-full bg-transparent border-0 outline-none ring-0 focus:ring-0 focus:outline-none text-[#1b1928] placeholder-[#8c889d] text-[15px] sm:text-[16px] font-normal tracking-tight caret-violet-600 shadow-none"
            aria-label="Search query"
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
              onClick={onSubmit}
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
    </div>
  );
};
