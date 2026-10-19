package com.example.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * Simple Database Configuration class.
 * Uses standard JDBC DriverManager to establish a connection to MySQL.
 */
@Component
public class DatabaseConfig {

    @Value("${db.url}")
    private String url;

    @Value("${db.user}")
    private String user;

    @Value("${db.password}")
    private String password;

    /**
     * Opens and returns a new JDBC database connection.
     * The caller is responsible for closing the connection (e.g., using try-with-resources).
     */
    public Connection getConnection() throws SQLException {
        return DriverManager.getConnection(url, user, password);
    }
}
