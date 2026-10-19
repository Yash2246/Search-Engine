import requests
import json
import re
import time
import os
import sys
import mwparserfromhell

API_URL = "https://en.wikipedia.org/w/api.php"
HEADERS = {
    "User-Agent": "MiniSearchEngineDataCollector/2.0 (Academic Search Engine Project; contact: student@example.edu)"
}

TARGET_CATEGORIES = {
    "Computer science and technology": {
        "target": 250,
        "seed_subcategories": [
            "Category:Computer science",
            "Category:Artificial intelligence",
            "Category:Software engineering",
            "Category:Computer networks",
            "Category:Databases",
            "Category:Computer security",
            "Category:Programming languages",
            "Category:Operating systems",
            "Category:Cloud computing",
            "Category:Internet",
            "Category:Information technology",
            "Category:Human–computer interaction",
            "Category:Theoretical computer science",
            "Category:Computer hardware"
        ]
    },
    "Science and mathematics": {
        "target": 200,
        "seed_subcategories": [
            "Category:Fields of mathematics",
            "Category:Algebra",
            "Category:Mathematical analysis",
            "Category:Branches of physics",
            "Category:Quantum mechanics",
            "Category:Thermodynamics",
            "Category:Chemistry",
            "Category:Astronomy",
            "Category:Earth sciences",
            "Category:Geometry",
            "Category:Probability theory",
            "Category:Physical chemistry"
        ]
    },
    "History and geography": {
        "target": 200,
        "seed_subcategories": [
            "Category:Ancient history",
            "Category:Medieval history",
            "Category:Modern history",
            "Category:Military history",
            "Category:Historic civilizations",
            "Category:Countries",
            "Category:World Heritage Sites",
            "Category:Landforms",
            "Category:Islands",
            "Category:Capitals in Europe",
            "Category:Capitals in Asia"
        ]
    },
    "Biology and health": {
        "target": 150,
        "seed_subcategories": [
            "Category:Human anatomy",
            "Category:Genetics",
            "Category:Physiology",
            "Category:Neuroscience",
            "Category:Microbiology",
            "Category:Ecology",
            "Category:Epidemiology",
            "Category:Pathology",
            "Category:Immunology",
            "Category:Pharmacology",
            "Category:Cell biology"
        ]
    },
    "Economics, business, arts, literature, and sports": {
        "target": 200,
        "seed_subcategories": [
            "Category:Economics",
            "Category:Macroeconomics",
            "Category:Financial markets",
            "Category:Business ethics",
            "Category:Art movements",
            "Category:Literary genres",
            "Category:Olympic sports",
            "Category:Musical genres",
            "Category:Contemporary art",
            "Category:International trade"
        ]
    }
}

OUTPUT_FILE = "wikipedia_articles.jsonl"
REPORT_FILE = "dataset_report.txt"

def clean_wikitext_to_readable_text(raw_wikitext):
    """
    Parses wikitext using mwparserfromhell and regex cleaning,
    stripping templates, citations, and metadata while preserving
    clean paragraphs, headings, and readable content.
    """
    if not raw_wikitext:
        return ""
    
    # Parse wikitext AST
    parsed = mwparserfromhell.parse(raw_wikitext)
    
    # Strip non-text elements (templates, comments, wikilink formatting)
    text = parsed.strip_code(normalize=True, collapse=True)
    
    # Remove Section References like "== References ==" and everything after if at end
    ref_match = re.search(r'\n==\s*(References|See also|External links|Notes|Further reading|Bibliography)\s*==', text, re.IGNORECASE)
    if ref_match:
        text = text[:ref_match.start()]
        
    lines = text.split('\n')
    cleaned_paragraphs = []
    
    for line in lines:
        line = line.strip()
        if not line:
            continue
        # Skip media/file fragments
        if line.startswith(("thumb|", "File:", "Image:")):
            continue
        # Remove stray pipe metadata
        line = re.sub(r'^(alt|caption|right|left|center)\|.*', '', line).strip()
        if not line:
            continue
        # Preserve section headings cleanly (e.g. === Heading === -> Heading)
        line = re.sub(r'^={1,6}\s*(.*?)\s*={1,6}$', r'\1', line)
        cleaned_paragraphs.append(line)
        
    cleaned_text = "\n\n".join(cleaned_paragraphs)
    # Collapse multiple spaces
    cleaned_text = re.sub(r'[ \t]+', ' ', cleaned_text)
    return cleaned_text.strip()

def get_category_members(cat_title, limit=100):
    """Fetches articles in a Wikipedia category, skipping lists/templates."""
    params = {
        "action": "query",
        "list": "categorymembers",
        "cmtitle": cat_title,
        "cmtype": "page",
        "cmlimit": limit,
        "format": "json"
    }
    try:
        resp = requests.get(API_URL, headers=HEADERS, params=params, timeout=12)
        if resp.status_code == 200:
            members = resp.json().get("query", {}).get("categorymembers", [])
            return [
                m["title"] for m in members
                if not m["title"].startswith(("List of", "Index of", "Outline of", "Category:", "Portal:"))
            ]
    except Exception as e:
        print(f"    [Warning] Failed querying {cat_title}: {e}")
    return []

def fetch_revisions_batch(titles_batch):
    """
    Fetches full wikitext revisions and info URLs for a batch of up to 20 titles.
    """
    if not titles_batch:
        return {}
    params = {
        "action": "query",
        "prop": "revisions|info",
        "rvprop": "content",
        "rvslots": "main",
        "inprop": "url",
        "redirects": 1,
        "titles": "|".join(titles_batch),
        "format": "json"
    }
    try:
        resp = requests.get(API_URL, headers=HEADERS, params=params, timeout=25)
        if resp.status_code == 200:
            return resp.json().get("query", {}).get("pages", {})
    except Exception as e:
        print(f"    [Warning] Batch revision request failed: {e}")
    return {}

def collect_dataset():
    print("=" * 65)
    print("MINI SEARCH ENGINE: WIKIPEDIA DATASET COLLECTOR (MediaWiki API)")
    print("Target: 1,000 unique articles across 5 distinct categories")
    print("=" * 65)
    
    collected_articles = []
    seen_ids = set()
    seen_urls = set()
    seen_titles = set()
    
    category_counts = {cat: 0 for cat in TARGET_CATEGORIES}
    duplicates_removed = 0
    invalid_removed = 0
    start_time = time.time()
    
    for category_name, cat_info in TARGET_CATEGORIES.items():
        target_count = cat_info["target"]
        subcats = cat_info["seed_subcategories"]
        print(f"\n[Category] {category_name} (Target: {target_count})")
        
        candidate_titles = []
        for sc in subcats:
            members = get_category_members(sc, limit=100)
            for m in members:
                if m not in seen_titles and m not in candidate_titles:
                    candidate_titles.append(m)
            time.sleep(0.08)
            
        print(f"  Discovered {len(candidate_titles)} candidates.")
        
        # Batch in chunks of 15 titles
        chunk_size = 15
        cat_collected = 0
        
        for i in range(0, len(candidate_titles), chunk_size):
            if cat_collected >= target_count:
                break
                
            chunk = candidate_titles[i:i+chunk_size]
            pages_data = fetch_revisions_batch(chunk)
            
            for pid_str, page in pages_data.items():
                if cat_collected >= target_count:
                    break
                    
                if pid_str == "-1" or "missing" in page:
                    invalid_removed += 1
                    continue
                    
                page_id = int(page.get("pageid", 0))
                title = page.get("title", "").strip()
                url = page.get("canonicalurl", f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}")
                
                # Check duplicates
                if page_id in seen_ids or url in seen_urls or title in seen_titles:
                    duplicates_removed += 1
                    continue
                    
                revisions = page.get("revisions", [])
                if not revisions:
                    invalid_removed += 1
                    continue
                    
                raw_wikitext = revisions[0].get("slots", {}).get("main", {}).get("*", "")
                if not raw_wikitext:
                    invalid_removed += 1
                    continue
                    
                # Clean text using mwparserfromhell
                cleaned_text = clean_wikitext_to_readable_text(raw_wikitext)
                words = re.findall(r'\b\w+\b', cleaned_text)
                word_count = len(words)
                
                # Filter out stubs or disambiguation pages (<150 words)
                if word_count < 150:
                    invalid_removed += 1
                    continue
                    
                article_record = {
                    "id": page_id,
                    "title": title,
                    "url": url,
                    "category": category_name,
                    "text": cleaned_text,
                    "word_count": word_count
                }
                
                collected_articles.append(article_record)
                seen_ids.add(page_id)
                seen_urls.add(url)
                seen_titles.add(title)
                cat_collected += 1
                category_counts[category_name] += 1
                
                if cat_collected % 25 == 0 or cat_collected == target_count:
                    print(f"  Progress: {cat_collected}/{target_count} ({category_name})")
                    
            time.sleep(0.1)
            
        print(f"  --> Completed {cat_collected} / {target_count} articles for '{category_name}'.")

    # Write collected articles to JSONL
    print(f"\nWriting {len(collected_articles)} records to '{OUTPUT_FILE}'...")
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        for article in collected_articles:
            f.write(json.dumps(article, ensure_ascii=False) + "\n")
            
    total_articles = len(collected_articles)
    total_words = sum(a["word_count"] for a in collected_articles)
    avg_words = total_words // total_articles if total_articles > 0 else 0
    elapsed_time = round(time.time() - start_time, 1)
    
    # Generate detailed report
    report_lines = [
        "=" * 70,
        "MINI SEARCH ENGINE - DATASET QUALITY & SUMMARY REPORT",
        "=" * 70,
        f"Generated At          : {time.strftime('%Y-%m-%d %H:%M:%S')}",
        f"Execution Time        : {elapsed_time} seconds",
        f"Storage Format        : JSON Lines ({OUTPUT_FILE})",
        "",
        "COLLECTION METRICS:",
        f"  Total Articles Collected      : {total_articles:,}",
        f"  Total Word Count              : {total_words:,} words",
        f"  Average Word Count / Article  : {avg_words:,} words",
        f"  Duplicate Records Discarded   : {duplicates_removed:,}",
        f"  Invalid / Stubs (<150w) Filter: {invalid_removed:,}",
        "",
        "ARTICLE BREAKDOWN BY CATEGORY:"
    ]
    
    for cat, count in category_counts.items():
        target = TARGET_CATEGORIES[cat]["target"]
        pct = (count / target) * 100 if target else 100
        report_lines.append(f"  - {cat:<50}: {count:>4} / {target} ({pct:.1f}%)")
        
    report_lines.extend([
        "",
        "=" * 70,
        "PREVIEW OF 10 REPRESENTATIVE ARTICLES (2 PER CATEGORY):",
        "=" * 70
    ])
    
    preview_by_cat = {}
    for a in collected_articles:
        c = a["category"]
        if c not in preview_by_cat:
            preview_by_cat[c] = []
        if len(preview_by_cat[c]) < 2:
            preview_by_cat[c].append(a)
            
    idx = 1
    for cat, arts in preview_by_cat.items():
        for a in arts:
            snippet = a["text"][:180].replace("\n", " ") + "..."
            report_lines.extend([
                f"\n[{idx}] {a['title']}",
                f"    ID         : {a['id']}",
                f"    Category   : {a['category']}",
                f"    URL        : {a['url']}",
                f"    Word Count : {a['word_count']:,} words",
                f"    Snippet    : {snippet}"
            ])
            idx += 1
            
    report_text = "\n".join(report_lines)
    with open(REPORT_FILE, "w", encoding="utf-8") as rf:
        rf.write(report_text + "\n")
        
    print("\n" + report_text)
    print(f"\n[Completed] Output saved to '{OUTPUT_FILE}' and report to '{REPORT_FILE}'.")

if __name__ == "__main__":
    collect_dataset()
