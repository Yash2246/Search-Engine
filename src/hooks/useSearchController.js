import { useState, useCallback, useRef, useEffect } from 'react';
import { articleService } from '../services/articleService';
import { aiService } from '../services/aiService';
import { authService } from '../services/authService';

const PAGE_SIZE = 10;

/**
 * Controller hook managing Search state, actions, and API communication.
 * Acts as the C (Controller) in the MVC architecture for the Search feature.
 */
export const useSearchController = () => {
  // State machine: 'idle' | 'expanded' | 'transitioning' | 'results'
  const [searchState, setSearchState] = useState('idle');
  const [viewMode, setViewMode] = useState('search'); // 'search' | 'admin'
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [page, setPage] = useState(1);
  const [results, setResults] = useState([]);
  const [searchMeta, setSearchMeta] = useState({
    totalHits: 0,
    tookMs: 0,
    didYouMean: null,
    categoryCounts: {}
  });
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [aiData, setAiData] = useState(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const abortControllerRef = useRef(null);

  // Authentication State
  const [user, setUser] = useState(null);
  const [guestSearchCount, setGuestSearchCount] = useState(0);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authPromptMessage, setAuthPromptMessage] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [showAuthHint, setShowAuthHint] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  // Restore cookie-backed session & guest search count on mount
  useEffect(() => {
    authService.getMe()
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setUser(data.user);
        }
        if (typeof data?.guestSearchCount === 'number') {
          setGuestSearchCount(data.guestSearchCount);
        }
      })
      .catch(() => {
        // Ignore if backend is still starting
      });
  }, []);

  const handleOpenAuth = useCallback((mode = 'login', message = '') => {
    setAuthMode(mode);
    setAuthPromptMessage(message);
    setIsAuthOpen(true);
  }, []);

  const handleCloseAuth = useCallback(() => {
    setIsAuthOpen(false);
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // ignore network error on logout
    }
    setUser(null);
    setViewMode('search');
  }, []);

  const handleExpand = useCallback(() => {
    if (searchState === 'idle') {
      setSearchState('expanded');
    }
  }, [searchState]);

  const handleSubmit = useCallback((overrideQuery, overrideCategory) => {
    const targetQuery = (overrideQuery !== undefined ? overrideQuery : query).trim();
    if (!targetQuery || isSearching) return;

    const catToUse = overrideCategory !== undefined ? overrideCategory : selectedCategory;
    if (overrideCategory !== undefined) {
      setSelectedCategory(overrideCategory);
    }

    // Guest users get 1 free search; 2nd search requires sign-in
    if (!user && guestSearchCount >= 1) {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 450);
      handleOpenAuth('login', 'Sign in to perform your second search and unlock full access');
      return;
    }

    if (!user) {
      setShowAuthHint(true);
      setTimeout(() => setShowAuthHint(false), 5000);
    }

    if (overrideQuery) {
      setQuery(targetQuery);
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setActiveQuery(targetQuery);
    setPage(1);
    setSearchError(null);
    setIsSearching(true);
    setIsLoadingMore(false);

    const isFirstSearch = searchState !== 'results';
    if (isFirstSearch) {
      setSearchState('transitioning');
    }

    // Trigger AI Overview fetch via aiService
    setAiData(null);
    setIsAiLoading(true);
    aiService.getOverview(targetQuery, catToUse, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setAiData(data);
        setIsAiLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        console.error('AI Overview request failed:', err);
        setIsAiLoading(false);
      });

    // Trigger Search query via articleService
    articleService.searchArticles({ query: targetQuery, category: catToUse, page: 1, pageSize: PAGE_SIZE, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        let rawArticles = [];
        if (Array.isArray(data)) {
          rawArticles = data;
          setSearchMeta({ totalHits: data.length, tookMs: 0, didYouMean: null, categoryCounts: {} });
        } else if (data && data.results) {
          rawArticles = data.results;
          setSearchMeta({
            totalHits: data.totalHits ?? data.results.length,
            tookMs: data.tookMs || 0,
            didYouMean: data.didYouMean || null,
            categoryCounts: data.categoryCounts || {}
          });
        }
        setResults(rawArticles);
        if (!user) {
          setGuestSearchCount((prev) => prev + 1);
        }
        setIsSearching(false);
        setSearchState('results');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        console.error('Search request failed:', err);
        if (err.requiresAuth) {
          setGuestSearchCount((prev) => Math.max(prev, 1));
          setIsSearching(false);
          handleOpenAuth('login', 'Sign in to perform your second search and unlock full access');
          return;
        }
        setSearchError(err.message || 'Unable to reach the search server.');
        setResults([]);
        setIsSearching(false);
        setSearchState('results');
      });
  }, [query, isSearching, selectedCategory, user, guestSearchCount, searchState, handleOpenAuth]);

  const handleLoadMore = useCallback(() => {
    if (!activeQuery || isSearching || isLoadingMore) return;
    const nextPage = page + 1;
    setIsLoadingMore(true);

    articleService.searchArticles({
      query: activeQuery,
      category: selectedCategory,
      page: nextPage,
      pageSize: PAGE_SIZE,
      signal: abortControllerRef.current?.signal
    })
      .then((data) => {
        const nextArticles = Array.isArray(data) ? data : (data?.results || []);
        setResults((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const uniqueNext = nextArticles.filter((item) => !seen.has(item.id));
          return [...prev, ...uniqueNext];
        });
        setPage(nextPage);
        setIsLoadingMore(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        console.error('Load more failed:', err);
        setIsLoadingMore(false);
      });
  }, [activeQuery, selectedCategory, page, isSearching, isLoadingMore]);

  const handleReset = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setQuery('');
    setActiveQuery('');
    setPage(1);
    setResults([]);
    setSearchError(null);
    setIsSearching(false);
    setIsLoadingMore(false);
    setSelectedCategory('all');
    setAiData(null);
    setIsAiLoading(false);
    setSearchState('expanded');
    setViewMode('search');
  }, []);

  const handleSelectCategory = useCallback((category) => {
    setSelectedCategory(category);
    if (activeQuery) {
      handleSubmit(activeQuery, category);
    }
  }, [activeQuery, handleSubmit]);

  const handleApplySuggestion = useCallback((suggestedQuery) => {
    setQuery(suggestedQuery);
    handleSubmit(suggestedQuery);
  }, [handleSubmit]);

  const handleResultClick = useCallback((e) => {
    if (!user) {
      e.preventDefault();
      handleOpenAuth('login', 'Sign in to open and read full articles');
    }
  }, [user, handleOpenAuth]);

  const hasMore = results.length < (searchMeta.totalHits || 0);

  return {
    // Model state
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

    // State setters
    setQuery,
    setViewMode,
    setUser,

    // Controller actions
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
  };
};
