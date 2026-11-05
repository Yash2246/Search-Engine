package com.example.backend.service;

import com.example.backend.config.DatabaseConfig;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.sql.*;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Service managing analytics, metrics, and administration for the search engine.
 */
@Service
public class AdminService {

    private final DatabaseConfig databaseConfig;
    private final ArticleService articleService;
    private final ExecutorService logExecutor = Executors.newFixedThreadPool(2);

    public AdminService(DatabaseConfig databaseConfig, ArticleService articleService) {
        this.databaseConfig = databaseConfig;
        this.articleService = articleService;
    }

    @PostConstruct
    public void init() {
        createTableIfNotExists();
    }

    private void createTableIfNotExists() {
        String sql = "CREATE TABLE IF NOT EXISTS search_logs (" +
                "id BIGINT AUTO_INCREMENT PRIMARY KEY, " +
                "query VARCHAR(255) NOT NULL, " +
                "category_filter VARCHAR(100) DEFAULT 'all', " +
                "hits_count INT NOT NULL DEFAULT 0, " +
                "took_ms BIGINT NOT NULL DEFAULT 0, " +
                "did_you_mean VARCHAR(255), " +
                "created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, " +
                "KEY idx_created_at (created_at), " +
                "KEY idx_query (query)" +
                ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;";

        try (Connection conn = databaseConfig.getConnection();
             Statement stmt = conn.createStatement()) {
            stmt.execute(sql);
        } catch (SQLException e) {
            System.err.println("Notice: Could not auto-create search_logs table on init: " + e.getMessage());
        }
    }

    /**
     * Asynchronously logs an executed search query to the database.
     */
    public void logSearch(String query, String categoryFilter, int hitsCount, long tookMs, String didYouMean) {
        if (query == null || query.trim().isEmpty()) {
            return;
        }

        final String cleanQuery = query.trim();
        final String cat = (categoryFilter == null || categoryFilter.trim().isEmpty()) ? "all" : categoryFilter.trim();
        final String dym = (didYouMean != null && !didYouMean.trim().isEmpty()) ? didYouMean.trim() : null;

        logExecutor.submit(() -> {
            String sql = "INSERT INTO search_logs (query, category_filter, hits_count, took_ms, did_you_mean) VALUES (?, ?, ?, ?, ?)";
            try (Connection conn = databaseConfig.getConnection();
                 PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, cleanQuery);
                ps.setString(2, cat);
                ps.setInt(3, hitsCount);
                ps.setLong(4, tookMs);
                ps.setString(5, dym);
                ps.executeUpdate();
            } catch (SQLException e) {
                System.err.println("Failed to log search event: " + e.getMessage());
            }
        });
    }

    /**
     * High-level overview KPIs for the dashboard header.
     */
    public Map<String, Object> getOverviewStats() {
        Map<String, Object> stats = new LinkedHashMap<>();

        long totalSearches = 0;
        double avgLatency = 0.0;
        long zeroResultsCount = 0;
        long typoCorrectionsCount = 0;

        String queryStatsSql = "SELECT " +
                "COUNT(*) AS total_searches, " +
                "COALESCE(AVG(took_ms), 0) AS avg_latency, " +
                "COALESCE(SUM(CASE WHEN hits_count = 0 THEN 1 ELSE 0 END), 0) AS zero_results, " +
                "COALESCE(SUM(CASE WHEN did_you_mean IS NOT NULL AND did_you_mean != '' THEN 1 ELSE 0 END), 0) AS typo_count " +
                "FROM search_logs";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(queryStatsSql);
             ResultSet rs = ps.executeQuery()) {
            if (rs.next()) {
                totalSearches = rs.getLong("total_searches");
                avgLatency = rs.getDouble("avg_latency");
                zeroResultsCount = rs.getLong("zero_results");
                typoCorrectionsCount = rs.getLong("typo_count");
            }
        } catch (SQLException e) {
            System.err.println("Error fetching overview stats from search_logs: " + e.getMessage());
        }

        long totalCorpusWords = 0;
        long dbArticleCount = 0;
        String corpusStatsSql = "SELECT COUNT(*) AS total_articles, COALESCE(SUM(word_count), 0) AS total_words FROM articles";
        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(corpusStatsSql);
             ResultSet rs = ps.executeQuery()) {
            if (rs.next()) {
                dbArticleCount = rs.getLong("total_articles");
                totalCorpusWords = rs.getLong("total_words");
            }
        } catch (SQLException e) {
            System.err.println("Error fetching corpus stats: " + e.getMessage());
        }

        stats.put("totalSearches", totalSearches);
        stats.put("avgLatencyMs", Math.round(avgLatency * 10.0) / 10.0);
        stats.put("zeroResultsCount", zeroResultsCount);
        stats.put("typoCorrectionsCount", typoCorrectionsCount);
        stats.put("totalDocuments", dbArticleCount > 0 ? dbArticleCount : articleService.getIndexedDocumentCount());
        stats.put("totalVocabulary", articleService.getVocabularySize());
        stats.put("totalCorpusWords", totalCorpusWords);
        stats.put("avgDocLength", Math.round(articleService.getAvgDocLength()));
        stats.put("bm25Parameters", articleService.getBM25Parameters());
        stats.put("databaseStatus", articleService.testConnection() ? "CONNECTED" : "DISCONNECTED");
        stats.put("engineStatus", "ONLINE");

        return stats;
    }

    /**
     * Top popular search queries ranked by query frequency.
     */
    public List<Map<String, Object>> getPopularQueries(int limit) {
        List<Map<String, Object>> list = new ArrayList<>();
        String sql = "SELECT query, " +
                "COUNT(*) AS search_count, " +
                "ROUND(AVG(hits_count)) AS avg_hits, " +
                "ROUND(AVG(took_ms), 1) AS avg_latency, " +
                "MAX(created_at) AS last_searched " +
                "FROM search_logs " +
                "GROUP BY query " +
                "ORDER BY search_count DESC, last_searched DESC " +
                "LIMIT ?";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, Math.max(1, limit));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("query", rs.getString("query"));
                    row.put("searchCount", rs.getLong("search_count"));
                    row.put("avgHits", rs.getInt("avg_hits"));
                    row.put("avgLatency", rs.getDouble("avg_latency"));
                    row.put("lastSearched", rs.getString("last_searched"));
                    list.add(row);
                }
            }
        } catch (SQLException e) {
            System.err.println("Error fetching popular queries: " + e.getMessage());
        }
        return list;
    }

    /**
     * Queries that yielded 0 results (critical for content gap analysis).
     */
    public List<Map<String, Object>> getZeroResultQueries(int limit) {
        List<Map<String, Object>> list = new ArrayList<>();
        String sql = "SELECT query, " +
                "COUNT(*) AS frequency, " +
                "MAX(created_at) AS last_attempted " +
                "FROM search_logs " +
                "WHERE hits_count = 0 " +
                "GROUP BY query " +
                "ORDER BY frequency DESC, last_attempted DESC " +
                "LIMIT ?";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, Math.max(1, limit));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("query", rs.getString("query"));
                    row.put("frequency", rs.getLong("frequency"));
                    row.put("lastAttempted", rs.getString("last_attempted"));
                    list.add(row);
                }
            }
        } catch (SQLException e) {
            System.err.println("Error fetching zero result queries: " + e.getMessage());
        }
        return list;
    }

    /**
     * Recent audit trail of search queries.
     */
    public List<Map<String, Object>> getRecentQueries(int limit) {
        List<Map<String, Object>> list = new ArrayList<>();
        String sql = "SELECT id, query, category_filter, hits_count, took_ms, did_you_mean, created_at " +
                "FROM search_logs " +
                "ORDER BY id DESC " +
                "LIMIT ?";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, Math.max(1, limit));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", rs.getLong("id"));
                    row.put("query", rs.getString("query"));
                    row.put("categoryFilter", rs.getString("category_filter"));
                    row.put("hitsCount", rs.getInt("hits_count"));
                    row.put("tookMs", rs.getLong("took_ms"));
                    row.put("didYouMean", rs.getString("did_you_mean"));
                    row.put("createdAt", rs.getString("created_at"));
                    list.add(row);
                }
            }
        } catch (SQLException e) {
            System.err.println("Error fetching recent queries: " + e.getMessage());
        }
        return list;
    }

    /**
     * Search query traffic distribution across category filters.
     */
    public List<Map<String, Object>> getSearchCategoryFilterDistribution() {
        List<Map<String, Object>> list = new ArrayList<>();
        String sql = "SELECT category_filter, COUNT(*) AS query_count " +
                "FROM search_logs " +
                "GROUP BY category_filter " +
                "ORDER BY query_count DESC";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> row = new LinkedHashMap<>();
                String cat = rs.getString("category_filter");
                row.put("category", (cat == null || cat.trim().isEmpty() || cat.equalsIgnoreCase("all")) ? "All Domains" : cat);
                row.put("queryCount", rs.getLong("query_count"));
                list.add(row);
            }
        } catch (SQLException e) {
            System.err.println("Error fetching search category distribution: " + e.getMessage());
        }
        return list;
    }

    /**
     * In-depth category breakdown with article counts, word metrics, and corpus shares.
     */
    public List<Map<String, Object>> getCategoryAnalytics() {
        List<Map<String, Object>> list = new ArrayList<>();
        String sql = "SELECT category, " +
                "COUNT(*) AS doc_count, " +
                "SUM(word_count) AS total_words, " +
                "ROUND(AVG(word_count)) AS avg_words, " +
                "MIN(word_count) AS min_words, " +
                "MAX(word_count) AS max_words " +
                "FROM articles " +
                "GROUP BY category " +
                "ORDER BY doc_count DESC";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            long grandTotalDocs = articleService.getIndexedDocumentCount();
            while (rs.next()) {
                Map<String, Object> row = new LinkedHashMap<>();
                String cat = rs.getString("category");
                long count = rs.getLong("doc_count");
                double percentage = grandTotalDocs > 0 ? ((double) count / grandTotalDocs) * 100.0 : 0.0;

                row.put("category", cat);
                row.put("docCount", count);
                row.put("totalWords", rs.getLong("total_words"));
                row.put("avgWords", rs.getLong("avg_words"));
                row.put("minWords", rs.getLong("min_words"));
                row.put("maxWords", rs.getLong("max_words"));
                row.put("percentage", Math.round(percentage * 10.0) / 10.0);
                list.add(row);
            }
        } catch (SQLException e) {
            System.err.println("Error fetching category analytics: " + e.getMessage());
        }
        return list;
    }

    /**
     * Top richest / longest articles in the indexed corpus.
     */
    public List<Map<String, Object>> getTopArticles(int limit) {
        List<Map<String, Object>> list = new ArrayList<>();
        String sql = "SELECT id, title, category, url, word_count " +
                "FROM articles " +
                "ORDER BY word_count DESC " +
                "LIMIT ?";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, Math.max(1, limit));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", rs.getLong("id"));
                    row.put("title", rs.getString("title"));
                    row.put("category", rs.getString("category"));
                    row.put("url", rs.getString("url"));
                    row.put("wordCount", rs.getLong("word_count"));
                    list.add(row);
                }
            }
        } catch (SQLException e) {
            System.err.println("Error fetching top articles: " + e.getMessage());
        }
        return list;
    }

    /**
     * Rebuilds the in-memory BM25 inverted index on-the-fly without service restart.
     */
    public Map<String, Object> reindexCorpus() {
        Map<String, Object> result = new LinkedHashMap<>();
        long start = System.currentTimeMillis();
        try {
            articleService.loadAndIndexArticles();
            long took = System.currentTimeMillis() - start;
            result.put("status", "SUCCESS");
            result.put("message", "Inverted index successfully rebuilt from database.");
            result.put("documentsIndexed", articleService.getIndexedDocumentCount());
            result.put("vocabularySize", articleService.getVocabularySize());
            result.put("avgDocLength", Math.round(articleService.getAvgDocLength()));
            result.put("durationMs", took);
        } catch (Exception e) {
            result.put("status", "ERROR");
            result.put("message", "Failed to rebuild index: " + e.getMessage());
        }
        return result;
    }

    /**
     * Clears all recorded search logs.
     */
    public Map<String, Object> clearLogs() {
        Map<String, Object> result = new LinkedHashMap<>();
        String sql = "TRUNCATE TABLE search_logs";
        try (Connection conn = databaseConfig.getConnection();
             Statement stmt = conn.createStatement()) {
            stmt.execute(sql);
            result.put("status", "SUCCESS");
            result.put("message", "Search logs cleared successfully.");
        } catch (SQLException e) {
            result.put("status", "ERROR");
            result.put("message", "Failed to clear search logs: " + e.getMessage());
        }
        return result;
    }
}
