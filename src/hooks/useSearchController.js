import { useState, useCallback } from 'react';
import { articleService } from '../services/articleService';
import { aiService } from '../services/aiService';

/**
 * Controller hook managing Search state, actions, and API communication.
 * Acts as the C (Controller) in the MVC architecture for the Search feature.
 */
export const useSearchController = () => {
  // State machine: 'idle' | 'expanded' | 'transitioning' | 'results'
  const [searchState, setSearchState] = useState('idle');
  const [viewMode, setViewMode] = useState('search'); // 'search' | 'admin'
  const [isSearching, setIsSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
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

  // Authentication State
  const [user, setUser] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authPromptMessage, setAuthPromptMessage] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [showAuthHint, setShowAuthHint] = useState(false);

  const REQUIRE_AUTH_TO_SEARCH = false;

  const handleOpenAuth = useCallback((mode = 'login', message = '') => {
    setAuthMode(mode);
    setAuthPromptMessage(message);
    setIsAuthOpen(true);
  }, []);

  const handleCloseAuth = useCallback(() => {
    setIsAuthOpen(false);
  }, []);

  const handleSignOut = useCallback(() => {
    setUser(null);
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

    if (!user && REQUIRE_AUTH_TO_SEARCH) {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 450);
      handleOpenAuth('login', 'Sign in or create an account to start exploring with Nexus');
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

    // Trigger AI Overview fetch via aiService
    setAiData(null);
    setIsAiLoading(true);
    aiService.getOverview(targetQuery, catToUse)
      .then((data) => {
        setAiData(data);
        setIsAiLoading(false);
      })
      .catch((err) => {
        console.error('AI Overview request failed:', err);
        setIsAiLoading(false);
      });

    // Trigger Search query via articleService
    articleService.searchArticles({ query: targetQuery, category: catToUse })
      .then((data) => {
        let rawArticles = [];
        if (Array.isArray(data)) {
          rawArticles = data;
          setSearchMeta({ totalHits: data.length, tookMs: 0, didYouMean: null, categoryCounts: {} });
        } else if (data && data.results) {
          rawArticles = data.results;
          setSearchMeta({
            totalHits: data.totalHits || data.results.length,
            tookMs: data.tookMs || 0,
            didYouMean: data.didYouMean || null,
            categoryCounts: data.categoryCounts || {}
          });
        }
        setResults(rawArticles);
        setIsSearching(false);
        setSearchState('results');
      })
      .catch((err) => {
        console.error('Search request failed:', err);
        setIsSearching(false);
        setSearchState('results');
      });
  }, [query, isSearching, selectedCategory, user, searchState, handleOpenAuth]);

  const handleReset = useCallback(() => {
    setQuery('');
    setActiveQuery('');
    setResults([]);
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

  return {
    // Model state
    searchState,
    viewMode,
    isSearching,
    query,
    activeQuery,
    results,
    searchMeta,
    selectedCategory,
    aiData,
    isAiLoading,
    user,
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
    handleReset,
    handleSelectCategory,
    handleApplySuggestion
  };
};
