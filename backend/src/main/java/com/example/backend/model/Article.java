package com.example.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;

/**
 * Simple Article model representing a Wikipedia article record.
 * Uses plain Java fields, constructors, and getters/setters.
 */
public class Article {
    private Long id;
    private String title;
    private String url;
    private String category;
    private String snippet;
    private Integer wordCount;

    // Distinguishes direct topic title matches from content keyword mentions
    private Boolean isTitleMatch;
    private String matchType; // "TOPIC" or "CONTENT"

    // Full text of the article, ignored in JSON serialization to keep payloads lightweight
    @JsonIgnore
    private String text;

    public Article() {
    }

    public Article(Long id, String title, String url, String category, String snippet, Integer wordCount) {
        this.id = id;
        this.title = title;
        this.url = url;
        this.category = category;
        this.snippet = snippet;
        this.wordCount = wordCount;
    }

    public Article(Long id, String title, String url, String category, String snippet, Integer wordCount, String text) {
        this.id = id;
        this.title = title;
        this.url = url;
        this.category = category;
        this.snippet = snippet;
        this.wordCount = wordCount;
        this.text = text;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getSnippet() {
        return snippet;
    }

    public void setSnippet(String snippet) {
        this.snippet = snippet;
    }

    public Integer getWordCount() {
        return wordCount;
    }

    public void setWordCount(Integer wordCount) {
        this.wordCount = wordCount;
    }

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }

    public Boolean getIsTitleMatch() {
        return isTitleMatch;
    }

    public void setIsTitleMatch(Boolean isTitleMatch) {
        this.isTitleMatch = isTitleMatch;
    }

    public String getMatchType() {
        return matchType;
    }

    public void setMatchType(String matchType) {
        this.matchType = matchType;
    }
}
