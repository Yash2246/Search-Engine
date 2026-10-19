import os
import sys
import json
import getpass
import mysql.connector

DATASET_FILE = "wikipedia_articles.jsonl"
BATCH_SIZE = 100

def get_connection():
    host = os.environ.get("MYSQL_HOST", "127.0.0.1")
    port = int(os.environ.get("MYSQL_PORT", 3306))
    user = os.environ.get("MYSQL_USER", "root")
    
    # Prompt securely for password if not present in environment variable
    password = os.environ.get("MYSQL_PASSWORD")
    if not password:
        password = getpass.getpass(f"Enter MySQL password for user '{user}': ")
        
    database = os.environ.get("MYSQL_DATABASE", "mini_search_engine")
    
    print(f"Connecting to MySQL ({user}@{host}:{port}/{database})...")
    conn = mysql.connector.connect(
        host=host,
        port=port,
        user=user,
        password=password,
        database=database,
        charset='utf8mb4',
        use_unicode=True
    )
    return conn

def import_articles():
    if not os.path.exists(DATASET_FILE):
        print(f"[Error] Dataset file '{DATASET_FILE}' not found. Please run collect_dataset.py first.")
        sys.exit(1)
        
    try:
        conn = get_connection()
    except Exception as e:
        print(f"[Error] Failed to connect to MySQL: {e}")
        sys.exit(1)
        
    cursor = conn.cursor()
    
    insert_sql = """
        INSERT INTO articles (id, title, url, category, text, word_count)
        VALUES (%s, %s, %s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE
            title = VALUES(title),
            url = VALUES(url),
            category = VALUES(category),
            text = VALUES(text),
            word_count = VALUES(word_count)
    """
    
    total_records = 0
    batch = []
    
    print(f"Reading records from '{DATASET_FILE}' and importing into 'articles' table...")
    
    with open(DATASET_FILE, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            record = json.loads(line)
            batch.append((
                record["id"],
                record["title"],
                record["url"],
                record["category"],
                record["text"],
                record["word_count"]
            ))
            
            if len(batch) >= BATCH_SIZE:
                cursor.executemany(insert_sql, batch)
                conn.commit()
                total_records += len(batch)
                print(f"  Imported {total_records} articles...", end="\r")
                batch = []
                
        if batch:
            cursor.executemany(insert_sql, batch)
            conn.commit()
            total_records += len(batch)
            
    print(f"\n[Success] Imported {total_records} articles into MySQL.")
    
    # Verification query
    cursor.execute("SELECT COUNT(*) FROM articles;")
    db_count = cursor.fetchone()[0]
    
    cursor.execute("SELECT category, COUNT(*), SUM(word_count), AVG(word_count) FROM articles GROUP BY category;")
    cat_stats = cursor.fetchall()
    
    print("\n" + "=" * 60)
    print("DATABASE VERIFICATION REPORT")
    print("=" * 60)
    print(f"Total Rows in 'articles' table: {db_count}")
    print("\nBreakdown by Category in MySQL:")
    for row in cat_stats:
        cat_name, count, total_words, avg_words = row
        print(f"  - {cat_name:<48}: {count:>4} rows | {int(total_words):,} total words | ~{int(avg_words)} avg words")
        
    cursor.close()
    conn.close()
    
    if db_count == total_records:
        print("\nVerification PASSED: Database row count matches file record count exactly.")
    else:
        print(f"\n[Notice] File record count ({total_records}) vs DB row count ({db_count}).")

if __name__ == "__main__":
    import_articles()
