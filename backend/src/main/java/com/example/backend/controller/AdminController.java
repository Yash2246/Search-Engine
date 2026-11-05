package com.example.backend.controller;

import com.example.backend.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Controller exposing Search Engine Manager Analytics and administrative control endpoints.
 */
@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "*")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    /**
     * GET /api/admin/overview
     * Returns high-level KPIs: total searches, latencies, zero hits, doc counts, vocabulary size.
     */
    @GetMapping("/overview")
    public ResponseEntity<Map<String, Object>> getOverviewStats() {
        return ResponseEntity.ok(adminService.getOverviewStats());
    }

    /**
     * GET /api/admin/queries/popular?limit=15
     * Returns most frequently searched queries with avg hit counts and latency.
     */
    @GetMapping("/queries/popular")
    public ResponseEntity<List<Map<String, Object>>> getPopularQueries(
            @RequestParam(defaultValue = "15") int limit) {
        return ResponseEntity.ok(adminService.getPopularQueries(limit));
    }

    /**
     * GET /api/admin/queries/zero-results?limit=15
     * Returns queries that returned 0 results to identify content gaps.
     */
    @GetMapping("/queries/zero-results")
    public ResponseEntity<List<Map<String, Object>>> getZeroResultQueries(
            @RequestParam(defaultValue = "15") int limit) {
        return ResponseEntity.ok(adminService.getZeroResultQueries(limit));
    }

    /**
     * GET /api/admin/queries/recent?limit=50
     * Returns recent search query audit stream.
     */
    @GetMapping("/queries/recent")
    public ResponseEntity<List<Map<String, Object>>> getRecentQueries(
            @RequestParam(defaultValue = "50") int limit) {
        return ResponseEntity.ok(adminService.getRecentQueries(limit));
    }

    /**
     * GET /api/admin/queries/categories
     * Returns distribution of search query traffic across category filters.
     */
    @GetMapping("/queries/categories")
    public ResponseEntity<List<Map<String, Object>>> getSearchCategoryDistribution() {
        return ResponseEntity.ok(adminService.getSearchCategoryFilterDistribution());
    }

    /**
     * GET /api/admin/corpus/categories
     * Returns detailed category distribution, word count statistics, and percentages.
     */
    @GetMapping("/corpus/categories")
    public ResponseEntity<List<Map<String, Object>>> getCategoryAnalytics() {
        return ResponseEntity.ok(adminService.getCategoryAnalytics());
    }

    /**
     * GET /api/admin/corpus/top-articles?limit=10
     * Returns the longest/richest articles in the corpus.
     */
    @GetMapping("/corpus/top-articles")
    public ResponseEntity<List<Map<String, Object>>> getTopArticles(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(adminService.getTopArticles(limit));
    }

    /**
     * POST /api/admin/reindex
     * Rebuilds the in-memory BM25 index on demand.
     */
    @PostMapping("/reindex")
    public ResponseEntity<Map<String, Object>> reindexCorpus() {
        return ResponseEntity.ok(adminService.reindexCorpus());
    }

    /**
     * DELETE /api/admin/logs/clear
     * Clears all recorded search logs.
     */
    @DeleteMapping("/logs/clear")
    public ResponseEntity<Map<String, Object>> clearLogs() {
        return ResponseEntity.ok(adminService.clearLogs());
    }
}
