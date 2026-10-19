import React, { useState, useRef } from 'react';
import { HeroSection } from './HeroSection';
import { MorphingSearchBar } from './MorphingSearchBar';
import { SearchResults } from './SearchResults';
import { getMockSearchResults, sampleSuggestions } from '../data/mockResults';
import { Compass, ArrowLeft, User, LogOut, Sparkles } from 'lucide-react';

// Lazy loaded AuthModal component (code-split)
const AuthModal = React.lazy(() =>
  import('./AuthModal').then((mod) => ({ default: mod.AuthModal }))
);

/**
 * Configuration:
 * REQUIRE_AUTH_TO_SEARCH: Set to false while in development per requirements.
 * When set to true, searching while unauthenticated triggers the soft shake animation
 * and gracefully prompts the user to sign in or create an account.
 */
const REQUIRE_AUTH_TO_SEARCH = false;

export const SearchExperience = () => {
  // State machine: 'idle' | 'expanded' | 'transitioning' | 'results'
  const [searchState, setSearchState] = useState('idle');
  const [isSearching, setIsSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searchMeta, setSearchMeta] = useState({ totalHits: 0, tookMs: 0, didYouMean: null, categoryCounts: {} });
  const [selectedCategory, setSelectedCategory] = useState('all');
  const inputRef = useRef(null);

  // Authentication State
  const [user, setUser] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authPromptMessage, setAuthPromptMessage] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [showAuthHint, setShowAuthHint] = useState(false);

  const isIdle = searchState === 'idle';
  const isExpanded = searchState === 'expanded';
  const isTransitioning = searchState === 'transitioning';
  const isResultsMode = searchState === 'results';

  // Open Auth modal
  const handleOpenAuth = (mode = 'login', message = '') => {
    setAuthMode(mode);
    setAuthPromptMessage(message);
    setIsAuthOpen(true);
  };

  // Sign out user
  const handleSignOut = () => {
    setUser(null);
  };

  // Handle clicking the initial small circular icon to expand horizontally
  const handleExpand = () => {
    if (isIdle) {
      setSearchState('expanded');
    }
  };

  // Handle submitting query
  const handleSubmit = (overrideQuery, overrideCategory) => {
    const targetQuery = (overrideQuery !== undefined ? overrideQuery : query).trim();
    if (!targetQuery || isSearching) return;

    const catToUse = overrideCategory !== undefined ? overrideCategory : selectedCategory;
    if (overrideCategory !== undefined) {
      setSelectedCategory(overrideCategory);
    }

    // Check if user is required to authenticate before searching
    if (!user && REQUIRE_AUTH_TO_SEARCH) {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 450);
      handleOpenAuth('login', 'Sign in or create an account to start exploring with Aether');
      return;
    }

    if (!user) {
      setShowAuthHint(true);
      setTimeout(() => setShowAuthHint(false), 5000);
    }

    if (overrideQuery) {
      setQuery(targetQuery);
    }

    setActiveQuery(targetQuery);
    setIsSearching(true);

    const isFirstSearch = searchState !== 'results';
    if (isFirstSearch) {
      setSearchState('transitioning');
    }

    let url = `/api/articles/search?q=${encodeURIComponent(targetQuery)}`;
    if (catToUse && catToUse !== 'all') {
      url += `&category=${encodeURIComponent(catToUse)}`;
    }

    // Call the Spring Boot backend search endpoint
    fetch(url)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Server returned HTTP ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        let rawArticles = [];
        if (Array.isArray(data)) {
          rawArticles = data;
          setSearchMeta({ totalHits: data.length, tookMs: 0, didYouMean: null, categoryCounts: {} });
        } else if (data && data.results) {
          rawArticles = data.results;
          setSearchMeta({
            totalHits: data.totalHits !== undefined ? data.totalHits : rawArticles.length,
            tookMs: data.tookMs || 0,
            didYouMean: data.didYouMean || null,
            categoryCounts: data.categoryCounts || {}
          });
        }

        // Map backend Article objects to frontend format
        const formattedResults = (rawArticles || []).map((art) => ({
          id: art.id,
          title: art.title,
          url: art.url,
          displayUrl: art.url ? art.url.replace(/^https?:\/\//, '') : 'en.wikipedia.org',
          category: art.category || 'Wikipedia Article',
          snippet: art.snippet || 'No description preview available.',
          badge: art.category || 'Article',
          date: art.wordCount ? `${art.wordCount} words` : 'Wikipedia',
          isTitleMatch: Boolean(art.isTitleMatch),
          matchType: art.matchType || (art.isTitleMatch ? 'TOPIC' : 'CONTENT')
        }));

        setResults(formattedResults);
        setSearchState('results');
        setIsSearching(false);
      })
      .catch((err) => {
        console.error('Search request failed:', err);
        setResults([]);
        setSearchMeta({ totalHits: 0, tookMs: 0, didYouMean: null, categoryCounts: {} });
        setSearchState('results');
        setIsSearching(false);
      });
  };

  // Clear query text
  const handleClear = () => {
    setQuery('');
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  // Close back to idle icon
  const handleClose = () => {
    setQuery('');
    setSearchState('idle');
  };

  // Return home to initial landing state with reverse animation
  const handleReturnHome = () => {
    setSearchState('idle');
    setIsSearching(false);
    setQuery('');
    setActiveQuery('');
    setResults([]);
  };

  return (
    <div className="min-h-screen bg-ambient-canvas relative flex flex-col items-center justify-start overflow-x-hidden selection:bg-violet-500/15 selection:text-violet-900 font-sans">
      
      {/* Top Header Bar */}
      <header className="w-full max-w-5xl px-6 py-5 flex items-center justify-between z-30 select-none">
        {/* Brand Logo / Home Action */}
        <button
          onClick={handleReturnHome}
          className="group flex items-center gap-2 text-sm font-medium text-[#4b475a] hover:text-[#191724] transition-all cursor-pointer apple-focus-ring rounded-lg p-1 -m-1"
        >
          <div className="w-7 h-7 rounded-xl bg-violet-600/10 border border-violet-500/15 flex items-center justify-center text-violet-600 group-hover:bg-violet-600 group-hover:text-white transition-all shadow-xs">
            <Compass className="w-4 h-4 transition-transform group-hover:rotate-45 duration-500" />
          </div>
          <span className="tracking-tight text-[15px] font-semibold text-[#181622]">Aether</span>
        </button>

        {/* Right Header Navigation Controls */}
        <div className="flex items-center gap-3">
          {isResultsMode && (
            <button
              onClick={handleReturnHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#656077] hover:text-violet-700 bg-white/70 hover:bg-white border border-violet-500/15 px-3.5 py-1.5 rounded-full transition-all cursor-pointer shadow-xs animate-result-in apple-focus-ring active:scale-95"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Return home</span>
            </button>
          )}

          {/* User Auth Trigger */}
          {user ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass-surface text-xs font-medium text-[#1c1a29]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-xs" />
              <span className="truncate max-w-[110px]">{user.name}</span>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                className="ml-1 text-[#807b92] hover:text-rose-600 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenAuth('login')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#413d50] hover:text-[#181622] bg-white/70 hover:bg-white border border-violet-500/15 px-3.5 py-1.5 rounded-full transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 apple-focus-ring"
              >
                <User className="w-3.5 h-3.5 text-violet-600" />
                <span>Sign In</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Gentle Floating Auth Hint (non-intrusive reminder for building phase) */}
      {showAuthHint && !user && (
        <div className="fixed top-20 z-40 animate-result-in px-4 py-2 rounded-full glass-surface-active bg-white/95 border border-violet-500/25 shadow-lg flex items-center gap-2.5 text-xs text-[#2a2738] select-none">
          <Sparkles className="w-3.5 h-3.5 text-violet-600" />
          <span>Tip: Sign in to save search history & sync bookmarks</span>
          <button
            onClick={() => handleOpenAuth('signup')}
            className="text-violet-700 hover:text-violet-900 font-semibold underline underline-offset-2 ml-1 cursor-pointer"
          >
            Create free ID
          </button>
        </div>
      )}

      {/* Main Unified Page Content */}
      <main className="w-full max-w-4xl px-4 sm:px-6 flex-1 flex flex-col items-center relative z-20">
        
        {/* Unified Responsive Container whose top padding smoothly slides from center down to top */}
        <div
          className={`w-full flex flex-col items-center transition-all duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isResultsMode || isTransitioning
              ? 'pt-2 sm:pt-4'
              : 'pt-[16vh] sm:pt-[20vh]'
          }`}
        >
          {/* Hero Section Container (Smoothly dissolves and collapses upwards over 750ms) */}
          <div
            className={`w-full flex flex-col items-center transition-all duration-[750ms] ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden ${
              isResultsMode || isTransitioning
                ? 'max-h-0 opacity-0 -translate-y-8 mb-0 pointer-events-none'
                : 'max-h-[340px] opacity-100 translate-y-0 mb-8'
            }`}
          >
            <HeroSection isExiting={isTransitioning || isResultsMode} />
          </div>

          {/* Unified Persistent Search Bar (Physically glides from center to top & stays fixed) */}
          <div className={`w-full flex flex-col items-center sticky top-4 z-40 transition-transform ${isShaking ? 'animate-soft-shake' : ''}`}>
            <MorphingSearchBar
              searchState={searchState}
              isSearching={isSearching}
              query={query}
              setQuery={setQuery}
              onExpand={handleExpand}
              onSubmit={() => handleSubmit()}
              onClear={handleClear}
              onClose={isResultsMode ? handleReturnHome : handleClose}
              inputRef={inputRef}
            />

            {/* Suggestions Chips (Visible only in expanded state before submission) */}
            {isExpanded && !isTransitioning && !isResultsMode && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 max-w-lg animate-result-in">
                <span className="text-[11px] text-[#7d7890] mr-1">Suggestions:</span>
                {sampleSuggestions.slice(0, 3).map((item) => (
                  <button
                    key={item}
                    onClick={() => handleSubmit(item)}
                    className="text-xs bg-white/70 hover:bg-violet-600 hover:text-white text-[#454254] px-3 py-1 rounded-full border border-violet-500/10 transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 apple-focus-ring"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Results Container (Gracefully cascades in after the search bar reaches top) */}
          {isResultsMode && (
            <div className="w-full max-w-[760px] pt-8 pb-24">
              <SearchResults
                query={activeQuery}
                results={results}
                isLoading={isSearching}
                searchMeta={searchMeta}
                selectedCategory={selectedCategory}
                onSelectCategory={(cat) => handleSubmit(activeQuery, cat)}
                onSelectQuery={(q) => handleSubmit(q, 'all')}
              />
            </div>
          )}

        </div>

      </main>

      {/* Lazily Loaded Auth Modal (Login / Signup) */}
      <React.Suspense fallback={null}>
        <AuthModal
          isOpen={isAuthOpen}
          initialMode={authMode}
          promptMessage={authPromptMessage}
          onClose={() => setIsAuthOpen(false)}
          onLoginSuccess={(loggedInUser) => setUser(loggedInUser)}
        />
      </React.Suspense>

      {/* Subtle Bottom Aesthetic Status */}
      <footer className="w-full py-4 text-center text-[12px] text-[#8e8a9f] select-none z-10 border-t border-violet-500/5 mt-auto">
        <span>Designed with Apple fluid motion aesthetics &bull; Press <kbd className="px-1.5 py-0.5 rounded bg-violet-500/10 border border-violet-500/20 text-[#494459] font-mono text-[10px]">Enter</kbd> to search</span>
      </footer>

    </div>
  );
};
