const API_BASE = '/api';

/**
 * Service for AI Overview synthesis
 */
export const aiService = {
  /**
   * Fetch Google-style AI overview synthesis for a search query
   */
  async getOverview(query, category = 'all', { signal } = {}) {
    const res = await fetch(
      `${API_BASE}/ai/overview?q=${encodeURIComponent(query)}&category=${encodeURIComponent(category || 'all')}`,
      { signal, credentials: 'include' }
    );
    if (!res.ok) throw new Error(`AI Overview error: HTTP ${res.status}`);
    return res.json();
  }
};

