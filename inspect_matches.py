import mysql.connector

conn = mysql.connector.connect(
    host='127.0.0.1',
    user='root',
    password='Yash@MySQL',
    database='mini_search_engine'
)
cursor = conn.cursor(dictionary=True)

test_ids = [53452, 59551, 1404433]
for article_id in test_ids:
    cursor.execute("SELECT id, title, text FROM articles WHERE id = %s", (article_id,))
    row = cursor.fetchone()
    if row:
        text = row['text']
        idx = text.lower().find('java')
        start = max(0, idx - 50)
        end = min(len(text), idx + 50)
        match_context = text[start:end].replace('\n', ' ')
        print(f"\n[{row['id']}] {row['title']}:")
        print(f"  Matched text context: '...{match_context}...'")
