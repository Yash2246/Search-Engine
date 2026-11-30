import React, { useRef } from 'react';
import { HeroSection } from './HeroSection';
import { MorphingSearchBar } from './MorphingSearchBar';
import { SearchResults } from './SearchResults';
import { AdminDashboard } from './AdminDashboard';
import { sampleSuggestions } from '../data/mockResults';
import { useSearchController } from '../hooks/useSearchController';
import { Compass, ArrowLeft, User, LogOut, Sparkles, BarChart3 } from 'lucide-react';

// Lazy loaded AuthModal component (code-split)
const AuthModal = React.lazy(() =>
  import('./AuthModal').then((mod) => ({ default: mod.AuthModal }))
);

/**
 * SearchExperience View Component (V in MVC)
 * Renders the search engine UI, driven by state and actions from useSearchController (C).
 */
export const SearchExperience = () => {
  const {
    searchState,
    viewMode,
    isSearching,
    isLoadingMore,
    searchError,
    hasMore,
    query,
    activeQuery,
    results,
    searchMeta,
    selectedCategory,
    aiData,
    isAiLoading,
    user,
    isAdmin,
    isAuthOpen,
    authMode,
    authPromptMessage,
    isShaking,
    showAuthHint,
    setQuery,
    setViewMode,
    setUser,
    handleOpenAuth,
    handleCloseAuth,
    handleSignOut,
    handleExpand,
    handleSubmit,
    handleLoadMore,
    handleReset,
    handleSelectCategory,
    handleApplySuggestion,
    handleResultClick
  } = useSearchController();

  const inputRef = useRef(null);

  const isIdle = searchState === 'idle';
  const isExpanded = searchState === 'expanded';
  const isTransitioning = searchState === 'transitioning';
  const isResultsMode = searchState === 'results';

  const handleClear = () => {
    setQuery('');
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  // Map raw results to display format if needed
  const formattedResults = (results || []).map((art) => ({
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

  return (
    <div className="min-h-screen bg-[#faf9fc] text-[#181622] flex flex-col relative overflow-x-hidden selection:bg-violet-500/20 selection:text-violet-900">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-15%] left-[25%] w-[600px] h-[600px] rounded-full bg-radial from-violet-300/25 via-indigo-200/15 to-transparent blur-3xl" />
        <div className="absolute bottom-[-10%] right-[15%] w-[500px] h-[500px] rounded-full bg-radial from-fuchsia-200/20 via-pink-200/10 to-transparent blur-3xl" />
      </div>

      {/* Top Application Bar */}
      <header className="relative z-20 w-full px-6 py-4 flex items-center justify-between border-b border-violet-500/10 backdrop-blur-md bg-white/60">
        <button
          type="button"
          onClick={handleReset}
          className="flex items-center gap-2 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg p-1"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-sm shadow-violet-500/30 group-hover:scale-105 transition-transform">
            <Compass className="w-4 h-4" />
          </div>
          <span className="font-semibold text-base tracking-tight text-[#181622] group-hover:text-violet-600 transition-colors">
            Nexus AI
          </span>
          <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-700 border border-violet-500/20">
            Search
          </span>
        </button>

        <div className="flex items-center gap-3">
          {/* Admin Dashboard Switcher (Admin Only) */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'admin' ? 'search' : 'admin')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border transition-all cursor-pointer ${
                viewMode === 'admin'
                  ? 'bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-500/30'
                  : 'bg-white/80 hover:bg-violet-50 text-violet-700 border-violet-500/20 hover:border-violet-500/40'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{viewMode === 'admin' ? 'Back to Search' : 'Manager Analytics'}</span>
            </button>
          )}

          {isResultsMode && viewMode === 'search' && (
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 text-xs font-medium text-[#706b82] hover:text-[#181622] px-3 py-1.5 rounded-full hover:bg-black/5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back Home</span>
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/80 border border-violet-500/20 shadow-2xs">
                <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center text-white text-xs font-semibold">
                  {user.name ? user.name[0].toUpperCase() : 'U'}
                </div>
                <span className="text-xs font-medium text-[#181622] max-w-[120px] truncate">
                  {user.name || user.email}
                </span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="p-2 rounded-full text-[#706b82] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenAuth('login')}
                className="text-xs font-semibold text-[#706b82] hover:text-[#181622] px-3 py-1.5 rounded-full transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleOpenAuth('signup')}
                className="text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 px-3.5 py-1.5 rounded-full shadow-sm shadow-violet-500/25 transition-all cursor-pointer"
              >
                Get Started
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main View Router: Manager Analytics Dashboard (Admin Only) or Search Experience */}
      {viewMode === 'admin' && isAdmin ? (
        <div className="relative z-10 flex-1">
          <AdminDashboard
            onBack={() => setViewMode('search')}
            onRunSearch={(q) => {
              setViewMode('search');
              handleSubmit(q, 'all');
            }}
          />
        </div>
      ) : (
        /* Standard Search Experience */
        <main
          className={`relative z-10 flex-1 flex flex-col transition-all duration-700 ease-out ${
            isResultsMode ? 'justify-start pt-6 pb-16' : 'justify-center items-center -mt-12 px-4'
          }`}
        >
          {/* Subtle Auth Hint Banner when search is performed as guest */}
          {showAuthHint && !user && (
            <aside
              aria-label="Account benefits hint"
              className="fixed top-20 right-6 z-40 bg-white/95 border border-violet-500/20 shadow-lg shadow-violet-500/10 rounded-2xl p-3.5 max-w-xs backdrop-blur-md animate-fade-in"
            >
              <div className="flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-violet-100 text-violet-700">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="flex-1 text-xs">
                  <div className="font-semibold text-[#181622]">Want to save your searches?</div>
                  <div className="text-[#706b82] mt-0.5">
                    Sign in to bookmark articles and sync history across devices.
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenAuth('login')}
                    className="mt-2 text-violet-700 font-semibold hover:underline cursor-pointer"
                  >
                    Sign in now &rarr;
                  </button>
                </div>
              </div>
            </aside>
          )}

          {/* Hero Section (Fades out when transitioning to results) */}
          <div
            className={`w-full max-w-3xl flex flex-col items-center transition-all duration-500 ease-out ${
              isResultsMode
                ? 'opacity-0 h-0 overflow-hidden pointer-events-none -translate-y-8'
                : 'opacity-100 mb-8 translate-y-0'
            }`}
          >
            <HeroSection />
          </div>

          {/* Morphing Search Bar Container */}
          <div
            className={`relative z-30 w-full transition-all duration-500 ease-out ${
              isResultsMode
                ? 'max-w-4xl mx-auto px-4 sm:px-6 mb-6'
                : 'max-w-2xl px-4 flex flex-col items-center'
            } ${isShaking ? 'animate-shake' : ''}`}
          >
            <MorphingSearchBar
              searchState={searchState}
              query={query}
              setQuery={setQuery}
              onExpand={handleExpand}
              onSubmit={() => handleSubmit()}
              onClear={handleClear}
              isSearching={isSearching}
              inputRef={inputRef}
              suggestions={sampleSuggestions}
              onSelectSuggestion={(s) => {
                setQuery(s);
                handleSubmit(s);
              }}
            />

            {/* Quick Starter Suggestions */}
            {(isIdle || isExpanded) && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2 max-w-xl animate-fade-in">
                <span className="text-xs font-semibold text-[#807b94] mr-1 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                  Try searching:
                </span>
                {['Artificial intelligence', 'Quantum mechanics', 'Ancient Rome', 'Economics', 'Human body'].map(
                  (suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => handleApplySuggestion(suggestion)}
                      className="text-xs bg-white/80 hover:bg-violet-50 text-[#544f63] hover:text-violet-700 px-3 py-1 rounded-full border border-violet-500/15 hover:border-violet-500/35 transition-all shadow-2xs hover:shadow-xs cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  )
                )}
              </div>
            )}
          </div>

          {/* Results Area */}
          {isResultsMode && (
            <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 animate-fade-in">
              <SearchResults
                results={formattedResults}
                query={activeQuery}
                isLoading={isSearching}
                isLoadingMore={isLoadingMore}
                searchError={searchError}
                hasMore={hasMore}
                onLoadMore={handleLoadMore}
                searchMeta={searchMeta}
                selectedCategory={selectedCategory}
                onSelectCategory={handleSelectCategory}
                onSelectQuery={handleApplySuggestion}
                onResultClick={handleResultClick}
                aiData={aiData}
                isAiLoading={isAiLoading}
              />
            </div>
          )}
        </main>
      )}

      {/* Lazy Loaded Modal */}
      {isAuthOpen && (
        <React.Suspense fallback={null}>
          <AuthModal
            isOpen={isAuthOpen}
            initialMode={authMode}
            onClose={handleCloseAuth}
            promptMessage={authPromptMessage}
            onLoginSuccess={(authenticatedUser) => {
              setUser(authenticatedUser);
              handleCloseAuth();
            }}
          />
        </React.Suspense>
      )}

      {/* Footer */}
      <footer className="relative z-10 w-full py-4 text-center text-xs text-[#807b94] border-t border-violet-500/10 backdrop-blur-xs bg-white/40 mt-auto">
        <p>Nexus AI &bull; High-Performance BM25 Information Retrieval Engine</p>
      </footer>
    </div>
  );
};
