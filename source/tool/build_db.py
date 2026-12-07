#!/usr/bin/env python3
"""Food DB for «Еда» from the Open Food Facts parquet dump (ODbL) + USDA basics (CC0).
Keeps SK/CZ/AT/DE/PL/HU products or ones sold in SK chains; per 100 g: kcal, protein, fat, carbs, sugar, fiber, salt.
Photo: only the front image someone selected for this exact barcode (img), 'checked' = OFF moderators validated photos.
  python3 tool/build_db.py food.parquet products.db
"""
import gzip, os, re, shutil, sqlite3, sys, time
import pyarrow.parquet as pq

COUNTRIES = {'en:slovakia': 'sk', 'en:czech-republic': 'cz', 'en:austria': 'at', 'en:germany': 'de', 'en:poland': 'pl', 'en:hungary': 'hu'}
EUROPE = {'en:france', 'en:italy', 'en:spain', 'en:united-kingdom', 'en:belgium', 'en:netherlands', 'en:switzerland', 'en:portugal', 'en:ireland', 'en:romania',
          'en:croatia', 'en:slovenia', 'en:sweden', 'en:denmark', 'en:finland', 'en:norway', 'en:greece', 'en:bulgaria', 'en:serbia', 'en:lithuania',
          'en:latvia', 'en:estonia', 'en:luxembourg', 'en:ukraine'}
CHAINS = ['lidl', 'kaufland', 'tesco', 'billa', 'coop', 'jednota', 'fresh', 'terno', 'cba', 'biedronka', 'metro', 'penny', 'dm', 'yeme', 'milk-agro']
DIA = str.maketrans({'á': 'a', 'ä': 'a', 'à': 'a', 'â': 'a', 'ą': 'a', 'č': 'c', 'ć': 'c', 'ç': 'c', 'ď': 'd', 'é': 'e', 'ě': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'ę': 'e',
                     'í': 'i', 'î': 'i', 'ï': 'i', 'ĺ': 'l', 'ľ': 'l', 'ł': 'l', 'ň': 'n', 'ń': 'n', 'ó': 'o', 'ô': 'o', 'ö': 'o', 'ő': 'o', 'ò': 'o', 'ŕ': 'r', 'ř': 'r',
                     'š': 's', 'ś': 's', 'ť': 't', 'ú': 'u', 'ů': 'u', 'ü': 'u', 'ű': 'u', 'ù': 'u', 'ý': 'y', 'ž': 'z', 'ź': 'z', 'ż': 'z', 'ß': 'ss', 'ё': 'е'})
SPLIT = re.compile(r'[^a-z0-9а-я]+')
QTY = re.compile(r'(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b')
NUTR = {'energy-kcal': 'kcal', 'proteins': 'p', 'fat': 'f', 'carbohydrates': 'c', 'sugars': 's', 'fiber': 'fi', 'salt': 'salt', 'energy-kj': 'kj', 'energy': 'en'}
LANGS = ['sk', 'cs', 'de', 'en', 'pl', 'hu']

def search_text(*parts): return ' '.join(t for t in SPLIT.split(' '.join(p for p in parts if p).lower().translate(DIA)) if t)

def num(v):
    try: return float(str(v).replace(',', '.'))
    except (TypeError, ValueError): return None

def pack_g(q, unit, text):
    q = num(q); unit = (unit or 'g').lower()
    if q and q > 0 and unit in ('g', 'ml', 'kg', 'l'): return q * (1000 if unit in ('kg', 'l') else 1)
    m = QTY.search((text or '').lower())
    v = m and num(m.group(1))
    return v * (1000 if m.group(2) in ('kg', 'l') else 1) if v and v > 0 else None

def pick(texts, lang):
    d = {t['lang']: t['text'] for t in texts or [] if t.get('text') and t['text'].strip()}
    for l in [lang, *LANGS, 'main']:
        if l in d: return d[l].strip()[:120]
    return next(iter(d.values()), '').strip()[:120] or None

def folder(code):
    c = code.zfill(13) if len(code) <= 13 else code
    return c if len(code) <= 8 else f'{c[:3]}/{c[3:6]}/{c[6:9]}/{c[9:]}'

def front(images, code, lang):
    fr = {i['key']: i for i in images or [] if i.get('key', '').startswith('front_') and i.get('rev')}
    for l in [lang, *LANGS]:
        i = fr.get('front_' + l)
        if i: return f"{folder(code)}/{i['key']}.{i['rev']}"
    return f"{folder(code)}/{next(iter(fr.values()))['key']}.{next(iter(fr.values()))['rev']}" if fr else None

COLS = ['code', 'product_name', 'brands', 'quantity', 'product_quantity', 'product_quantity_unit', 'serving_quantity', 'countries_tags',
        'stores', 'stores_tags', 'nutriments', 'images', 'lang', 'states_tags', 'popularity_key', 'obsolete']

def rows(path):
    f = pq.ParquetFile(path)
    for i in range(f.metadata.num_row_groups):
        t = f.read_row_group(i, columns=['countries_tags', 'stores_tags', 'unique_scans_n'])
        cs, st, sc = t.column('countries_tags').to_pylist(), t.column('stores_tags').to_pylist(), t.column('unique_scans_n').to_pylist()
        # SK and neighbours + SK chains: everything; rest of Europe: products people actually scanned (keeps the file under ~100 MB)
        keep = [j for j in range(t.num_rows) if any(c in COUNTRIES for c in cs[j] or []) or any(any(ch in s for ch in CHAINS) for s in st[j] or [])
                or ((sc[j] or 0) >= 1 and any(c in EUROPE for c in cs[j] or []))]
        if not keep: continue
        full = f.read_row_group(i, columns=COLS).take(keep).to_pylist()
        yield from full
        if i % 200 == 0: print(f'group {i}/{f.metadata.num_row_groups}', file=sys.stderr)

def row_of(p):
    code = (p['code'] or '').strip()
    if not code.isdigit() or len(code) < 8 or p.get('obsolete'): return None
    n = {NUTR[x['name']]: x['100g'] for x in p['nutriments'] or [] if x['name'] in NUTR and x['100g'] is not None}
    kcal = n.get('kcal') or (n.get('kj') or n.get('en') or 0) / 4.184 or None
    if kcal is None or not 0 <= kcal <= 950: return None
    macro = [n.get(k) for k in ('p', 'f', 'c')]
    if all(m is None for m in macro) or any(m is not None and not 0 <= m <= 100 for m in macro): return None
    name = pick(p['product_name'], p['lang'])
    if not name: return None
    cs = sorted({COUNTRIES[c] for c in p['countries_tags'] or [] if c in COUNTRIES})
    states = p['states_tags'] or []
    r1 = lambda v: round(v, 1) if v is not None and 0 <= v <= 100 else None
    return (code, name, (p['brands'] or '').split(',')[0].strip()[:60] or None, pack_g(p['product_quantity'], p['product_quantity_unit'], p['quantity']),
            num(p['serving_quantity']), round(kcal), r1(n.get('p')), r1(n.get('f')), r1(n.get('c')), r1(n.get('s')), r1(n.get('fi')), r1(n.get('salt')),
            front(p['images'], code, p['lang']), 1 if 'en:photos-validated' in states else 0,
            ','.join(cs) or None, (p['stores'] or '').strip()[:80] or None, 2 if 'sk' in cs else 1 if 'cz' in cs else 0, p['popularity_key'] or 0)

SCHEMA = '''CREATE TABLE products(code TEXT PRIMARY KEY, name TEXT, brand TEXT, pack_g REAL, serving_g REAL, kcal REAL, p REAL, f REAL, c REAL,
            sugar REAL, fiber REAL, salt REAL, img TEXT, checked INTEGER, countries TEXT, stores TEXT, sk INTEGER, pop INTEGER)'''

def main():
    src, out = sys.argv[1], sys.argv[2]
    if os.path.exists(out): os.remove(out)
    db = sqlite3.connect(out); db.executescript('PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF;' + SCHEMA)
    t0, batch, kept = time.time(), [], 0
    for p in rows(src):
        r = row_of(p)
        if r: batch.append(r)
        if len(batch) >= 5000: db.executemany(f'INSERT OR REPLACE INTO products VALUES({",".join("?" * 18)})', batch); kept += len(batch); batch.clear()
    db.executemany(f'INSERT OR REPLACE INTO products VALUES({",".join("?" * 18)})', batch); kept += len(batch)
    print(f'{kept} products, {time.time() - t0:.0f} s', file=sys.stderr)
    # Android's SQLite has FTS4 (not FTS5): one row per product, plain-ASCII text so 'ryza' finds 'ryža'
    db.execute('CREATE VIRTUAL TABLE fts USING fts4(content="", matchinfo=fts3, txt)')  # contentless, no docsize: much smaller, MATCH + docid still work
    db.executemany('INSERT INTO fts(docid, txt) VALUES(?,?)', ((rid, search_text(n, b)) for rid, n, b in db.execute('SELECT rowid, name, brand FROM products').fetchall()))
    db.execute("INSERT INTO fts(fts) VALUES('optimize')")
    # word list for typo-tolerant search in the app (terms seen in 2+ products)
    db.execute('CREATE VIRTUAL TABLE temp.aux USING fts4aux(main, fts)')
    db.execute("CREATE TABLE vocab(term TEXT, n INTEGER)")
    db.execute("INSERT INTO vocab SELECT term, documents FROM temp.aux WHERE col='*' AND documents >= 2 AND length(term) >= 3 AND term GLOB '*[a-zа-я]*' ORDER BY documents DESC")
    db.execute('CREATE TABLE meta(k TEXT PRIMARY KEY, v TEXT)')
    db.executemany('INSERT INTO meta VALUES(?,?)', [('built', time.strftime('%Y-%m-%d')), ('count', str(kept)), ('source', 'Open Food Facts (ODbL)'), ('ver', '3')])
    db.commit(); db.execute('VACUUM'); db.close()
    with open(out, 'rb') as f, gzip.open(out + '.gz', 'wb', 9) as g: shutil.copyfileobj(f, g, 1 << 20)
    print(f'{out}: {os.path.getsize(out) / 1e6:.0f} MB, gz {os.path.getsize(out + ".gz") / 1e6:.0f} MB', file=sys.stderr)

if __name__ == '__main__': main()
