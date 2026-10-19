import urllib.request
import urllib.parse
import json
import sys

query = sys.argv[1] if len(sys.argv) > 1 else 'machine learning'
category = sys.argv[2] if len(sys.argv) > 2 else ''
params = {'q': query}
if category:
    params['category'] = category

url = f'http://localhost:8080/api/articles/search?{urllib.parse.urlencode(params)}'

try:
    req = urllib.request.urlopen(url)
    data = json.loads(req.read().decode('utf-8'))
    
    if isinstance(data, dict):
        results = data.get('results', [])
        total_hits = data.get('totalHits', len(results))
        took_ms = data.get('tookMs', 0)
        did_you_mean = data.get('didYouMean')
        cat_counts = data.get('categoryCounts', {})
        print(f"=== Search Query: '{query}' (Found {total_hits} results in {took_ms}ms) ===")
        if did_you_mean:
            print(f"  [Did You Mean? -> '{did_you_mean}']")
        if cat_counts:
            print(f"  Categories: {cat_counts}")
    else:
        results = data
        print(f"Total results returned: {len(results)} for query: '{query}'")

    for i, item in enumerate(results, 1):
        match_type = item.get('matchType', 'UNKNOWN')
        is_title = item.get('isTitleMatch', False)
        print(f"\nResult #{i}: [{match_type}] (TitleMatch={is_title})")
        print(f"  ID: {item.get('id')}")
        print(f"  Title: {item.get('title')}")
        print(f"  Category: {item.get('category')}")
        print(f"  Word Count: {item.get('wordCount')}")
        print(f"  URL: {item.get('url')}")
        print(f"  Snippet: {item.get('snippet')}")
except Exception as e:
    print(f"Error: {e}")
