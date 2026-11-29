package com.example.backend.controller;

import com.example.backend.service.AdminService;
import com.example.backend.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Controller exposing Search Engine Manager Analytics and administrative control endpoints.
 * Protected by cookie-based ADMIN role verification.
 */
@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class AdminController {

    private final AdminService adminService;
    private final AuthService authService;

    public AdminController(AdminService adminService, AuthService authService) {
        this.adminService = adminService;
        this.authService = authService;
    }

    private ResponseEntity<?> forbiddenResponse() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("error", "Admin access required to view statistics."));
    }

    /**
     * GET /api/admin/overview
     * Returns high-level KPIs: total searches, latencies, zero hits, doc counts, vocabulary size.
     */
    @GetMapping("/overview")
    public ResponseEntity<?> getOverviewStats(
            @CookieValue(value = AuthController.SESSION_COOKIE, required = false) String sessionToken) {
        if (!authService.isAdmin(sessionToken)) return forbiddenResponse();
        return ResponseEntity.ok(adminService.getOverviewStats());
    }

    /**
     * GET /api/admin/queries/popular?limit=15
     * Returns most frequently searched queries with avg hit counts and latency.
     */
    @GetMapping("/queries/popular")
    public ResponseEntity<?> getPopularQueries(
            @RequestParam(defaultValue = "15") int limit,
            @CookieValue(value = AuthController.SESSION_COOKIE, required = false) String sessionToken) {
        if (!authService.isAdmin(sessionToken)) return forbiddenResponse();
        return ResponseEntity.ok(adminService.getPopularQueries(limit));
    }

    /**
     * GET /api/admin/queries/zero-results?limit=15
     * Returns queries that returned 0 results to identify content gaps.
     */
    @GetMapping("/queries/zero-results")
    public ResponseEntity<?> getZeroResultQueries(
            @RequestParam(defaultValue = "15") int limit,
            @CookieValue(value = AuthController.SESSION_COOKIE, required = false) String sessionToken) {
        if (!authService.isAdmin(sessionToken)) return forbiddenResponse();
        return ResponseEntity.ok(adminService.getZeroResultQueries(limit));
    }

    /**
     * GET /api/admin/queries/recent?limit=50
     * Returns recent search query audit stream.
     */
    @GetMapping("/queries/recent")
    public ResponseEntity<?> getRecentQueries(
            @RequestParam(defaultValue = "50") int limit,
            @CookieValue(value = AuthController.SESSION_COOKIE, required = false) String sessionToken) {
        if (!authService.isAdmin(sessionToken)) return forbiddenResponse();
        return ResponseEntity.ok(adminService.getRecentQueries(limit));
    }

    /**
     * GET /api/admin/queries/categories
     * Returns distribution of search query traffic across category filters.
     */
    @GetMapping("/queries/categories")
    public ResponseEntity<?> getSearchCategoryDistribution(
            @CookieValue(value = AuthController.SESSION_COOKIE, required = false) String sessionToken) {
        if (!authService.isAdmin(sessionToken)) return forbiddenResponse();
        return ResponseEntity.ok(adminService.getSearchCategoryFilterDistribution());
    }

    /**
     * GET /api/admin/corpus/categories
     * Returns detailed category distribution, word count statistics, and percentages.
     */
    @GetMapping("/corpus/categories")
    public ResponseEntity<?> getCategoryAnalytics(
            @CookieValue(value = AuthController.SESSION_COOKIE, required = false) String sessionToken) {
        if (!authService.isAdmin(sessionToken)) return forbiddenResponse();
        return ResponseEntity.ok(adminService.getCategoryAnalytics());
    }

    /**
     * GET /api/admin/corpus/top-articles?limit=10
     * Returns the longest/richest articles in the corpus.
     */
    @GetMapping("/corpus/top-articles")
    public ResponseEntity<?> getTopArticles(
            @RequestParam(defaultValue = "10") int limit,
            @CookieValue(value = AuthController.SESSION_COOKIE, required = false) String sessionToken) {
        if (!authService.isAdmin(sessionToken)) return forbiddenResponse();
        return ResponseEntity.ok(adminService.getTopArticles(limit));
    }

    /**
     * POST /api/admin/reindex
     * Rebuilds the in-memory BM25 index on demand.
     */
    @PostMapping("/reindex")
    public ResponseEntity<?> reindexCorpus(
            @CookieValue(value = AuthController.SESSION_COOKIE, required = false) String sessionToken) {
        if (!authService.isAdmin(sessionToken)) return forbiddenResponse();
        return ResponseEntity.ok(adminService.reindexCorpus());
    }

    /**
     * DELETE /api/admin/logs/clear
     * Clears all recorded search logs.
     */
    @DeleteMapping("/logs/clear")
    public ResponseEntity<?> clearLogs(
            @CookieValue(value = AuthController.SESSION_COOKIE, required = false) String sessionToken) {
        if (!authService.isAdmin(sessionToken)) return forbiddenResponse();
        return ResponseEntity.ok(adminService.clearLogs());
    }
}
