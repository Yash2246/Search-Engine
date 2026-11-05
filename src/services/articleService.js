const API_BASE = '/api';

/**
 * Service for Article Search and Retrieval
 */
export const articleService = {
  /**
   * Search articles with BM25 ranking, typo tolerance, and category faceting
   */
  async searchArticles({ query, category = 'all', page = 1, pageSize = 10 } = {}) {
    let url = `${API_BASE}/articles/search?q=${encodeURIComponent(query)}&page=${page}&pageSize=${pageSize}`;
    if (category && category !== 'all') {
      url += `&category=${encodeURIComponent(category)}`;
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Search error: HTTP ${res.status}`);
    return res.json();
  },

  /**
   * Fetch distinct category breakdown
   */
  async getCategories() {
    const res = await fetch(`${API_BASE}/articles/categories`);
    if (!res.ok) throw new Error(`Category fetch error: HTTP ${res.status}`);
    return res.json();
  },

  /**
   * Fetch single article details
   */
  async getArticleById(id) {
    const res = await fetch(`${API_BASE}/articles/${id}`);
    if (!res.ok) throw new Error(`Article fetch error: HTTP ${res.status}`);
    return res.json();
  }
};

