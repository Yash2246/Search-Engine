import mysql.connector

conn = mysql.connector.connect(
    host='127.0.0.1',
    user='root',
    password='Yash@MySQL',
    database='mini_search_engine'
)
cursor = conn.cursor(dictionary=True)

cursor.execute("SELECT id, title, category FROM articles WHERE title LIKE '%java%'")
title_matches = cursor.fetchall()
print(f"Total articles with 'java' in TITLE: {len(title_matches)}")
for r in title_matches:
    print(f"  [{r['id']}] {r['title']} ({r['category']})")

cursor.execute("SELECT id, title, category FROM articles WHERE text LIKE '%java%'")
text_matches = cursor.fetchall()
print(f"\nTotal articles with 'java' in TEXT: {len(text_matches)}")
