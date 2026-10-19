package com.example.backend.model;

import java.util.List;
import java.util.Map;

/**
 * Rich search response container containing paginated results and search metadata.
 */
public class SearchResponse {
    private List<Article> results;
    private int totalHits;
    private int page;
    private int pageSize;
    private int totalPages;
    private long tookMs;
    private String didYouMean;
    private Map<String, Integer> categoryCounts;

    public SearchResponse() {
    }

    public SearchResponse(List<Article> results, int totalHits, int page, int pageSize, long tookMs, String didYouMean, Map<String, Integer> categoryCounts) {
        this.results = results;
        this.totalHits = totalHits;
        this.page = page;
        this.pageSize = pageSize;
        this.totalPages = (pageSize > 0) ? (int) Math.ceil((double) totalHits / pageSize) : 1;
        this.tookMs = tookMs;
        this.didYouMean = didYouMean;
        this.categoryCounts = categoryCounts;
    }

    public List<Article> getResults() {
        return results;
    }

    public void setResults(List<Article> results) {
        this.results = results;
    }

    public int getTotalHits() {
        return totalHits;
    }

    public void setTotalHits(int totalHits) {
        this.totalHits = totalHits;
    }

    public int getPage() {
        return page;
    }

    public void setPage(int page) {
        this.page = page;
    }

    public int getPageSize() {
        return pageSize;
    }

    public void setPageSize(int pageSize) {
        this.pageSize = pageSize;
    }

    public int getTotalPages() {
        return totalPages;
    }

    public void setTotalPages(int totalPages) {
        this.totalPages = totalPages;
    }

    public long getTookMs() {
        return tookMs;
    }

    public void setTookMs(long tookMs) {
        this.tookMs = tookMs;
    }

    public String getDidYouMean() {
        return didYouMean;
    }

    public void setDidYouMean(String didYouMean) {
        this.didYouMean = didYouMean;
    }

    public Map<String, Integer> getCategoryCounts() {
        return categoryCounts;
    }

    public void setCategoryCounts(Map<String, Integer> categoryCounts) {
        this.categoryCounts = categoryCounts;
    }
}
