import mysql.connector

conn = mysql.connector.connect(
    host='127.0.0.1',
    user='root',
    password='Yash@MySQL',
    database='mini_search_engine'
)
cursor = conn.cursor(dictionary=True)

test_queries = ['java', 'javascript', 'machine', 'learning', 'photosynthesis']
for q in test_queries:
    cursor.execute("SELECT id, title FROM articles WHERE title LIKE %s", (f"%{q}%",))
    rows = cursor.fetchall()
    print(f"\nQuery '{q}' in TITLE (Total: {len(rows)}):")
    for r in rows[:5]:
        print(f"  [{r['id']}] {r['title']}")
