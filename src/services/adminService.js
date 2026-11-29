const API_BASE = '/api';

/**
 * Service for Search Engine Manager Admin Analytics and Operations
 */
export const adminService = {
  /**
   * Fetch overview metrics (searches, latency, zero results, BM25 parameters)
   */
  async getOverview() {
    const res = await fetch(`${API_BASE}/admin/overview`, { credentials: 'include' });
    if (!res.ok) throw new Error(`Overview fetch error: HTTP ${res.status}`);
    return res.json();
  },

  /**
   * Fetch popular search queries
   */
  async getPopularQueries(limit = 15) {
    const res = await fetch(`${API_BASE}/admin/queries/popular?limit=${limit}`, { credentials: 'include' });
    if (!res.ok) throw new Error(`Popular queries error: HTTP ${res.status}`);
    return res.json();
  },

  /**
   * Fetch queries with zero search results
   */
  async getZeroResultQueries(limit = 15) {
    const res = await fetch(`${API_BASE}/admin/queries/zero-results?limit=${limit}`, { credentials: 'include' });
    if (!res.ok) throw new Error(`Zero-result queries error: HTTP ${res.status}`);
    return res.json();
  },

  /**
   * Fetch recent search query logs
   */
  async getRecentQueries(limit = 40) {
    const res = await fetch(`${API_BASE}/admin/queries/recent?limit=${limit}`, { credentials: 'include' });
    if (!res.ok) throw new Error(`Recent queries error: HTTP ${res.status}`);
    return res.json();
  },

  /**
   * Fetch corpus category distribution
   */
  async getCategories() {
    const res = await fetch(`${API_BASE}/admin/corpus/categories`, { credentials: 'include' });
    if (!res.ok) throw new Error(`Categories error: HTTP ${res.status}`);
    return res.json();
  },

  /**
   * Fetch top articles by word count
   */
  async getTopArticles(limit = 10) {
    const res = await fetch(`${API_BASE}/admin/corpus/top-articles?limit=${limit}`, { credentials: 'include' });
    if (!res.ok) throw new Error(`Top articles error: HTTP ${res.status}`);
    return res.json();
  },

  /**
   * Fetch query category filters
   */
  async getQueryCategories() {
    const res = await fetch(`${API_BASE}/admin/queries/categories`, { credentials: 'include' });
    if (!res.ok) throw new Error(`Query categories error: HTTP ${res.status}`);
    return res.json();
  },

  /**
   * Trigger inverted index rebuild
   */
  async reindex() {
    const res = await fetch(`${API_BASE}/admin/reindex`, { method: 'POST', credentials: 'include' });
    if (!res.ok) throw new Error(`Reindex error: HTTP ${res.status}`);
    return res.json();
  },

  /**
   * Clear search analytics logs
   */
  async clearLogs() {
    const res = await fetch(`${API_BASE}/admin/logs/clear`, { method: 'DELETE', credentials: 'include' });
    if (!res.ok) throw new Error(`Clear logs error: HTTP ${res.status}`);
    return res.json();
  }
};

