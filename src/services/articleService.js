const API_BASE = '/api';

/**
 * Service for Article Search and Retrieval
 */
export const articleService = {
  /**
   * Search articles with BM25 ranking, typo tolerance, and category faceting
   */
  async searchArticles({ query, category = 'all', page = 1, pageSize = 10, signal } = {}) {
    let url = `${API_BASE}/articles/search?q=${encodeURIComponent(query)}&page=${page}&pageSize=${pageSize}`;
    if (category && category !== 'all') {
      url += `&category=${encodeURIComponent(category)}`;
    }
    const res = await fetch(url, { signal, credentials: 'include' });
    if (res.status === 401) {
      const data = await res.json().catch(() => ({}));
      const err = new Error(data.error || 'Sign in required for a second search.');
      err.requiresAuth = Boolean(data.requiresAuth ?? true);
      throw err;
    }
    if (!res.ok) throw new Error(`Search error: HTTP ${res.status}`);
    return res.json();
  }
};

