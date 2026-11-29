package com.example.backend.controller;

import com.example.backend.service.AuthService;
import com.example.backend.service.AuthService.UserSession;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Controller for cookie-backed authentication and user session management.
 * Stores secure session token in an HttpOnly Spring Boot cookie (`nexus_session`)
 * and lightweight user metadata in `nexus_user_prefs`.
 */
@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class AuthController {

    public static final String SESSION_COOKIE = "nexus_session";
    public static final String USER_PREFS_COOKIE = "nexus_user_prefs";
    public static final String GUEST_SEARCH_COOKIE = "nexus_guest_searches";

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/signup")
    public ResponseEntity<Map<String, Object>> signup(
            @RequestBody Map<String, String> payload,
            HttpServletResponse response) {
        try {
            UserSession user = authService.signup(
                    payload.get("name"),
                    payload.get("email"),
                    payload.get("password")
            );
            String token = authService.createSession(user);
            writeAuthCookies(response, token, user);
            return ResponseEntity.ok(Map.of("user", toUserMap(user)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Signup failed: " + e.getMessage()));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(
            @RequestBody Map<String, String> payload,
            HttpServletResponse response) {
        try {
            UserSession user = authService.login(
                    payload.get("email"),
                    payload.get("password")
            );
            String token = authService.createSession(user);
            writeAuthCookies(response, token, user);
            return ResponseEntity.ok(Map.of("user", toUserMap(user)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Login failed: " + e.getMessage()));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(
            @CookieValue(value = SESSION_COOKIE, required = false) String sessionToken,
            HttpServletResponse response) {
        authService.invalidateSession(sessionToken);
        clearCookie(response, SESSION_COOKIE, true);
        clearCookie(response, USER_PREFS_COOKIE, false);
        return ResponseEntity.ok(Map.of("message", "Signed out successfully"));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(
            @CookieValue(value = SESSION_COOKIE, required = false) String sessionToken,
            @CookieValue(value = GUEST_SEARCH_COOKIE, required = false) String guestSearchCountStr) {
        UserSession user = authService.getSession(sessionToken);
        int guestCount = 0;
        try {
            if (guestSearchCountStr != null) {
                guestCount = Integer.parseInt(guestSearchCountStr);
            }
        } catch (NumberFormatException ignored) {}

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("authenticated", user != null);
        body.put("user", user != null ? toUserMap(user) : null);
        body.put("guestSearchCount", guestCount);
        return ResponseEntity.ok(body);
    }

    private void writeAuthCookies(HttpServletResponse response, String token, UserSession user) {
        ResponseCookie sessionCookie = ResponseCookie.from(SESSION_COOKIE, token)
                .httpOnly(true)
                .path("/")
                .maxAge(7 * 24 * 60 * 60)
                .sameSite("Lax")
                .build();

        String prefsValue = URLEncoder.encode(user.role() + ":" + user.name(), StandardCharsets.UTF_8);
        ResponseCookie prefsCookie = ResponseCookie.from(USER_PREFS_COOKIE, prefsValue)
                .httpOnly(false)
                .path("/")
                .maxAge(7 * 24 * 60 * 60)
                .sameSite("Lax")
                .build();

        ResponseCookie resetGuestCookie = ResponseCookie.from(GUEST_SEARCH_COOKIE, "0")
                .httpOnly(true)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, sessionCookie.toString());
        response.addHeader(HttpHeaders.SET_COOKIE, prefsCookie.toString());
        response.addHeader(HttpHeaders.SET_COOKIE, resetGuestCookie.toString());
    }

    private void clearCookie(HttpServletResponse response, String name, boolean httpOnly) {
        ResponseCookie cookie = ResponseCookie.from(name, "")
                .httpOnly(httpOnly)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private Map<String, Object> toUserMap(UserSession user) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", user.id());
        map.put("name", user.name());
        map.put("email", user.email());
        map.put("role", user.role());
        return map;
    }
}

