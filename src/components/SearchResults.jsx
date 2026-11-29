import React, { useState, useEffect, useRef } from 'react';
import { SearchResultItem } from './SearchResultItem';
import { AiOverview } from './AiOverview';
import { Compass, Clock, Sparkles, Loader2, ArrowDown, Hash, FileText, Layers, Info, Filter, Search } from 'lucide-react';
import { emptyStateSuggestions } from '../data/mockResults';

const INITIAL_BATCH_SIZE = 6;
const LOAD_MORE_BATCH_SIZE = 4;

export const SearchResults = ({
  query,
  results,
  isLoading,
  isLoadingMore: isLoadingMoreRemote = false,
  searchError = null,
  hasMore: hasMoreRemote = false,
  onLoadMore,
  searchMeta = {},
  selectedCategory = 'all',
  onSelectCategory,
  onSelectQuery,
  onResultClick,
  aiData,
  isAiLoading
}) => {
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'topics' | 'content'
  const [searchMode, setSearchMode] = useState('all'); // 'all' | 'ai'
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const sentinelRef = useRef(null);

  // Split results into Topic Names (Title matches) and Inside Topic Content (Body matches)
  const topicMatches = (results || []).filter((item) => item.isTitleMatch);
  const contentMatches = (results || []).filter((item) => !item.isTitleMatch);

  // Reset filter & visible count when query changes
  useEffect(() => {
    setVisibleCount(INITIAL_BATCH_SIZE);
    setIsLoadingMore(false);
    setActiveFilter('all');
  }, [query, results]);

  // Determine which list to display if filtered
  const displayedResults =
    activeFilter === 'topics'
      ? topicMatches
      : activeFilter === 'content'
      ? contentMatches
      : results;

  // Lazy loading sentinel observer
  useEffect(() => {
    if (!displayedResults || visibleCount >= displayedResults.length || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && !isLoadingMore) {
          setIsLoadingMore(true);
          setTimeout(() => {
            setVisibleCount((prev) => Math.min(prev + LOAD_MORE_BATCH_SIZE, displayedResults.length));
            setIsLoadingMore(false);
          }, 240);
        }
      },
      {
        root: null,
        rootMargin: '100px',
        threshold: 0.1,
      }
    );

    const currentSentinel = sentinelRef.current;
    if (currentSentinel) {
      observer.observe(currentSentinel);
    }

    return () => {
      if (currentSentinel) {
        observer.unobserve(currentSentinel);
      }
    };
  }, [displayedResults, visibleCount, isLoadingMore, isLoading]);

  // Skeleton loader cards when initial loading occurs without previous results
  if (isLoading && (!results || results.length === 0)) {
    return (
      <div className="w-full space-y-4 animate-result-in" aria-busy="true" aria-label="Loading results">
        {[1, 2, 3].map((n) => (
          <div key={n} className="p-5 rounded-2xl glass-surface space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-36 h-3 rounded-full skeleton-shimmer" />
              <div className="w-16 h-3 rounded-full skeleton-shimmer" />
            </div>
            <div className="w-3/4 h-5 rounded-lg skeleton-shimmer" />
            <div className="space-y-1.5">
              <div className="w-full h-3.5 rounded-md skeleton-shimmer" />
              <div className="w-5/6 h-3.5 rounded-md skeleton-shimmer" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Error state when search API fails
  if (!isLoading && searchError) {
    return (
      <div className="w-full py-8 animate-result-in select-none">
        <div className="p-8 rounded-2xl glass-surface border border-rose-500/20 text-center max-w-xl mx-auto shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto mb-4 text-rose-600">
            <Info className="w-6 h-6 stroke-[1.8]" />
          </div>
          <h3 className="text-lg font-medium text-[#191724] mb-2">
            Search request failed
          </h3>
          <p className="text-sm text-[#66617a] max-w-md mx-auto leading-relaxed mb-4">
            {searchError}
          </p>
          <button
            type="button"
            onClick={() => onSelectQuery && onSelectQuery(query)}
            className="px-4 py-2 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Retry Search
          </button>
        </div>
      </div>
    );
  }

  // Beautifully composed, helpful empty state
  if (!isLoading && (!results || results.length === 0)) {
    return (
      <div className="w-full py-8 animate-result-in select-none">
        <div className="p-8 sm:p-10 rounded-2xl glass-surface border border-violet-500/15 text-center max-w-xl mx-auto shadow-sm">
          {/* Subtle Icon Badge */}
          <div className="w-12 h-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mx-auto mb-4 text-violet-600 shadow-xs">
            <Compass className="w-6 h-6 stroke-[1.8]" />
          </div>

          <h3 className="text-xl font-medium text-[#191724] mb-2 tracking-tight">
            No matches found for &ldquo;{query}&rdquo;
          </h3>
          <p className="text-sm text-[#66617a] max-w-md mx-auto leading-relaxed mb-6 font-normal">
            We couldn’t find direct documentation or topics matching this exact query. Try broadening your terms or explore one of these curated topics:
          </p>

          {/* Actionable suggested research avenues */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
            {emptyStateSuggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSelectQuery(suggestion)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white/80 hover:bg-violet-600 text-[#433f52] hover:text-white border border-violet-500/15 transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 apple-focus-ring"
              >
                <Sparkles className="w-3 h-3 text-violet-500 hover:text-white" />
                <span>{suggestion}</span>
              </button>
            ))}
          </div>

          <div className="pt-5 border-t border-violet-500/10 text-xs text-[#817c95] flex items-center justify-center gap-4">
            <span>&bull; Check spelling</span>
            <span>&bull; Use broader terms</span>
            <span>&bull; Use standard keywords</span>
          </div>
        </div>
      </div>
    );
  }

  const hasMore = visibleCount < displayedResults.length;

  const handleManualLoadMore = () => {
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + LOAD_MORE_BATCH_SIZE, displayedResults.length));
      setIsLoadingMore(false);
    }, 240);
  };

  const categoryEntries = Object.entries(searchMeta.categoryCounts || {});

  return (
    <section
      aria-label="Search results"
      className={`w-full transition-opacity duration-300 ${isLoading ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}
    >
      {/* "Did You Mean?" Typo Correction Alert */}
      {searchMeta.didYouMean && (
        <div className="mb-5 p-3.5 sm:p-4 rounded-xl glass-surface border border-violet-500/30 flex items-center justify-between text-xs sm:text-sm text-violet-900 animate-result-in shadow-2xs">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-violet-600 shrink-0" />
            <span>
              Did you mean:{' '}
              <button
                type="button"
                onClick={() => onSelectQuery(searchMeta.didYouMean)}
                className="font-semibold underline decoration-violet-500/60 hover:text-violet-700 cursor-pointer"
              >
                {searchMeta.didYouMean}
              </button>
              ? Showing smart typo-corrected results.
            </span>
          </div>
        </div>
      )}

      {/* Google-Style Mode Switcher (All Results vs AI Mode) */}
      <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-violet-500/10">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchMode('all')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              searchMode === 'all'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-[#5d5870] hover:text-[#181622] hover:bg-white/60'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>All Results</span>
          </button>

          <button
            type="button"
            onClick={() => setSearchMode('ai')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              searchMode === 'ai'
                ? 'bg-gradient-to-r from-violet-600 via-fuchsia-600 to-indigo-600 text-white shadow-xs ring-2 ring-violet-500/20'
                : 'text-violet-700 bg-violet-50 hover:bg-violet-100/80 border border-violet-500/20'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${searchMode === 'ai' ? 'animate-spin text-yellow-300' : 'text-violet-600'}`} />
            <span>AI Mode</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-violet-600/15 text-violet-800 font-bold uppercase tracking-wider">
              Overview
            </span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-[11px] text-[#78738e]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>Grounded in 960 Wikipedia Articles</span>
        </div>
      </div>

      {/* Google-Style AI Overview (Always rendered on top in All Mode, or full focus in AI Mode) */}
      <AiOverview
        query={query}
        aiData={aiData}
        isLoading={isAiLoading}
        isAiModeOnly={searchMode === 'ai'}
        onSelectQuery={onSelectQuery}
      />

      {/* When in AI Mode only, render the Deep References below */}
      {searchMode === 'ai' && (
        <div className="mt-8 pt-6 border-t border-violet-500/15">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#181622] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-violet-600" />
                <span>Primary Source Articles Referenced</span>
              </h3>
              <p className="text-xs text-[#716c84] mt-0.5">
                Wikipedia documentation retrieved by multi-field BM25 ranking for &ldquo;{query}&rdquo;
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSearchMode('all')}
              className="text-xs text-violet-700 hover:text-violet-900 font-medium underline cursor-pointer"
            >
              View standard results &rarr;
            </button>
          </div>

          <div className="space-y-3.5">
            {displayedResults.slice(0, 4).map((item, index) => (
              <SearchResultItem key={item.id} item={item} index={index} />
            ))}
          </div>
        </div>
      )}

      {/* Standard Results View (Active in 'all' mode) */}
      {searchMode === 'all' && (
        <div>
          {/* Top Header Bar & Search Metrics */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-4 border-b border-violet-500/10 text-xs text-[#6e6a82]">
            <div className="flex items-center gap-2 font-medium">
              <span>Results for</span>
              <span className="text-[#191724] font-semibold tracking-tight text-sm">&ldquo;{query}&rdquo;</span>
              <span className="text-violet-600 font-medium">
                (About {searchMeta.totalHits || results.length} in {searchMeta.tookMs || 2}ms)
              </span>
              <span className="hidden sm:inline text-[11px] text-[#8e8a9f] px-1.5 py-0.5 rounded bg-violet-500/5 border border-violet-500/10">
                Okapi BM25
              </span>
            </div>

            {/* Section Filter Pills */}
            <div className="flex items-center gap-1.5 bg-violet-500/5 p-1 rounded-xl border border-violet-500/10">
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  activeFilter === 'all'
                    ? 'bg-white text-violet-900 shadow-2xs font-semibold'
                    : 'text-[#6e6a82] hover:text-[#191724]'
                }`}
              >
                <Layers className="w-3 h-3 text-violet-600" />
                <span>All ({results.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveFilter('topics')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  activeFilter === 'topics'
                    ? 'bg-white text-violet-900 shadow-2xs font-semibold'
                    : 'text-[#6e6a82] hover:text-[#191724]'
                }`}
              >
                <Hash className="w-3 h-3 text-violet-600" />
                <span>Topics ({topicMatches.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveFilter('content')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  activeFilter === 'content'
                    ? 'bg-white text-violet-900 shadow-2xs font-semibold'
                    : 'text-[#6e6a82] hover:text-[#191724]'
                }`}
              >
                <FileText className="w-3 h-3 text-violet-600" />
                <span>In Content ({contentMatches.length})</span>
              </button>
            </div>
          </div>

      {/* Category Facet Filter Pills (Interactive) */}
      {categoryEntries.length > 0 && onSelectCategory && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-6 text-xs no-scrollbar">
          <span className="text-[11px] text-[#86819a] mr-1 flex items-center gap-1 shrink-0 font-medium">
            <Filter className="w-3 h-3 text-violet-500" />
            Category:
          </span>
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className={`px-2.5 py-1 rounded-full text-xs shrink-0 transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-violet-600 text-white shadow-2xs font-medium'
                : 'bg-white/80 text-[#555068] hover:bg-violet-50 hover:text-violet-700 border border-violet-500/10'
            }`}
          >
            All Categories ({searchMeta.totalHits || results.length})
          </button>
          {categoryEntries.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`px-2.5 py-1 rounded-full text-xs shrink-0 transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-violet-600 text-white shadow-2xs font-medium'
                  : 'bg-white/80 text-[#555068] hover:bg-violet-50 hover:text-violet-700 border border-violet-500/10'
              }`}
            >
              {cat} ({count})
            </button>
          ))}
        </div>
      )}

      {/* --- SECTION 1: TOPIC NAMES (DIRECT TITLE MATCHES) --- */}
      {(activeFilter === 'all' || activeFilter === 'topics') && (
        <div className="mb-10">
          <div className="flex items-center justify-between pb-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-violet-600/10 border border-violet-500/20 flex items-center justify-center text-violet-700">
                <Hash className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-[15px] font-semibold text-[#181622] tracking-tight">
                    Direct Topic Matches
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-700 text-[11px] font-medium border border-violet-500/15">
                    {topicMatches.length} {topicMatches.length === 1 ? 'topic' : 'topics'}
                  </span>
                </div>
                <p className="text-[12px] text-[#716c84]">
                  Articles where the topic name directly matches &ldquo;{query}&rdquo;
                </p>
              </div>
            </div>
          </div>

          {topicMatches.length > 0 ? (
            <div className="space-y-3.5">
              {topicMatches.map((item, index) => (
                <SearchResultItem key={item.id} item={item} index={index} onResultClick={onResultClick} />
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-xl glass-surface border border-dashed border-violet-500/20 flex items-center gap-3 text-xs text-[#716c84] select-none">
              <Info className="w-4 h-4 text-violet-500 shrink-0" />
              <span>
                No article in the collection is titled directly after &ldquo;{query}&rdquo;.
                Explore the topics below that discuss it as a primary keyword.
              </span>
            </div>
          )}
        </div>
      )}

      {/* --- SECTION 2: KEYWORD INSIDE TOPIC CONTENT --- */}
      {(activeFilter === 'all' || activeFilter === 'content') && (
        <div className="mb-6">
          <div className="flex items-center justify-between pb-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-700">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-[15px] font-semibold text-[#181622] tracking-tight">
                    Topics Covering This Keyword
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 text-[11px] font-medium border border-indigo-500/15">
                    {contentMatches.length} {contentMatches.length === 1 ? 'topic' : 'topics'}
                  </span>
                </div>
                <p className="text-[12px] text-[#716c84]">
                  Articles where &ldquo;{query}&rdquo; is explored or referenced in depth within the content
                </p>
              </div>
            </div>
          </div>

          {contentMatches.length > 0 ? (
            <div className="space-y-3.5">
              {contentMatches.map((item, index) => (
                <SearchResultItem key={item.id} item={item} index={index} onResultClick={onResultClick} />
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-xl glass-surface border border-dashed border-indigo-500/20 text-xs text-[#716c84] text-center select-none">
              No additional content mentions found.
            </div>
          )}
        </div>
      )}

          {/* Server-side Load More Pagination + End of results indicator */}
          <div className="text-center pt-8 pb-4 text-[12px] text-[#938fa2] font-normal select-none border-t border-violet-500/10 space-y-3">
            {hasMoreRemote && onLoadMore && (
              <div>
                <button
                  type="button"
                  onClick={onLoadMore}
                  disabled={isLoadingMoreRemote}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white hover:bg-violet-50 text-violet-700 border border-violet-500/25 hover:border-violet-500/40 text-xs font-semibold shadow-2xs transition-all cursor-pointer disabled:opacity-60"
                >
                  {isLoadingMoreRemote ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Loading more results...</span>
                    </>
                  ) : (
                    <>
                      <ArrowDown className="w-3.5 h-3.5" />
                      <span>Load more results ({results.length} of {searchMeta.totalHits})</span>
                    </>
                  )}
                </button>
              </div>
            )}
            <div>
              <span>
                Showing {results.length}{searchMeta.totalHits ? ` of ${searchMeta.totalHits}` : ''} ranked results using Okapi BM25 &amp; Porter Stemming &bull; High precision ranking
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
