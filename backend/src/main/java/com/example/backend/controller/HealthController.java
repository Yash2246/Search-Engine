package com.example.backend.controller;

import com.example.backend.service.ArticleService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

/**
 * Health check controller to verify backend and database connection status.
 */
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class HealthController {

    private final ArticleService articleService;

    public HealthController(ArticleService articleService) {
        this.articleService = articleService;
    }

    /**
     * GET /api/health
     * Returns application and database connection status.
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> checkHealth() {
        Map<String, Object> response = new HashMap<>();
        response.put("status", "UP");
        response.put("backend", "Spring Boot is running");

        boolean dbConnected = articleService.testConnection();
        if (dbConnected) {
            response.put("database", "CONNECTED");
            return ResponseEntity.ok(response);
        } else {
            response.put("database", "DISCONNECTED");
            response.put("message", "Unable to connect to MySQL database. Please verify MySQL service is running.");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(response);
        }
    }
}
