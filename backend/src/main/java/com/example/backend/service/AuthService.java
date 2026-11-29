package com.example.backend.service;

import com.example.backend.config.DatabaseConfig;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.*;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Service handling user authentication, password hashing, MySQL persistence,
 * and cookie-backed in-memory session management.
 */
@Service
public class AuthService {

    public record UserSession(Long id, String name, String email, String role) {}

    private final DatabaseConfig databaseConfig;
    private final Map<String, UserSession> sessions = new ConcurrentHashMap<>();

    public AuthService(DatabaseConfig databaseConfig) {
        this.databaseConfig = databaseConfig;
    }

    @PostConstruct
    public void init() {
        createUsersTableIfNotExists();
        seedDefaultAdmin();
    }

    private void createUsersTableIfNotExists() {
        String sql = "CREATE TABLE IF NOT EXISTS users (" +
                "id BIGINT AUTO_INCREMENT PRIMARY KEY, " +
                "name VARCHAR(120) NOT NULL, " +
                "email VARCHAR(190) NOT NULL UNIQUE, " +
                "password_hash VARCHAR(255) NOT NULL, " +
                "role VARCHAR(32) NOT NULL DEFAULT 'USER', " +
                "created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP" +
                ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;";

        try (Connection conn = databaseConfig.getConnection();
             Statement stmt = conn.createStatement()) {
            stmt.execute(sql);
        } catch (SQLException e) {
            System.err.println("Notice: Could not auto-create users table: " + e.getMessage());
        }
    }

    private void seedDefaultAdmin() {
        String checkSql = "SELECT id FROM users WHERE email = ?";
        String insertSql = "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)";
        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement checkPs = conn.prepareStatement(checkSql)) {
            checkPs.setString(1, "admin@nexus.ai");
            try (ResultSet rs = checkPs.executeQuery()) {
                if (!rs.next()) {
                    try (PreparedStatement insertPs = conn.prepareStatement(insertSql)) {
                        insertPs.setString(1, "Nexus Admin");
                        insertPs.setString(2, "admin@nexus.ai");
                        insertPs.setString(3, hashPassword("admin123"));
                        insertPs.setString(4, "ADMIN");
                        insertPs.executeUpdate();
                    }
                }
            }
        } catch (SQLException e) {
            System.err.println("Notice: Could not seed default admin user: " + e.getMessage());
        }
    }

    public String createSession(UserSession user) {
        String token = UUID.randomUUID().toString();
        sessions.put(token, user);
        return token;
    }

    public UserSession getSession(String token) {
        if (token == null || token.trim().isEmpty()) {
            return null;
        }
        return sessions.get(token.trim());
    }

    public void invalidateSession(String token) {
        if (token != null && !token.trim().isEmpty()) {
            sessions.remove(token.trim());
        }
    }

    public boolean isAdmin(String token) {
        UserSession session = getSession(token);
        return session != null && "ADMIN".equalsIgnoreCase(session.role());
    }

    public UserSession signup(String name, String email, String password) throws IllegalArgumentException, SQLException {
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();
        String cleanName = (name == null || name.trim().isEmpty())
                ? (cleanEmail.contains("@") ? cleanEmail.substring(0, cleanEmail.indexOf('@')) : "Nexus Explorer")
                : name.trim();

        if (cleanEmail.isEmpty() || !cleanEmail.contains("@")) {
            throw new IllegalArgumentException("Please enter a valid email address.");
        }
        if (password == null || password.length() < 4) {
            throw new IllegalArgumentException("Password must be at least 4 characters.");
        }

        String checkSql = "SELECT id FROM users WHERE email = ?";
        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement checkPs = conn.prepareStatement(checkSql)) {
            checkPs.setString(1, cleanEmail);
            try (ResultSet rs = checkPs.executeQuery()) {
                if (rs.next()) {
                    throw new IllegalArgumentException("An account with this email already exists.");
                }
            }
        }

        String insertSql = "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'USER')";
        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(insertSql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, cleanName);
            ps.setString(2, cleanEmail);
            ps.setString(3, hashPassword(password));
            ps.executeUpdate();

            try (ResultSet keys = ps.getGeneratedKeys()) {
                long id = keys.next() ? keys.getLong(1) : 0L;
                return new UserSession(id, cleanName, cleanEmail, "USER");
            }
        }
    }

    public UserSession login(String email, String password) throws IllegalArgumentException, SQLException {
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();
        if (cleanEmail.isEmpty() || password == null || password.isEmpty()) {
            throw new IllegalArgumentException("Email and password are required.");
        }

        String sql = "SELECT id, name, email, password_hash, role FROM users WHERE email = ?";
        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, cleanEmail);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new IllegalArgumentException("Invalid email or password.");
                }
                String storedHash = rs.getString("password_hash");
                if (!storedHash.equals(hashPassword(password))) {
                    throw new IllegalArgumentException("Invalid email or password.");
                }
                return new UserSession(
                        rs.getLong("id"),
                        rs.getString("name"),
                        rs.getString("email"),
                        rs.getString("role")
                );
            }
        }
    }

    private String hashPassword(String rawPassword) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] encoded = digest.digest(("nexus-salt:" + rawPassword).getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : encoded) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 not available", e);
        }
    }
}

