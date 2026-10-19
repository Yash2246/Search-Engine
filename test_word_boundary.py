import mysql.connector
import re

conn = mysql.connector.connect(
    host='127.0.0.1',
    user='root',
    password='Yash@MySQL',
    database='mini_search_engine'
)
cursor = conn.cursor(dictionary=True)

queries = ['java', 'javascript', 'photosynthesis', 'machine learning']

for q in queries:
    print(f"\n=================== Testing query: '{q}' ===================")
    pattern = rf"\b{re.escape(q)}\b"
    # Find all articles where text or title matches word boundary
    cursor.execute("SELECT id, title, category, LEFT(text, 1000) as snippet, text FROM articles")
    rows = cursor.fetchall()
    matches = []
    for r in rows:
        title_matches = len(re.findall(pattern, r['title'], re.IGNORECASE))
        text_matches = len(re.findall(pattern, r['text'], re.IGNORECASE))
        if title_matches > 0 or text_matches > 0:
            matches.append((r, title_matches, text_matches))
    
    print(f"Total matching articles for whole word/phrase '{q}': {len(matches)}")
    for r, tm, cm in matches[:5]:
        print(f"  [{r['id']}] {r['title']} | Title matches: {tm}, Content matches: {cm}")
