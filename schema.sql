-- =======================================================
-- Mini Search Engine: MySQL Database Schema
-- Database: mini_search_engine
-- Character Set: utf8mb4 (Full Unicode / Multilingual support)
-- =======================================================

-- 1. Create Database if not exists
CREATE DATABASE IF NOT EXISTS mini_search_engine
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE mini_search_engine;

-- 2. Create articles table
CREATE TABLE IF NOT EXISTS articles (
    id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    url VARCHAR(500) NOT NULL,
    category VARCHAR(100) NOT NULL,
    text LONGTEXT NOT NULL,
    word_count INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_article_url (url(255)),
    KEY idx_article_title (title),
    KEY idx_article_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Create search_logs table for Search Engine Manager Analytics
CREATE TABLE IF NOT EXISTS search_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    query VARCHAR(255) NOT NULL,
    category_filter VARCHAR(100) DEFAULT 'all',
    hits_count INT NOT NULL DEFAULT 0,
    took_ms BIGINT NOT NULL DEFAULT 0,
    did_you_mean VARCHAR(255),
    user_ip VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_created_at (created_at),
    KEY idx_query (query)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
