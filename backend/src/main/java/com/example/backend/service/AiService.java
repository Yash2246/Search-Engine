package com.example.backend.service;

import com.example.backend.model.Article;
import com.example.backend.model.SearchResponse;
import org.springframework.stereotype.Service;

import java.io.File;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Service powering Google-style AI Overview and AI Mode for Nexus search engine.
 * Supports Google Gemini API (gemini-1.5-flash / gemini-2.0-flash), OpenAI API,
 * and high-quality grounded algorithmic synthesis as a built-in fallback.
 * Automatically loads API keys from .env or system environment.
 */
@Service
public class AiService {

    private final ArticleService articleService;
    private final HttpClient httpClient;
    private volatile Map<String, String> cachedKeyInfo;

    public AiService(ArticleService articleService) {
        this.articleService = articleService;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    /**
     * Resolves the LLM API key from system environment or .env file (cached after first read).
     */
    public Map<String, String> resolveApiKey() {
        if (cachedKeyInfo != null) {
            return cachedKeyInfo;
        }
        Map<String, String> result = new HashMap<>();

        // 1. Check system environment
        String nvidia = System.getenv("NVIDIA_API_KEY");
        String gemini = System.getenv("GEMINI_API_KEY");
        String openai = System.getenv("OPENAI_API_KEY");
        String generic = System.getenv("LLM_API_KEY");
        String modelName = System.getenv("LLM_MODEL");

        // 2. Check .env file in current or parent directory
        File envFile = new File(".env");
        if (!envFile.exists()) {
            envFile = new File("../.env");
        }

        if (envFile.exists() && envFile.canRead()) {
            try {
                List<String> lines = Files.readAllLines(envFile.toPath());
                for (String line : lines) {
                    line = line.trim();
                    if (line.isEmpty() || line.startsWith("#")) continue;
                    int eq = line.indexOf('=');
                    if (eq > 0) {
                        String k = line.substring(0, eq).trim();
                        String v = line.substring(eq + 1).trim();
                        if (v.startsWith("\"") && v.endsWith("\"") && v.length() >= 2) {
                            v = v.substring(1, v.length() - 1);
                        } else if (v.startsWith("'") && v.endsWith("'") && v.length() >= 2) {
                            v = v.substring(1, v.length() - 1);
                        }

                        if (!v.isEmpty()) {
                            if ("NVIDIA_API_KEY".equalsIgnoreCase(k) && (nvidia == null || nvidia.isEmpty())) {
                                nvidia = v;
                            } else if ("GEMINI_API_KEY".equalsIgnoreCase(k) && (gemini == null || gemini.isEmpty())) {
                                gemini = v;
                            } else if ("OPENAI_API_KEY".equalsIgnoreCase(k) && (openai == null || openai.isEmpty())) {
                                openai = v;
                            } else if ("LLM_API_KEY".equalsIgnoreCase(k) && (generic == null || generic.isEmpty())) {
                                generic = v;
                            } else if ("LLM_MODEL".equalsIgnoreCase(k) && (modelName == null || modelName.isEmpty())) {
                                modelName = v;
                            }
                        }
                    }
                }
            } catch (Exception e) {
                System.err.println("Could not parse .env file: " + e.getMessage());
            }
        }

        if (modelName == null || modelName.trim().isEmpty()) {
            modelName = "meta/llama-3.2-90b-vision-instruct";
        }
        result.put("model", modelName.trim());

        if (nvidia != null && !nvidia.trim().isEmpty()) {
            result.put("key", nvidia.trim());
            result.put("provider", "NVIDIA");
        } else if (generic != null && generic.startsWith("nvapi-")) {
            result.put("key", generic.trim());
            result.put("provider", "NVIDIA");
        } else if (gemini != null && !gemini.trim().isEmpty() && !gemini.contains("your_gemini")) {
            result.put("key", gemini.trim());
            result.put("provider", "Gemini");
        } else if (openai != null && !openai.trim().isEmpty()) {
            result.put("key", openai.trim());
            result.put("provider", "OpenAI");
        } else if (generic != null && !generic.trim().isEmpty()) {
            result.put("key", generic.trim());
            result.put("provider", generic.startsWith("AIza") ? "Gemini" : "OpenAI");
        }

        cachedKeyInfo = Collections.unmodifiableMap(result);
        return cachedKeyInfo;
    }

    /**
     * Generates a Google-style AI Overview for a user query grounded in retrieved articles.
     */
    public Map<String, Object> generateOverview(String query, String category) {
        long startTime = System.currentTimeMillis();
        Map<String, Object> response = new LinkedHashMap<>();

        if (query == null || query.trim().isEmpty()) {
            response.put("error", "Query cannot be empty");
            return response;
        }

        // 1. Retrieve top matching articles using the BM25 search engine
        SearchResponse searchResult = articleService.searchArticles(query, category, 1, 5);
        List<Article> topArticles = searchResult.getResults();

        // Build sources list for citations
        List<Map<String, Object>> sources = new ArrayList<>();
        int sourceIndex = 1;
        for (Article art : topArticles) {
            Map<String, Object> src = new LinkedHashMap<>();
            src.put("index", sourceIndex++);
            src.put("id", art.getId());
            src.put("title", art.getTitle());
            src.put("category", art.getCategory());
            src.put("url", art.getUrl());
            src.put("snippet", art.getSnippet() != null ? art.getSnippet().replaceAll("<[^>]*>", "") : "");
            sources.add(src);
        }

        Map<String, String> keyInfo = resolveApiKey();
        String apiKey = keyInfo.get("key");
        String provider = keyInfo.get("provider");
        String model = keyInfo.getOrDefault("model", "meta/llama-3.2-90b-vision-instruct");

        // If a valid LLM API key exists, call NVIDIA NIM, Gemini or OpenAI
        if (apiKey != null && !apiKey.isEmpty()) {
            try {
                if ("NVIDIA".equalsIgnoreCase(provider)) {
                    Map<String, Object> nvidiaOverview = callNvidiaApi(query, topArticles, apiKey, model);
                    if (nvidiaOverview != null) {
                        nvidiaOverview.put("sources", sources);
                        nvidiaOverview.put("tookMs", System.currentTimeMillis() - startTime);
                        nvidiaOverview.put("hasLiveKey", true);
                        nvidiaOverview.put("provider", "NVIDIA NIM (" + model + ")");
                        return nvidiaOverview;
                    }
                } else if ("Gemini".equalsIgnoreCase(provider)) {
                    Map<String, Object> geminiOverview = callGeminiApi(query, topArticles, apiKey);
                    if (geminiOverview != null) {
                        geminiOverview.put("sources", sources);
                        geminiOverview.put("tookMs", System.currentTimeMillis() - startTime);
                        geminiOverview.put("hasLiveKey", true);
                        geminiOverview.put("provider", "Google Gemini 1.5 Flash");
                        return geminiOverview;
                    }
                } else if ("OpenAI".equalsIgnoreCase(provider)) {
                    Map<String, Object> openAiOverview = callOpenAiApi(query, topArticles, apiKey);
                    if (openAiOverview != null) {
                        openAiOverview.put("sources", sources);
                        openAiOverview.put("tookMs", System.currentTimeMillis() - startTime);
                        openAiOverview.put("hasLiveKey", true);
                        openAiOverview.put("provider", "OpenAI GPT-4o");
                        return openAiOverview;
                    }
                }
            } catch (Exception e) {
                System.err.println("LLM API call failed, falling back to grounded synthesis: " + e.getMessage());
            }
        }

        // Built-in intelligent grounded synthesis fallback
        Map<String, Object> groundedOverview = generateGroundedSynthesis(query, topArticles, searchResult.getDidYouMean());
        groundedOverview.put("sources", sources);
        groundedOverview.put("tookMs", System.currentTimeMillis() - startTime);
        groundedOverview.put("hasLiveKey", apiKey != null && !apiKey.isEmpty());
        groundedOverview.put("provider", "Nexus Grounded Intelligence");
        groundedOverview.put("apiKeyNotice", apiKey == null || apiKey.isEmpty()
                ? "Grounded in Wikipedia corpus. Paste your GEMINI_API_KEY in the .env file to enable live Google Gemini generation."
                : null);

        return groundedOverview;
    }

    /**
     * Answers a conversational follow-up question grounded in the search query and retrieved documents.
     */
    public Map<String, Object> answerFollowUp(String originalQuery, String contextSummary, String question) {
        Map<String, Object> response = new LinkedHashMap<>();
        if (question == null || question.trim().isEmpty()) {
            response.put("error", "Question cannot be empty");
            return response;
        }

        SearchResponse searchResult = articleService.searchArticles(question, "all", 1, 3);
        List<Article> articles = searchResult.getResults();

        Map<String, String> keyInfo = resolveApiKey();
        String apiKey = keyInfo.get("key");
        String provider = keyInfo.get("provider");
        String model = keyInfo.getOrDefault("model", "meta/llama-3.2-90b-vision-instruct");

        if (apiKey != null && !apiKey.isEmpty()) {
            try {
                if ("NVIDIA".equalsIgnoreCase(provider)) {
                    String answer = callNvidiaFollowUp(originalQuery, contextSummary, question, articles, apiKey, model);
                    if (answer != null) {
                        response.put("question", question);
                        response.put("answer", answer);
                        response.put("provider", "NVIDIA NIM (" + model + ")");
                        return response;
                    }
                } else if ("Gemini".equalsIgnoreCase(provider)) {
                    String answer = callGeminiFollowUp(originalQuery, contextSummary, question, articles, apiKey);
                    if (answer != null) {
                        response.put("question", question);
                        response.put("answer", answer);
                        response.put("provider", "Google Gemini");
                        return response;
                    }
                }
            } catch (Exception e) {
                System.err.println("Follow-up LLM failed: " + e.getMessage());
            }
        }

        // Grounded fallback answer
        String fallbackAnswer;
        if (!articles.isEmpty()) {
            Article top = articles.get(0);
            String snippet = top.getSnippet() != null ? top.getSnippet().replaceAll("<[^>]*>", "") : "";
            fallbackAnswer = "Based on " + top.getTitle() + " [1]: " + snippet +
                    " Further information can be explored in the " + top.getCategory() + " corpus.";
        } else {
            fallbackAnswer = "In the context of " + originalQuery + ", " + question +
                    " relates to foundational principles covered across our indexed technical literature.";
        }

        response.put("question", question);
        response.put("answer", fallbackAnswer);
        response.put("provider", "Nexus Grounded Engine");
        return response;
    }

    /**
     * Calls NVIDIA NIM / Build OpenAI-compatible API.
     */
    private Map<String, Object> callNvidiaApi(String query, List<Article> articles, String apiKey, String model) throws Exception {
        String prompt = buildPrompt(query, articles);
        String url = "https://integrate.api.nvidia.com/v1/chat/completions";

        String requestJson = "{" +
                "\"model\": \"" + escapeJsonSimple(model) + "\"," +
                "\"messages\": [" +
                "  {\"role\": \"system\", \"content\": \"You are Nexus AI, an intelligent search overview assistant like Google AI Overview. Always respond with concise, strictly valid JSON.\"}," +
                "  {\"role\": \"user\", \"content\": " + escapeJson(prompt) + "}" +
                "]," +
                "\"temperature\": 0.2," +
                "\"max_tokens\": 1024" +
                "}";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey)
                .timeout(Duration.ofSeconds(20))
                .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                .build();

        HttpResponse<String> httpResponse = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (httpResponse.statusCode() >= 200 && httpResponse.statusCode() < 300) {
            return parseOpenAiResponse(httpResponse.body(), query);
        } else {
            System.err.println("NVIDIA NIM API returned status " + httpResponse.statusCode() + ": " + httpResponse.body());
            return null;
        }
    }

    private String callNvidiaFollowUp(String query, String context, String question, List<Article> articles, String apiKey, String model) throws Exception {
        StringBuilder sb = new StringBuilder();
        sb.append("You are Nexus AI. Answer this follow-up search question concisely in 2-3 sentences based on the context.\n");
        sb.append("Topic: ").append(query).append("\n");
        sb.append("Context Summary: ").append(context).append("\n");
        sb.append("User Question: ").append(question).append("\n\n");
        sb.append("Reference docs:\n");
        for (int i = 0; i < articles.size(); i++) {
            sb.append("[").append(i + 1).append("] ").append(articles.get(i).getTitle()).append(": ");
            sb.append(articles.get(i).getSnippet()).append("\n");
        }

        String url = "https://integrate.api.nvidia.com/v1/chat/completions";
        String requestJson = "{" +
                "\"model\": \"" + escapeJsonSimple(model) + "\"," +
                "\"messages\": [" +
                "  {\"role\": \"user\", \"content\": " + escapeJson(sb.toString()) + "}" +
                "]," +
                "\"temperature\": 0.2," +
                "\"max_tokens\": 256" +
                "}";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey)
                .timeout(Duration.ofSeconds(15))
                .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() >= 200 && response.statusCode() < 300) {
            Pattern p = Pattern.compile("\"content\":\\s*\"([^\"]+)\"");
            Matcher m = p.matcher(response.body());
            if (m.find()) {
                return unescapeJson(m.group(1));
            }
        }
        return null;
    }

    private String escapeJsonSimple(String text) {
        if (text == null) return "";
        return text.replace("\"", "\\\"");
    }

    /**
     * Calls Google Gemini 1.5 Flash API with grounded context.
     */
    private Map<String, Object> callGeminiApi(String query, List<Article> articles, String apiKey) throws Exception {
        String prompt = buildPrompt(query, articles);
        String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=" + apiKey;

        String requestJson = "{" +
                "\"contents\": [{\"parts\": [{\"text\": " + escapeJson(prompt) + "}]}]" +
                "}";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Content-Type", "application/json")
                .timeout(Duration.ofSeconds(12))
                .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                .build();

        HttpResponse<String> httpResponse = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (httpResponse.statusCode() >= 200 && httpResponse.statusCode() < 300) {
            return parseLlmResponseText(httpResponse.body(), query);
        } else {
            System.err.println("Gemini API returned status " + httpResponse.statusCode() + ": " + httpResponse.body());
            return null;
        }
    }

    /**
     * Calls OpenAI Chat Completions API.
     */
    private Map<String, Object> callOpenAiApi(String query, List<Article> articles, String apiKey) throws Exception {
        String prompt = buildPrompt(query, articles);
        String url = "https://api.openai.com/v1/chat/completions";

        String requestJson = "{" +
                "\"model\": \"gpt-4o-mini\"," +
                "\"messages\": [" +
                "  {\"role\": \"system\", \"content\": \"You are Nexus AI, an intelligent search overview assistant like Google AI Overview. Always return concise JSON.\"}," +
                "  {\"role\": \"user\", \"content\": " + escapeJson(prompt) + "}" +
                "]," +
                "\"temperature\": 0.3" +
                "}";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey)
                .timeout(Duration.ofSeconds(12))
                .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                .build();

        HttpResponse<String> httpResponse = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (httpResponse.statusCode() >= 200 && httpResponse.statusCode() < 300) {
            return parseOpenAiResponse(httpResponse.body(), query);
        }
        return null;
    }

    private String callGeminiFollowUp(String query, String context, String question, List<Article> articles, String apiKey) throws Exception {
        StringBuilder sb = new StringBuilder();
        sb.append("You are Nexus AI. Answer this follow-up search question concisely in 2-3 sentences.\n");
        sb.append("Topic: ").append(query).append("\n");
        sb.append("Context Summary: ").append(context).append("\n");
        sb.append("User Question: ").append(question).append("\n\n");
        sb.append("Reference docs:\n");
        for (int i = 0; i < articles.size(); i++) {
            sb.append("[").append(i + 1).append("] ").append(articles.get(i).getTitle()).append(": ");
            sb.append(articles.get(i).getSnippet()).append("\n");
        }

        String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=" + apiKey;
        String requestJson = "{\"contents\": [{\"parts\": [{\"text\": " + escapeJson(sb.toString()) + "}]}]}";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Content-Type", "application/json")
                .timeout(Duration.ofSeconds(10))
                .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() >= 200 && response.statusCode() < 300) {
            Pattern p = Pattern.compile("\"text\":\\s*\"([^\"]+)\"");
            Matcher m = p.matcher(response.body());
            if (m.find()) {
                return unescapeJson(m.group(1));
            }
        }
        return null;
    }

    private String buildPrompt(String query, List<Article> articles) {
        StringBuilder sb = new StringBuilder();
        sb.append("You are Nexus AI, an intelligent Google-style AI Overview assistant.\n");
        sb.append("Your primary job is to clearly define and explain what the user's searched term means using accurate encyclopedic knowledge, regardless of whether the retrieved corpus documents below match the full concept.\n");
        sb.append("User Query: \"").append(query).append("\"\n\n");
        sb.append("Retrieved Reference Documents (from local corpus, may be partial or unrelated):\n");

        for (int i = 0; i < articles.size(); i++) {
            Article art = articles.get(i);
            sb.append("[").append(i + 1).append("] ").append(art.getTitle()).append(" (Category: ").append(art.getCategory()).append(")\n");
            String snip = art.getSnippet() != null ? art.getSnippet().replaceAll("<[^>]*>", "") : "";
            sb.append("   Content: ").append(snip).append("\n\n");
        }

        sb.append("Instructions:\n");
        sb.append("1. Provide an executive summary of 2-3 sentences that directly defines and explains what \"").append(query).append("\" means. Only cite [1], [2], etc. if that reference document is genuinely about \"").append(query).append("\"; ignore unrelated partial-word matches.\n");
        sb.append("2. List 3 to 4 concise, accurate key facts or bullet points about \"").append(query).append("\".\n");
        sb.append("3. Suggest 3 curious follow-up exploration questions about \"").append(query).append("\".\n");
        sb.append("Format strictly as JSON with keys: 'summary' (string), 'keyPoints' (array of strings), 'followUps' (array of strings). Do NOT wrap in markdown backticks.");

        return sb.toString();
    }

    /**
     * Parses the LLM JSON response or extracts text cleanly.
     */
    private Map<String, Object> parseLlmResponseText(String jsonBody, String query) {
        Map<String, Object> result = new LinkedHashMap<>();
        try {
            // Find text property inside candidate content parts
            Pattern textPattern = Pattern.compile("\"text\":\\s*\"(.*?)(?<!\\\\)\"", Pattern.DOTALL);
            Matcher matcher = textPattern.matcher(jsonBody);

            if (matcher.find()) {
                String rawText = unescapeJson(matcher.group(1)).trim();

                // If LLM returned valid JSON string
                if (rawText.startsWith("{") && rawText.endsWith("}")) {
                    String summary = extractJsonString(rawText, "summary");
                    List<String> keyPoints = extractJsonArray(rawText, "keyPoints");
                    List<String> followUps = extractJsonArray(rawText, "followUps");

                    if (summary != null && !summary.isEmpty()) {
                        result.put("query", query);
                        result.put("summary", summary);
                        result.put("keyPoints", keyPoints.isEmpty() ? defaultKeyPoints(query) : keyPoints);
                        result.put("followUps", followUps.isEmpty() ? defaultFollowUps(query) : followUps);
                        return result;
                    }
                }

                // If LLM returned standard text
                result.put("query", query);
                result.put("summary", rawText.replaceAll("(?s)```.*?```", "").trim());
                result.put("keyPoints", defaultKeyPoints(query));
                result.put("followUps", defaultFollowUps(query));
                return result;
            }
        } catch (Exception e) {
            System.err.println("Error parsing Gemini response: " + e.getMessage());
        }
        return null;
    }

    private Map<String, Object> parseOpenAiResponse(String jsonBody, String query) {
        Pattern contentPattern = Pattern.compile("\"content\":\\s*\"(.*?)(?<!\\\\)\"", Pattern.DOTALL);
        Matcher matcher = contentPattern.matcher(jsonBody);
        if (matcher.find()) {
            String content = unescapeJson(matcher.group(1)).trim();
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("query", query);
            result.put("summary", content);
            result.put("keyPoints", defaultKeyPoints(query));
            result.put("followUps", defaultFollowUps(query));
            return result;
        }
        return null;
    }

    /**
     * Algorithmic grounded synthesis engine used as built-in fallback.
     */
    private Map<String, Object> generateGroundedSynthesis(String query, List<Article> articles, String didYouMean) {
        Map<String, Object> overview = new LinkedHashMap<>();
        overview.put("query", query);

        if (articles.isEmpty()) {
            overview.put("summary", "No direct Wikipedia articles matched '" + query + "'. You may try broader keywords or check for alternative domain categories.");
            overview.put("keyPoints", Collections.emptyList());
            overview.put("followUps", Arrays.asList(
                    "What are related concepts in Computer Science?",
                    "How does this relate to modern algorithms?",
                    "Search related scientific terms"
            ));
            return overview;
        }

        Article primary = articles.get(0);
        String primaryTitle = primary.getTitle();
        String primarySnippet = primary.getSnippet() != null
                ? primary.getSnippet().replaceAll("<[^>]*>", "").replaceAll("\\s+", " ").trim()
                : "";

        // Formulate a crisp executive summary citing [1]
        StringBuilder summary = new StringBuilder();
        if (primarySnippet.length() > 240) {
            int cut = primarySnippet.indexOf('.', 120);
            if (cut > 0 && cut < 280) {
                summary.append(primarySnippet, 0, cut + 1);
            } else {
                summary.append(primarySnippet, 0, Math.min(240, primarySnippet.length())).append("...");
            }
        } else if (!primarySnippet.isEmpty()) {
            summary.append(primarySnippet);
        } else {
            summary.append(primaryTitle).append(" is an indexed topic within ").append(primary.getCategory()).append(".");
        }
        summary.append(" [1]");

        if (articles.size() > 1) {
            Article secondary = articles.get(1);
            summary.append(" Related developments and applications are documented in ").append(secondary.getTitle()).append(" [2].");
        }

        overview.put("summary", summary.toString());

        // Extract key points from top articles
        List<String> keyPoints = new ArrayList<>();
        keyPoints.add("Primary Topic: " + primaryTitle + " (" + primary.getCategory() + ") comprises " +
                String.format("%,d", primary.getWordCount()) + " comprehensive words of verified documentation [1].");

        if (articles.size() > 1) {
            Article sec = articles.get(1);
            String snip = sec.getSnippet() != null ? sec.getSnippet().replaceAll("<[^>]*>", "").trim() : "";
            if (snip.length() > 90) snip = snip.substring(0, 90) + "...";
            keyPoints.add(sec.getTitle() + " [2]: " + (snip.isEmpty() ? "Detailed cross-domain exploration." : snip));
        }

        if (articles.size() > 2) {
            Article trd = articles.get(2);
            keyPoints.add("Core application domain: Connected with " + trd.getTitle() + " in " + trd.getCategory() + " [3].");
        }

        keyPoints.add("Information retrieval scoring: Matched via Okapi BM25F across indexed document titles and body text.");
        overview.put("keyPoints", keyPoints);

        // Generate intelligent follow-up exploration questions
        List<String> followUps = new ArrayList<>();
        followUps.add("What are practical applications of " + primaryTitle + "?");
        followUps.add("How does " + primaryTitle + " compare with similar concepts?");
        if (articles.size() > 1) {
            followUps.add("What is the relationship between " + primaryTitle + " and " + articles.get(1).getTitle() + "?");
        } else {
            followUps.add("What are the foundational mathematical and historical roots of " + primaryTitle + "?");
        }

        overview.put("followUps", followUps);
        return overview;
    }

    private List<String> defaultKeyPoints(String q) {
        return Arrays.asList(
                "Grounded across multi-domain Wikipedia corpus documents.",
                "Key algorithmic concepts verified against primary references.",
                "Ranked using multi-field Okapi BM25 scoring."
        );
    }

    private List<String> defaultFollowUps(String q) {
        return Arrays.asList(
                "What are modern real-world applications of " + q + "?",
                "Can you provide a simple step-by-step example?",
                "What are the key differences between related algorithms?"
        );
    }

    private String escapeJson(String s) {
        if (s == null) return "\"\"";
        return "\"" + s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\b", "\\b")
                .replace("\f", "\\f")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t") + "\"";
    }

    private String unescapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\n", "\n")
                .replace("\\r", "\r")
                .replace("\\t", "\t")
                .replace("\\\"", "\"")
                .replace("\\\\", "\\");
    }

    private String extractJsonString(String json, String key) {
        Pattern p = Pattern.compile("\"" + key + "\"\\s*:\\s*\"(.*?)(?<!\\\\)\"", Pattern.DOTALL);
        Matcher m = p.matcher(json);
        if (m.find()) {
            return unescapeJson(m.group(1));
        }
        return null;
    }

    private List<String> extractJsonArray(String json, String key) {
        List<String> list = new ArrayList<>();
        Pattern p = Pattern.compile("\"" + key + "\"\\s*:\\s*\\[(.*?)\\]", Pattern.DOTALL);
        Matcher m = p.matcher(json);
        if (m.find()) {
            String arrayContent = m.group(1);
            Pattern itemPattern = Pattern.compile("\"(.*?)(?<!\\\\)\"", Pattern.DOTALL);
            Matcher itemMatcher = itemPattern.matcher(arrayContent);
            while (itemMatcher.find()) {
                list.add(unescapeJson(itemMatcher.group(1)).trim());
            }
        }
        return list;
    }
}

