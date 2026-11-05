import { useState, useEffect, useCallback } from 'react';
import { adminService } from '../services/adminService';

/**
 * Controller hook managing Search Engine Admin Dashboard state and actions.
 * Acts as the C (Controller) in the MVC architecture for the Admin feature.
 */
export const useAdminController = () => {
  const [activeTab, setActiveTab] = useState('traffic'); // 'traffic' | 'charts' | 'corpus' | 'engine'
  const [chartStyle, setChartStyle] = useState('donut'); // 'donut' | 'pie'
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState(null);

  // Model state
  const [overview, setOverview] = useState({
    totalSearches: 0,
    avgLatencyMs: 0,
    zeroResultsCount: 0,
    typoCorrectionsCount: 0,
    totalDocuments: 960,
    totalVocabulary: 94927,
    totalCorpusWords: 1634781,
    avgDocLength: 1640,
    bm25Parameters: {
      k1: 1.2,
      b: 0.75,
      titleWeight: 3.5,
      categoryWeight: 1.5,
      bodyWeight: 1.0,
      stemmer: 'Porter Stemmer',
      specialTokensCount: 8,
      stopWordsCount: 123
    },
    databaseStatus: 'CONNECTED',
    engineStatus: 'ONLINE'
  });

  const [popularQueries, setPopularQueries] = useState([]);
  const [zeroResultQueries, setZeroResultQueries] = useState([]);
  const [recentQueries, setRecentQueries] = useState([]);
  const [categories, setCategories] = useState([]);
  const [topArticles, setTopArticles] = useState([]);
  const [searchCategoryFilters, setSearchCategoryFilters] = useState([]);

  const showFeedback = useCallback((text, type = 'success') => {
    setFeedbackMessage({ text, type });
    setTimeout(() => setFeedbackMessage(null), 4500);
  }, []);

  // Fetch all admin data
  const fetchAllData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    try {
      const [ovRes, popRes, zeroRes, recRes, catRes, topRes, searchCatRes] = await Promise.all([
        adminService.getOverview().catch(() => null),
        adminService.getPopularQueries(15).catch(() => []),
        adminService.getZeroResultQueries(15).catch(() => []),
        adminService.getRecentQueries(40).catch(() => []),
        adminService.getCategories().catch(() => []),
        adminService.getTopArticles(10).catch(() => []),
        adminService.getQueryCategories().catch(() => [])
      ]);

      if (ovRes && !ovRes.error) setOverview(ovRes);
      if (Array.isArray(popRes)) setPopularQueries(popRes);
      if (Array.isArray(zeroRes)) setZeroResultQueries(zeroRes);
      if (Array.isArray(recRes)) setRecentQueries(recRes);
      if (Array.isArray(catRes)) setCategories(catRes);
      if (Array.isArray(topRes)) setTopArticles(topRes);
      if (Array.isArray(searchCatRes)) setSearchCategoryFilters(searchCatRes);

      if (isManualRefresh) {
        showFeedback('Analytics data refreshed successfully', 'success');
      }
    } catch (err) {
      console.error('Failed to fetch admin metrics:', err);
      showFeedback('Could not fetch latest metrics from backend', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showFeedback]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Trigger inverted index rebuild
  const handleReindex = useCallback(async () => {
    setReindexing(true);
    try {
      const data = await adminService.reindex();
      if (data.status === 'SUCCESS') {
        showFeedback(
          `Index rebuilt! Indexed ${data.documentsIndexed} docs (${data.vocabularySize?.toLocaleString() || ''} terms) in ${data.durationMs}ms`,
          'success'
        );
        fetchAllData();
      } else {
        showFeedback(data.message || 'Failed to rebuild index', 'error');
      }
    } catch (err) {
      showFeedback('Error triggering index rebuild', 'error');
    } finally {
      setReindexing(false);
    }
  }, [fetchAllData, showFeedback]);

  // Clear search logs
  const handleClearLogs = useCallback(async () => {
    if (!window.confirm('Are you sure you want to clear search analytics logs?')) {
      return;
    }
    try {
      const data = await adminService.clearLogs();
      if (data.status === 'SUCCESS') {
        showFeedback('Search logs cleared successfully', 'success');
        fetchAllData();
      } else {
        showFeedback(data.message || 'Failed to clear logs', 'error');
      }
    } catch (err) {
      showFeedback('Error clearing search logs', 'error');
    }
  }, [fetchAllData, showFeedback]);

  return {
    // Model / state
    activeTab,
    chartStyle,
    loading,
    refreshing,
    reindexing,
    feedbackMessage,
    overview,
    popularQueries,
    zeroResultQueries,
    recentQueries,
    categories,
    topArticles,
    searchCategoryFilters,

    // Actions / controllers
    setActiveTab,
    setChartStyle,
    fetchAllData,
    handleReindex,
    handleClearLogs
  };
};
