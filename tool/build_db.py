#!/usr/bin/env python3
"""Сборка компактной базы «полки Словакии» из дампа Open Food Facts (ODbL).

Вход: JSONL-дамп (https://static.openfoodfacts.org/data/openfoodfacts-products.jsonl.gz),
      путь к .jsonl / .jsonl.gz или «-» для stdin.
Выход: SQLite с таблицей products и FTS5-индексом products_fts; с --gz ещё и <out>.gz для приложения.

Фильтр: белок на 100 г заполнен (0..100) И (страна SK/CZ/AT/DE/PL/HU ИЛИ магазин из списка сетей).
Хранится только: штрихкод, имя, бренд, вес упаковки, белок/100, ккал/100, страны, магазины.

  curl -sSfL https://static.openfoodfacts.org/data/openfoodfacts-products.jsonl.gz | gunzip | python3 tool/build_db.py - products.db --gz
"""
import argparse
import csv
import io
import zipfile
import gzip
import json
import os
import re
import shutil
import sqlite3
import sys
import time

COUNTRIES = {
    'en:slovakia': 'sk', 'en:czech-republic': 'cz', 'en:austria': 'at',
    'en:germany': 'de', 'en:poland': 'pl', 'en:hungary': 'hu',
}
CHAINS = ['lidl', 'kaufland', 'tesco', 'billa', 'coop', 'jednota', 'fresh', 'terno', 'cba', 'biedronka', 'metro']
CHAIN_RE = re.compile(r'\b(' + '|'.join(CHAINS) + r')\b')

# Та же таблица, что в lib/logic.dart (norm)
DIA = str.maketrans({
    'á': 'a', 'ä': 'a', 'à': 'a', 'â': 'a', 'ą': 'a', 'č': 'c', 'ć': 'c', 'ç': 'c', 'ď': 'd',
    'é': 'e', 'ě': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'ę': 'e', 'í': 'i', 'î': 'i', 'ï': 'i',
    'ĺ': 'l', 'ľ': 'l', 'ł': 'l', 'ň': 'n', 'ń': 'n', 'ó': 'o', 'ô': 'o', 'ö': 'o', 'ő': 'o',
    'ò': 'o', 'ŕ': 'r', 'ř': 'r', 'š': 's', 'ś': 's', 'ť': 't', 'ú': 'u', 'ů': 'u', 'ü': 'u',
    'ű': 'u', 'ù': 'u', 'ý': 'y', 'ž': 'z', 'ź': 'z', 'ż': 'z', 'ß': 'ss', 'ё': 'е',
})
SPLIT = re.compile(r'[^a-z0-9а-я]+')
QTY = re.compile(r'(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b')


def norm(s):
    return s.lower().translate(DIA)


def search_text(*parts):
    return ' '.join(t for t in SPLIT.split(norm(' '.join(p for p in parts if p))) if t)


def num(v):
    if isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return float(v)
    if isinstance(v, str):
        try:
            return float(v.replace(',', '.').strip())
        except ValueError:
            return None
    return None


def pack_g(p):
    unit = str(p.get('product_quantity_unit') or 'g').lower()
    q = num(p.get('product_quantity'))
    if q and q > 0:
        if unit in ('g', 'ml'):
            return q
        if unit in ('kg', 'l'):
            return q * 1000
    m = QTY.search(str(p.get('quantity') or '').lower())
    if not m:
        return None
    v = num(m.group(1))
    if not v or v <= 0:
        return None
    return v * 1000 if m.group(2) in ('kg', 'l') else v


def name_of(p):
    for k in ('product_name', 'product_name_sk', 'product_name_cs', 'product_name_de', 'product_name_en', 'generic_name'):
        v = p.get(k)
        if isinstance(v, str) and v.strip():
            return v.strip()[:120]
    return None


def row_of(p):
    """None — товар не попадает в индекс."""
    nutr = p.get('nutriments') or {}
    prot = num(nutr.get('proteins_100g'))
    if prot is None or prot < 0 or prot > 100:
        return None
    tags = p.get('countries_tags') or []
    cs = sorted({COUNTRIES[t] for t in tags if t in COUNTRIES})
    stores = p.get('stores') or ''
    stores = stores if isinstance(stores, str) else ''
    if not cs and not CHAIN_RE.search(norm(stores)):
        return None
    code = str(p.get('code') or '').strip()
    if not code.isdigit() or len(code) < 8:
        return None
    name = name_of(p)
    if not name:
        return None
    kcal = num(nutr.get('energy-kcal_100g'))
    if kcal is None:
        kj = num(nutr.get('energy-kj_100g')) or num(nutr.get('energy_100g'))
        kcal = kj / 4.184 if kj else None
    if kcal is not None and not (0 <= kcal <= 1000):
        kcal = None
    brand = str(p.get('brands') or '').split(',')[0].strip()[:60] or None
    sk = 2 if 'sk' in cs else (1 if 'cz' in cs else 0)
    return (code, name, brand, pack_g(p), round(prot, 2), round(kcal) if kcal is not None else None,
            ','.join(cs) or None, stores.strip()[:80] or None, sk)


def csv_products(binary):
    """CSV-выгрузка OFF (en.openfoodfacts.org.products.csv.gz, TSV) → словари как в JSONL."""
    csv.field_size_limit(1 << 30)
    rd = csv.DictReader(io.TextIOWrapper(binary, encoding='utf-8', errors='replace', newline=''), delimiter='\t', quoting=csv.QUOTE_NONE)
    for r in rd:
        if not r.get('proteins_100g'):
            continue
        yield {
            'code': r.get('code'), 'product_name': r.get('product_name'), 'generic_name': r.get('generic_name'),
            'brands': r.get('brands'), 'quantity': r.get('quantity'), 'product_quantity': r.get('product_quantity'),
            'countries_tags': (r.get('countries_tags') or '').split(','), 'stores': r.get('stores'),
            'nutriments': {'proteins_100g': r.get('proteins_100g'), 'energy-kcal_100g': r.get('energy-kcal_100g') or None,
                           'energy_100g': r.get('energy_100g') or None},
        }


def add_usda(db, path):
    """USDA SR Legacy: food.csv + food_nutrient.csv (1003 белок, 1008 ккал). Код 'usda<fdc_id>', sk=0."""
    z = zipfile.ZipFile(path)
    names = {n.rsplit('/', 1)[-1]: n for n in z.namelist()}
    def rows(name):
        return csv.DictReader(io.TextIOWrapper(z.open(names[name]), encoding='utf-8'))
    prot, kcal = {}, {}
    for r in rows('food_nutrient.csv'):
        if r['nutrient_id'] == '1003':
            prot[r['fdc_id']] = num(r['amount'])
        elif r['nutrient_id'] == '1008':
            kcal[r['fdc_id']] = num(r['amount'])
    out = []
    for r in rows('food.csv'):
        p = prot.get(r['fdc_id'])
        if p is None or not (0 <= p <= 100):
            continue
        k = kcal.get(r['fdc_id'])
        out.append(('usda' + r['fdc_id'], r['description'][:120], 'USDA', None, round(p, 2),
                    round(k) if k is not None else None, None, None, 0))
    db.executemany('INSERT OR REPLACE INTO products VALUES(?,?,?,?,?,?,?,?,?)', out)
    return len(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('input', help='JSONL(.gz) дамп OFF или - для stdin')
    ap.add_argument('output', help='путь к .db')
    ap.add_argument('--gz', action='store_true', help='также записать <output>.gz для приложения')
    ap.add_argument('--light', help='ещё одна маленькая база: Словакия, Чехия и USDA — вшивается в приложение')
    ap.add_argument('--max-gz-mb', type=float, default=95, help='предел .gz (GitHub не берёт файлы > 100 МБ)')
    ap.add_argument('--usda', help='zip USDA FoodData Central SR Legacy (CSV), CC0 — базовые продукты')
    a = ap.parse_args()

    if a.input == '-':
        src = sys.stdin.buffer
    elif a.input.endswith('.gz'):
        src = gzip.open(a.input, 'rb')
    else:
        src = open(a.input, 'rb')
    if '.csv' in a.input:
        src = csv_products(src)

    if os.path.exists(a.output):
        os.remove(a.output)
    db = sqlite3.connect(a.output)
    db.executescript('''
        PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF;
        CREATE TABLE products(code TEXT PRIMARY KEY, name TEXT, brand TEXT, pack_g REAL, p100 REAL, kcal100 REAL,
                              countries TEXT, stores TEXT, sk INTEGER);
    ''')
    seen = kept = 0
    t0 = time.time()
    batch = []
    for line in src:
        seen += 1
        try:
            if isinstance(line, dict):
                r = row_of(line)
            elif b'proteins_100g' not in line:  # быстрый отсев до разбора JSON
                continue
            else:
                r = row_of(json.loads(line))
        except (ValueError, TypeError, AttributeError):
            continue
        if r:
            batch.append(r)
            if len(batch) >= 5000:
                db.executemany('INSERT OR REPLACE INTO products VALUES(?,?,?,?,?,?,?,?,?)', batch)
                kept += len(batch)
                batch.clear()
        if seen % 200000 == 0:
            print(f'{seen:>9} просмотрено, {kept + len(batch)} в индексе, {time.time() - t0:.0f} с', file=sys.stderr)
    db.executemany('INSERT OR REPLACE INTO products VALUES(?,?,?,?,?,?,?,?,?)', batch)
    if a.usda:
        n = add_usda(db, a.usda)
        print(f'USDA: {n} продуктов', file=sys.stderr)

    db.commit()
    db.close()
    finish(a.output, a.gz)
    if a.gz:
        # слишком большой файл для GitHub — сначала убираем Германию, потом всё вне SK/CZ (USDA остаётся)
        for cut in ("sk = 0 AND code NOT LIKE 'usda%' AND countries LIKE '%de%'", "sk = 0 AND code NOT LIKE 'usda%'"):
            if os.path.getsize(a.output + '.gz') / 1e6 <= a.max_gz_mb:
                break
            print('слишком большая база, урезаю:', cut, file=sys.stderr)
            d = sqlite3.connect(a.output)
            d.execute('DROP TABLE IF EXISTS products_fts')
            d.execute('DELETE FROM products WHERE ' + cut)
            d.commit()
            d.close()
            finish(a.output, True)
    if a.light:
        if os.path.exists(a.light):
            os.remove(a.light)
        d = sqlite3.connect(a.light)
        d.execute('ATTACH ? AS f', (a.output,))
        d.execute(db_schema)
        d.execute("INSERT INTO products SELECT * FROM f.products WHERE sk >= 1 OR code LIKE 'usda%'")
        d.commit()
        d.execute('DETACH f')
        d.close()
        finish(a.light, True)


db_schema = '''CREATE TABLE products(code TEXT PRIMARY KEY, name TEXT, brand TEXT, pack_g REAL, p100 REAL, kcal100 REAL,
                              countries TEXT, stores TEXT, sk INTEGER)'''


def finish(path, gz):
    """FTS по имени и бренду, meta, VACUUM и (по желанию) .gz рядом."""
    db = sqlite3.connect(path)
    db.execute('DROP TABLE IF EXISTS products_fts')
    db.execute("CREATE VIRTUAL TABLE products_fts USING fts5(txt, content='', tokenize='unicode61 remove_diacritics 2')")
    rows = db.execute('SELECT rowid, name, brand FROM products').fetchall()
    db.executemany('INSERT INTO products_fts(rowid, txt) VALUES(?,?)', ((rid, search_text(n, b)) for rid, n, b in rows))
    db.execute("INSERT INTO products_fts(products_fts) VALUES('optimize')")
    total = db.execute('SELECT count(*) FROM products').fetchone()[0]
    db.execute('CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT)')
    db.executemany('INSERT OR REPLACE INTO meta VALUES(?,?)', [('built', time.strftime('%Y-%m-%d')), ('count', str(total)),
                                                               ('source', 'Open Food Facts (ODbL), USDA FoodData Central (CC0)')])
    db.commit()
    db.execute('VACUUM')
    db.close()
    print(f'{path}: {total} товаров, {os.path.getsize(path) / 1e6:.1f} МБ', file=sys.stderr)
    if gz:
        with open(path, 'rb') as f, gzip.open(path + '.gz', 'wb', compresslevel=9) as g:
            shutil.copyfileobj(f, g, 1 << 20)
        print(f'{path}.gz: {os.path.getsize(path + ".gz") / 1e6:.1f} МБ', file=sys.stderr)

if __name__ == '__main__':
    main()
