package com.example.backend.controller;

import com.example.backend.model.SearchResponse;
import com.example.backend.service.AdminService;
import com.example.backend.service.ArticleService;
import com.example.backend.service.AuthService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

/**
 * Controller handling article endpoints: count and advanced BM25 search.
 */
@RestController
@RequestMapping("/api/articles")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class ArticleController {

    private final ArticleService articleService;
    private final AdminService adminService;
    private final AuthService authService;

    public ArticleController(ArticleService articleService, AdminService adminService, AuthService authService) {
        this.articleService = articleService;
        this.adminService = adminService;
        this.authService = authService;
    }

    /**
     * GET /api/articles/count
     * Returns the total count of articles in the indexed corpus.
     */
    @GetMapping("/count")
    public ResponseEntity<Map<String, Object>> getArticleCount() {
        Map<String, Object> response = new HashMap<>();
        try {
            long count = articleService.getArticleCount();
            response.put("count", count);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", "Error occurred while fetching article count");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    /**
     * GET /api/articles/search?q=java&category=...&page=1&pageSize=10
     * Performs multi-field Okapi BM25 ranking over the inverted index with stemming,
     * typo correction, highlighting, and category faceting.
     */
    @GetMapping("/search")
    public ResponseEntity<?> searchArticles(
            @RequestParam(value = "q", required = false, defaultValue = "") String query,
            @RequestParam(value = "category", required = false) String category,
            @RequestParam(value = "page", required = false, defaultValue = "1") int page,
            @RequestParam(value = "pageSize", required = false, defaultValue = "10") int pageSize,
            @CookieValue(value = AuthController.SESSION_COOKIE, required = false) String sessionToken,
            @CookieValue(value = AuthController.GUEST_SEARCH_COOKIE, required = false) String guestCountStr,
            HttpServletResponse httpResponse) {
        try {
            boolean isAuthenticated = authService.getSession(sessionToken) != null;
            if (!isAuthenticated && query != null && !query.trim().isEmpty()) {
                int guestCount = 0;
                try {
                    if (guestCountStr != null) {
                        guestCount = Integer.parseInt(guestCountStr);
                    }
                } catch (NumberFormatException ignored) {}

                if (page == 1 && guestCount >= 1) {
                    Map<String, Object> authRequired = new HashMap<>();
                    authRequired.put("requiresAuth", true);
                    authRequired.put("error", "Sign in required for a second search.");
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(authRequired);
                }

                if (page == 1) {
                    ResponseCookie guestCookie = ResponseCookie.from(AuthController.GUEST_SEARCH_COOKIE, String.valueOf(guestCount + 1))
                            .httpOnly(true)
                            .path("/")
                            .maxAge(24 * 60 * 60)
                            .sameSite("Lax")
                            .build();
                    httpResponse.addHeader(HttpHeaders.SET_COOKIE, guestCookie.toString());
                }
            }

            SearchResponse response = articleService.searchArticles(query, category, page, pageSize);
            if (query != null && !query.trim().isEmpty()) {
                adminService.logSearch(query, category, response.getTotalHits(), response.getTookMs(), response.getDidYouMean());
            }
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Error occurred while searching articles: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(error);
        }
    }
}
