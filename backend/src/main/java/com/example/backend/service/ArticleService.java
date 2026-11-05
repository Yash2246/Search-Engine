package com.example.backend.service;

import com.example.backend.config.DatabaseConfig;
import com.example.backend.model.Article;
import com.example.backend.model.SearchResponse;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * High-performance Information Retrieval Service implementing:
 * - Multi-field Okapi BM25 Ranking (BM25F)
 * - Porter Stemming for morphological variations
 * - Specialized technical tokenizer (C++, C#, TCP/IP, Wi-Fi, etc.)
 * - Levenshtein-based fuzzy typo tolerance & "Did You Mean?" suggestions
 * - Passage density snippet generation with contextual <mark> highlighting
 * - Category faceting and pagination
 */
@Service
public class ArticleService {

    private final DatabaseConfig databaseConfig;

    // --- Inverted Index & Scoring Data Structures ---
    private final Map<String, Map<Long, Integer>> titleIndex = new ConcurrentHashMap<>();
    private final Map<String, Map<Long, Integer>> categoryIndex = new ConcurrentHashMap<>();
    private final Map<String, Map<Long, Integer>> bodyIndex = new ConcurrentHashMap<>();

    private final Map<Long, Article> documents = new ConcurrentHashMap<>();
    private final Map<Long, Double> docLengths = new ConcurrentHashMap<>();
    private final Map<String, Double> idfMap = new ConcurrentHashMap<>();
    private final Set<String> vocabulary = ConcurrentHashMap.newKeySet();

    private double avgdl = 1.0;

    // BM25 Hyperparameters
    private static final double K1 = 1.2;
    private static final double B = 0.75;
    private static final double TITLE_WEIGHT = 3.5;
    private static final double CATEGORY_WEIGHT = 1.5;
    private static final double BODY_WEIGHT = 1.0;

    // Special technical and programming tokens preserved without stripping punctuation
    private static final Set<String> SPECIAL_TOKENS = new HashSet<>(Arrays.asList(
        "c++", "c#", ".net", "tcp/ip", "wi-fi", "node.js", "c", "r"
    ));

    private static final Pattern TOKEN_PATTERN = Pattern.compile(
        "c\\+\\+|c#|\\.net|tcp/ip|wi-fi|node\\.js|\\b[a-zA-Z0-9]+(?:['-][a-zA-Z0-9]+)*\\b",
        Pattern.CASE_INSENSITIVE
    );

    // Standard English stop words
    private static final Set<String> STOP_WORDS = new HashSet<>(Arrays.asList(
        "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are",
        "as", "at", "be", "because", "been", "before", "being", "below", "between", "both", "but",
        "by", "could", "did", "do", "does", "doing", "down", "during", "each", "few", "for", "from",
        "further", "had", "has", "have", "having", "he", "her", "here", "hers", "herself", "him",
        "himself", "his", "how", "i", "if", "in", "into", "is", "it", "its", "itself", "just",
        "me", "more", "most", "my", "myself", "no", "nor", "not", "of", "off", "on", "once",
        "only", "or", "other", "our", "ours", "ourselves", "out", "over", "own", "same", "she",
        "should", "so", "some", "such", "than", "that", "the", "their", "theirs", "them", "themselves",
        "then", "there", "these", "they", "this", "those", "through", "to", "too", "under", "until",
        "up", "very", "was", "we", "were", "what", "when", "where", "which", "while", "who", "whom",
        "why", "with", "would", "you", "your", "yours", "yourself", "yourselves"
    ));

    public ArticleService(DatabaseConfig databaseConfig) {
        this.databaseConfig = databaseConfig;
    }

    @PostConstruct
    public void init() {
        try {
            System.out.println("Initializing Okapi BM25 Index with Porter Stemmer...");
            loadAndIndexArticles();
            System.out.println("Okapi BM25 Index ready! Indexed " + documents.size() +
                    " documents with " + vocabulary.size() + " unique vocabulary terms (avgdl=" +
                    String.format("%.1f", avgdl) + ").");
        } catch (SQLException e) {
            System.err.println("Failed to build Inverted Index on startup: " + e.getMessage());
        }
    }

    /**
     * Loads all articles from MySQL and constructs multi-field BM25 inverted indexes.
     */
    public synchronized void loadAndIndexArticles() throws SQLException {
        titleIndex.clear();
        categoryIndex.clear();
        bodyIndex.clear();
        documents.clear();
        docLengths.clear();
        idfMap.clear();
        vocabulary.clear();

        String sql = "SELECT id, title, url, category, word_count, text FROM articles";

        try (Connection connection = databaseConfig.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet rs = statement.executeQuery()) {

            while (rs.next()) {
                Long id = rs.getLong("id");
                String title = rs.getString("title");
                String url = rs.getString("url");
                String category = rs.getString("category");
                int wordCount = rs.getInt("word_count");
                String text = rs.getString("text");

                Article article = new Article(id, title, url, category, null, wordCount, text);
                documents.put(id, article);
                indexDocument(article);
            }
        }

        int totalDocuments = documents.size();
        if (totalDocuments == 0) return;

        // Compute average weighted document length
        double totalWeightedLength = 0.0;
        for (Double len : docLengths.values()) {
            totalWeightedLength += len;
        }
        this.avgdl = totalWeightedLength / totalDocuments;

        // Precompute BM25 IDF for all terms in vocabulary
        for (String term : vocabulary) {
            Set<Long> docSet = new HashSet<>();
            Map<Long, Integer> tPostings = titleIndex.get(term);
            if (tPostings != null) docSet.addAll(tPostings.keySet());

            Map<Long, Integer> cPostings = categoryIndex.get(term);
            if (cPostings != null) docSet.addAll(cPostings.keySet());

            Map<Long, Integer> bPostings = bodyIndex.get(term);
            if (bPostings != null) docSet.addAll(bPostings.keySet());

            int docFrequency = docSet.size();
            // Okapi BM25 IDF with smoothing
            double idf = Math.log((totalDocuments - docFrequency + 0.5) / (docFrequency + 0.5) + 1.0);
            idfMap.put(term, Math.max(idf, 0.1));
        }
    }

    /**
     * Indexes a single document across Title, Category, and Body fields.
     */
    private void indexDocument(Article article) {
        long docId = article.getId();

        List<String> titleTokens = tokenize(article.getTitle(), true);
        List<String> catTokens = tokenize(article.getCategory(), true);
        List<String> bodyTokens = tokenize(article.getText(), true);

        // Weighted document length for BM25 normalization
        double weightedLen = (TITLE_WEIGHT * titleTokens.size()) +
                             (CATEGORY_WEIGHT * catTokens.size()) +
                             (BODY_WEIGHT * bodyTokens.size());
        docLengths.put(docId, weightedLen);

        indexTokens(titleIndex, docId, titleTokens);
        indexTokens(categoryIndex, docId, catTokens);
        indexTokens(bodyIndex, docId, bodyTokens);
    }

    private void indexTokens(Map<String, Map<Long, Integer>> index, long docId, List<String> tokens) {
        Map<String, Integer> counts = new HashMap<>();
        for (String t : tokens) {
            counts.merge(t, 1, Integer::sum);
            vocabulary.add(t);
        }
        for (Map.Entry<String, Integer> entry : counts.entrySet()) {
            index.computeIfAbsent(entry.getKey(), k -> new ConcurrentHashMap<>())
                 .put(docId, entry.getValue());
        }
    }

    /**
     * Backward-compatible simple search method returning top 10 articles.
     */
    public List<Article> searchArticles(String query) {
        SearchResponse response = searchArticles(query, null, 1, 10);
        return response.getResults();
    }

    /**
     * Advanced Search API with Okapi BM25 ranking, stemming, typo correction,
     * category filtering, pagination, and snippet generation.
     */
    public SearchResponse searchArticles(String query, String filterCategory, int page, int pageSize) {
        long startTime = System.currentTimeMillis();
        String cleanQuery = (query == null) ? "" : query.trim();

        if (cleanQuery.isEmpty()) {
            List<Article> defaults = getDefaultArticles(pageSize);
            return new SearchResponse(defaults, defaults.size(), 1, pageSize,
                    System.currentTimeMillis() - startTime, null, Collections.emptyMap());
        }

        List<String> queryTokens = tokenize(cleanQuery, true);
        String didYouMean = null;

        // Check if query tokens hit any vocabulary
        boolean hasKnownTerms = false;
        for (String t : queryTokens) {
            if (idfMap.containsKey(t)) {
                hasKnownTerms = true;
                break;
            }
        }

        // Typo tolerance: If no terms matched in vocabulary, attempt fuzzy Levenshtein correction
        if (!hasKnownTerms) {
            List<String> rawTokens = tokenize(cleanQuery, false);
            StringBuilder correctedQuery = new StringBuilder();
            boolean anyCorrection = false;

            for (String rt : rawTokens) {
                String bestMatch = findClosestVocabularyTerm(rt);
                if (bestMatch != null && !bestMatch.equalsIgnoreCase(rt)) {
                    correctedQuery.append(bestMatch).append(" ");
                    anyCorrection = true;
                } else {
                    correctedQuery.append(rt).append(" ");
                }
            }

            if (anyCorrection) {
                didYouMean = correctedQuery.toString().trim();
                queryTokens = tokenize(didYouMean, true);
            }
        }

        if (queryTokens.isEmpty()) {
            List<Article> defaults = getDefaultArticles(pageSize);
            return new SearchResponse(defaults, 0, page, pageSize,
                    System.currentTimeMillis() - startTime, didYouMean, Collections.emptyMap());
        }

        // Retrieve candidate documents containing at least one query token
        Set<Long> candidateDocIds = new HashSet<>();
        for (String term : queryTokens) {
            if (titleIndex.containsKey(term)) candidateDocIds.addAll(titleIndex.get(term).keySet());
            if (categoryIndex.containsKey(term)) candidateDocIds.addAll(categoryIndex.get(term).keySet());
            if (bodyIndex.containsKey(term)) candidateDocIds.addAll(bodyIndex.get(term).keySet());
        }

        String lowerQuery = cleanQuery.toLowerCase();
        List<ScoredDoc> scoredDocs = new ArrayList<>();
        Map<String, Integer> categoryCounts = new HashMap<>();

        // Compute BM25 scores
        for (Long docId : candidateDocIds) {
            Article article = documents.get(docId);
            if (article == null) continue;

            // Optional category filtering
            if (filterCategory != null && !filterCategory.equalsIgnoreCase("all") && !filterCategory.trim().isEmpty()) {
                if (!filterCategory.equalsIgnoreCase(article.getCategory())) {
                    continue;
                }
            }

            // Track facet counts
            categoryCounts.merge(article.getCategory(), 1, Integer::sum);

            double score = 0.0;
            double docLen = docLengths.getOrDefault(docId, avgdl);
            double lenNorm = 1.0 - B + B * (docLen / avgdl);

            Set<String> uniqueQueryTokens = new HashSet<>(queryTokens);
            for (String t : uniqueQueryTokens) {
                double idf = idfMap.getOrDefault(t, 0.0);
                if (idf <= 0) continue;

                int tfTitle = titleIndex.getOrDefault(t, Collections.emptyMap()).getOrDefault(docId, 0);
                int tfCat = categoryIndex.getOrDefault(t, Collections.emptyMap()).getOrDefault(docId, 0);
                int tfBody = bodyIndex.getOrDefault(t, Collections.emptyMap()).getOrDefault(docId, 0);

                double tfEffective = (TITLE_WEIGHT * tfTitle) +
                                     (CATEGORY_WEIGHT * tfCat) +
                                     (BODY_WEIGHT * tfBody);

                if (tfEffective > 0) {
                    double termScore = idf * (tfEffective * (K1 + 1.0)) / (tfEffective + K1 * lenNorm);
                    score += termScore;
                }
            }

            // Phrase Match Bonuses:
            String titleLower = article.getTitle().toLowerCase();
            if (titleLower.equals(lowerQuery)) {
                score += 15.0; // Exact full title match
            } else if (titleLower.contains(lowerQuery)) {
                score += 6.0;  // Title contains phrase
            }

            if (score > 0.0) {
                scoredDocs.add(new ScoredDoc(docId, score));
            }
        }

        // Sort by BM25 score descending
        scoredDocs.sort((a, b) -> Double.compare(b.score, a.score));

        int totalHits = scoredDocs.size();
        int safePage = Math.max(1, page);
        int safePageSize = Math.max(1, pageSize);
        int fromIndex = (safePage - 1) * safePageSize;
        int toIndex = Math.min(fromIndex + safePageSize, totalHits);

        List<Article> results = new ArrayList<>();
        if (fromIndex < totalHits) {
            List<String> highlightTokens = tokenize(didYouMean != null ? didYouMean : cleanQuery, false);

            for (int i = fromIndex; i < toIndex; i++) {
                Long docId = scoredDocs.get(i).docId;
                Article original = documents.get(docId);
                if (original != null) {
                    String snippet = createHighlightedSnippet(original.getText(), highlightTokens, cleanQuery);
                    boolean isTitle = isTopicTitleMatch(original.getTitle(), queryTokens, cleanQuery);

                    Article resultArticle = new Article(
                            original.getId(),
                            original.getTitle(),
                            original.getUrl(),
                            original.getCategory(),
                            snippet,
                            original.getWordCount()
                    );
                    resultArticle.setIsTitleMatch(isTitle);
                    resultArticle.setMatchType(isTitle ? "TOPIC" : "CONTENT");
                    results.add(resultArticle);
                }
            }
        }

        long tookMs = System.currentTimeMillis() - startTime;
        return new SearchResponse(results, totalHits, safePage, safePageSize, tookMs, didYouMean, categoryCounts);
    }

    /**
     * Enhanced tokenizer with Porter Stemming and technical token preservation.
     */
    public static List<String> tokenize(String text, boolean applyStemming) {
        if (text == null || text.trim().isEmpty()) {
            return Collections.emptyList();
        }

        List<String> tokens = new ArrayList<>();
        Matcher matcher = TOKEN_PATTERN.matcher(text.toLowerCase());

        while (matcher.find()) {
            String token = matcher.group();
            if (SPECIAL_TOKENS.contains(token)) {
                tokens.add(token);
            } else if (token.length() > 1 && !STOP_WORDS.contains(token)) {
                tokens.add(token);
                if (applyStemming) {
                    String stemmed = PorterStemmer.stemWord(token);
                    if (!stemmed.equals(token) && stemmed.length() > 1) {
                        tokens.add(stemmed);
                    }
                }
            }
        }

        return tokens;
    }

    /**
     * Finds the closest vocabulary term using Levenshtein distance for typo correction.
     */
    private String findClosestVocabularyTerm(String word) {
        if (word == null || word.length() < 3) return null;
        String w = word.toLowerCase();

        String bestTerm = null;
        int bestDistance = 3; // allow up to 2 edits
        int bestDocFreq = -1;

        for (String term : vocabulary) {
            if (Math.abs(term.length() - w.length()) > 2) continue;
            int dist = levenshteinDistance(w, term);
            if (dist <= 2) {
                int df = bodyIndex.getOrDefault(term, Collections.emptyMap()).size() +
                         titleIndex.getOrDefault(term, Collections.emptyMap()).size();
                if (dist < bestDistance || (dist == bestDistance && df > bestDocFreq)) {
                    bestDistance = dist;
                    bestTerm = term;
                    bestDocFreq = df;
                }
            }
        }

        return bestTerm;
    }

    private int levenshteinDistance(String s1, String s2) {
        int[] prev = new int[s2.length() + 1];
        int[] curr = new int[s2.length() + 1];

        for (int j = 0; j <= s2.length(); j++) prev[j] = j;

        for (int i = 1; i <= s1.length(); i++) {
            curr[0] = i;
            for (int j = 1; j <= s2.length(); j++) {
                int cost = (s1.charAt(i - 1) == s2.charAt(j - 1)) ? 0 : 1;
                curr[j] = Math.min(Math.min(curr[j - 1] + 1, prev[j] + 1), prev[j - 1] + cost);
            }
            System.arraycopy(curr, 0, prev, 0, curr.length);
        }
        return prev[s2.length()];
    }

    /**
     * Creates an intelligent contextual snippet around the most informative sentence,
     * highlighting matched words safely.
     */
    private String createHighlightedSnippet(String text, List<String> queryTokens, String fullQuery) {
        if (text == null || text.trim().isEmpty()) {
            return "No description preview available.";
        }

        // Split text into candidate sentences
        String[] sentences = text.split("(?<=[.!?])\\s+");
        String bestSentence = "";
        int maxMatches = -1;

        for (String sentence : sentences) {
            String sLower = sentence.toLowerCase();
            int matches = 0;
            if (fullQuery != null && sLower.contains(fullQuery.toLowerCase())) {
                matches += 10;
            }
            for (String qt : queryTokens) {
                if (sLower.contains(qt.toLowerCase())) {
                    matches += 2;
                }
            }
            if (matches > maxMatches) {
                maxMatches = matches;
                bestSentence = sentence;
            }
        }

        String snippetBase = bestSentence;
        if (snippetBase.isEmpty() || maxMatches <= 0) {
            int len = Math.min(220, text.length());
            snippetBase = text.substring(0, len).replaceAll("\\s+", " ").trim();
            if (text.length() > 220) snippetBase += "...";
        } else {
            if (snippetBase.length() > 260) {
                snippetBase = snippetBase.substring(0, 260).trim() + "...";
            }
        }

        // Apply HTML highlight tags around matching tokens
        String highlighted = snippetBase;
        Set<String> distinctTokens = new HashSet<>(queryTokens);
        if (fullQuery != null && fullQuery.trim().length() > 1) {
            distinctTokens.add(fullQuery.trim());
        }

        for (String token : distinctTokens) {
            if (token.length() < 2 && !SPECIAL_TOKENS.contains(token)) continue;
            String regex = "(?i)\\b(" + Pattern.quote(token) + ")\\b";
            highlighted = highlighted.replaceAll(regex, "<mark class=\"search-highlight\">$1</mark>");
        }

        return highlighted;
    }

    private boolean isTopicTitleMatch(String title, List<String> queryTokens, String fullQuery) {
        if (title == null || fullQuery == null || fullQuery.isEmpty()) return false;
        String lowerTitle = title.toLowerCase();
        String lowerQuery = fullQuery.toLowerCase();

        if (lowerTitle.contains(lowerQuery)) return true;

        List<String> titleTokens = tokenize(title, false);
        for (String qToken : queryTokens) {
            if (titleTokens.contains(qToken)) return true;
        }
        return false;
    }

    private List<Article> getDefaultArticles(int limit) {
        List<Article> results = new ArrayList<>();
        int count = 0;
        for (Article original : documents.values()) {
            if (count >= limit) break;
            String snippet = original.getText();
            if (snippet != null && snippet.length() > 220) {
                snippet = snippet.substring(0, 220).replaceAll("\\s+", " ").trim() + "...";
            }
            Article article = new Article(
                    original.getId(), original.getTitle(), original.getUrl(),
                    original.getCategory(), snippet, original.getWordCount()
            );
            article.setIsTitleMatch(false);
            article.setMatchType("CONTENT");
            results.add(article);
            count++;
        }
        return results;
    }

    public long getArticleCount() {
        return documents.size();
    }

    public int getVocabularySize() {
        return vocabulary.size();
    }

    public double getAvgDocLength() {
        return avgdl;
    }

    public int getIndexedDocumentCount() {
        return documents.size();
    }

    public Map<String, Object> getBM25Parameters() {
        Map<String, Object> params = new LinkedHashMap<>();
        params.put("k1", K1);
        params.put("b", B);
        params.put("titleWeight", TITLE_WEIGHT);
        params.put("categoryWeight", CATEGORY_WEIGHT);
        params.put("bodyWeight", BODY_WEIGHT);
        params.put("stemmer", "Porter Stemmer");
        params.put("specialTokensCount", SPECIAL_TOKENS.size());
        params.put("stopWordsCount", STOP_WORDS.size());
        return params;
    }

    public boolean testConnection() {
        String sql = "SELECT 1";
        try (Connection connection = databaseConfig.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet resultSet = statement.executeQuery()) {
            return resultSet.next();
        } catch (SQLException e) {
            System.err.println("Database connection test failed: " + e.getMessage());
            return false;
        }
    }

    private static class ScoredDoc {
        Long docId;
        double score;

        ScoredDoc(Long docId, double score) {
            this.docId = docId;
            this.score = score;
        }
    }
}
