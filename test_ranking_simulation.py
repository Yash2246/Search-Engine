import mysql.connector
import re

conn = mysql.connector.connect(
    host='127.0.0.1',
    user='root',
    password='Yash@MySQL',
    database='mini_search_engine'
)
cursor = conn.cursor(dictionary=True)

cursor.execute("SELECT id, title, text FROM articles")
rows = cursor.fetchall()

def count_whole_word(text, word):
    return len(re.findall(rf"\b{re.escape(word)}\b", text, re.IGNORECASE))

def count_phrase(text, phrase):
    return len(re.findall(rf"\b{re.escape(phrase)}\b", text, re.IGNORECASE))

test_queries = ['java', 'javascript', 'Java programming', 'machine learning', 'photosynthesis', 'xyznonexistent123']

for q in test_queries:
    tokens = [t.strip() for t in q.split() if t.strip()]
    phrase = " ".join(tokens)
    scored = []
    
    for r in rows:
        title = r['title']
        text = r['text']
        
        # Title phrase match
        title_phrase_count = count_phrase(title, phrase) if len(tokens) > 1 else count_whole_word(title, phrase)
        # Content phrase match
        text_phrase_count = count_phrase(text, phrase) if len(tokens) > 1 else count_whole_word(text, phrase)
        
        # Word-level counts
        title_words_matched = sum(1 for t in tokens if count_whole_word(title, t) > 0)
        text_words_matched = sum(1 for t in tokens if count_whole_word(text, t) > 0)
        
        total_word_matches = sum(count_whole_word(title, t) * 10 + count_whole_word(text, t) for t in tokens)
        
        # Qualification condition:
        # If single word: must match the whole word in title or text
        # If multi-word: must match either the full phrase OR all query words (or at least 1 word)
        is_match = False
        score = 0
        
        if len(tokens) == 1:
            if title_phrase_count > 0 or text_phrase_count > 0:
                is_match = True
                score = (title_phrase_count * 100) + (text_phrase_count * 2)
        else:
            # Multi-word
            if title_phrase_count > 0:
                is_match = True
                score += 1000 + (title_phrase_count * 100)
            elif text_phrase_count > 0:
                is_match = True
                score += 500 + (text_phrase_count * 10)
            
            # Words matched
            if (title_words_matched + text_words_matched) == len(tokens):
                # All words present
                is_match = True
                score += 200 + (title_words_matched * 50) + total_word_matches
            elif (title_words_matched + text_words_matched) > 0 and not is_match:
                # Partial match (some words present)
                is_match = True
                score += 50 + (title_words_matched * 30) + total_word_matches

        if is_match and score > 0:
            scored.append((score, r['id'], r['title'], title_phrase_count, text_phrase_count, total_word_matches))
            
    scored.sort(key=lambda x: x[0], reverse=True)
    print(f"\n================ QUERY: '{q}' (Matched: {len(scored)}) ================")
    for s in scored[:7]:
        print(f"  Score {s[0]:4d} | ID {s[1]:8d} | {s[2]} (TP:{s[3]}, CP:{s[4]}, TotWords:{s[5]})")
