package com.example.backend.controller;

import com.example.backend.service.AiService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * REST Controller exposing Google-style AI Overview and AI Mode endpoints.
 */
@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = "*")
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    /**
     * GET /api/ai/overview?q=machine+learning&category=all
     * Generates a Google-style AI Overview with summary, key points, citations, and follow-ups.
     */
    @GetMapping("/overview")
    public ResponseEntity<Map<String, Object>> getAiOverview(
            @RequestParam("q") String query,
            @RequestParam(value = "category", required = false, defaultValue = "all") String category) {
        return ResponseEntity.ok(aiService.generateOverview(query, category));
    }

    /**
     * POST /api/ai/overview
     * Same as GET but accepts JSON body.
     */
    @PostMapping("/overview")
    public ResponseEntity<Map<String, Object>> postAiOverview(@RequestBody Map<String, String> payload) {
        String query = payload.getOrDefault("query", payload.get("q"));
        String category = payload.getOrDefault("category", "all");
        return ResponseEntity.ok(aiService.generateOverview(query, category));
    }

    /**
     * POST /api/ai/followup
     * Answers interactive follow-up questions asked within the AI Overview.
     */
    @PostMapping("/followup")
    public ResponseEntity<Map<String, Object>> answerFollowUp(@RequestBody Map<String, String> payload) {
        String query = payload.getOrDefault("query", "");
        String context = payload.getOrDefault("context", "");
        String question = payload.getOrDefault("question", "");
        return ResponseEntity.ok(aiService.answerFollowUp(query, context, question));
    }

    /**
     * GET /api/ai/status
     * Returns whether an LLM API key has been configured in .env and the active provider.
     */
    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getAiStatus() {
        Map<String, String> keyInfo = aiService.resolveApiKey();
        Map<String, Object> status = new LinkedHashMap<>();
        boolean hasKey = keyInfo.containsKey("key") && !keyInfo.get("key").isEmpty();
        status.put("configured", hasKey);
        status.put("provider", hasKey ? keyInfo.get("provider") : "Grounded Engine");
        status.put("model", "Gemini 1.5 Flash / OpenAI compatible");
        status.put("message", hasKey
                ? "Live LLM API Key detected in .env"
                : "Using built-in Grounded Engine. Paste your GEMINI_API_KEY in .env to activate live generative LLM.");
        return ResponseEntity.ok(status);
    }
}

