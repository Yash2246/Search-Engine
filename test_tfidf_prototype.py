import mysql.connector
import math
import re

conn = mysql.connector.connect(
    host='127.0.0.1',
    user='root',
    password='Yash@MySQL',
    database='mini_search_engine'
)
cursor = conn.cursor(dictionary=True)
cursor.execute("SELECT id, title, url, category, word_count, text FROM articles")
articles = cursor.fetchall()

STOP_WORDS = {
    "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", 
    "as", "at", "be", "because", "been", "before", "being", "below", "between", "both", "but", 
    "by", "could", "did", "do", "does", "doing", "down", "during", "each", "few", "for", "from", 
    "further", "had", "has", "have", "having", "he", "her", "here", "hers", "herself", "him", 
    "himself", "his", "how", "i", "if", "in", "into", "is", "it", "its", "itself", "just", 
    "me", "more", "most", "my", "myself", "no", "nor", "not", "of", "off", "on", "once", 
    "only", "or", "other", "our", "ours", "ourselves", "out", "over", "own", "same", "she", 
    "should", "so", "some", "such", "than", "that", "the", "their", "theirs", "them", "themselves", 
    "then", "there", "these", "they", "this", "those", "through", "to", "too", "under", "until", 
    "up", "very", "was", "we", "were", "what", "when", "where", "which", "while", "who", "whom", 
    "why", "with", "would", "you", "your", "yours", "yourself", "yourselves"
}

def tokenize(text):
    if not text:
        return []
    raw = re.split(r'[^a-zA-Z0-9]+', text.lower())
    return [t for t in raw if t and len(t) > 1 and t not in STOP_WORDS]

N = len(articles)
print(f"Total articles loaded: {N}")

# 1. Build inverted index: term -> doc_id -> count
# We give title tokens extra weight (e.g. 5x)
inverted_index = {} # term -> {doc_id: freq}
doc_lengths = {}
doc_metadata = {}

for art in articles:
    doc_id = art['id']
    doc_metadata[doc_id] = art
    
    title_tokens = tokenize(art['title'])
    body_tokens = tokenize(art['text'])
    
    term_counts = {}
    for t in body_tokens:
        term_counts[t] = term_counts.get(t, 0) + 1
    for t in title_tokens:
        term_counts[t] = term_counts.get(t, 0) + 5 # 5x title boost in frequency
        
    doc_lengths[doc_id] = len(body_tokens) + len(title_tokens)
    
    for term, freq in term_counts.items():
        if term not in inverted_index:
            inverted_index[term] = {}
        inverted_index[term][doc_id] = freq

# 2. Compute IDF for all terms
# IDF(t) = ln((N + 1) / (df(t) + 1)) + 1
idf_map = {}
for term, postings in inverted_index.items():
    df = len(postings)
    idf_map[term] = math.log((N + 1) / (df + 1)) + 1.0

# 3. Precompute document TF-IDF vectors and document Euclidean norms
# TF(t,d) = 1 + ln(f_{t,d})
# w_{t,d} = TF(t,d) * IDF(t)
# ||d|| = sqrt(sum(w_{t,d}^2))
doc_vectors = {} # doc_id -> {term: w}
doc_norms = {}   # doc_id -> norm

for art in articles:
    doc_id = art['id']
    vec = {}
    sum_sq = 0.0
    
    # get all terms in doc_id
    for term in set(tokenize(art['title']) + tokenize(art['text'])):
        freq = inverted_index[term].get(doc_id, 0)
        if freq > 0:
            tf = 1.0 + math.log(freq)
            idf = idf_map[term]
            w = tf * idf
            vec[term] = w
            sum_sq += w * w
            
    doc_vectors[doc_id] = vec
    doc_norms[doc_id] = math.sqrt(sum_sq) if sum_sq > 0 else 1.0

print(f"Total unique terms in index: {len(inverted_index)}")

def search(query_str):
    q_tokens = tokenize(query_str)
    if not q_tokens:
        # fallback to raw tokens without stop word filter if all were stop words
        raw = re.split(r'[^a-zA-Z0-9]+', query_str.lower())
        q_tokens = [t for t in raw if t]
    if not q_tokens:
        return []
    
    # Query vector:
    q_freqs = {}
    for t in q_tokens:
        q_freqs[t] = q_freqs.get(t, 0) + 1
        
    q_vec = {}
    q_sum_sq = 0.0
    for t, count in q_freqs.items():
        if t in idf_map:
            tf = 1.0 + math.log(count)
            idf = idf_map[t]
            w = tf * idf
            q_vec[t] = w
            q_sum_sq += w * w
            
    if q_sum_sq == 0:
        return []
        
    q_norm = math.sqrt(q_sum_sq)
    
    # Retrieve candidates containing at least one query term
    candidate_ids = set()
    for t in q_vec:
        if t in inverted_index:
            candidate_ids.update(inverted_index[t].keys())
            
    # Compute Cosine Similarity
    scored = []
    for doc_id in candidate_ids:
        doc_v = doc_vectors[doc_id]
        d_norm = doc_norms[doc_id]
        
        # dot product q . d
        dot = 0.0
        for t, q_w in q_vec.items():
            if t in doc_v:
                dot += q_w * doc_v[t]
                
        sim = dot / (q_norm * d_norm)
        
        # Extra bonus if title contains the exact query phrase
        title_lower = doc_metadata[doc_id]['title'].lower()
        if query_str.lower() in title_lower:
            sim += 0.25 # significant title phrase bonus
            
        scored.append((sim, doc_id))
        
    scored.sort(key=lambda x: x[0], reverse=True)
    return scored[:10]

for q in ["java", "CPU", "Java programming", "machine learning", "photosynthesis"]:
    res = search(q)
    print(f"\n=== Search Results for '{q}' ===")
    for score, doc_id in res:
        doc = doc_metadata[doc_id]
        print(f"  Score: {score:.4f} | [{doc['id']}] {doc['title']} ({doc['category']})")
