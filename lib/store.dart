import 'dart:io';

import 'package:path_provider/path_provider.dart';
import 'package:sqlite3/sqlite3.dart';

import 'logic.dart';
import 'starter.dart';

class Entry {
  final int id;
  final int ts;
  final String day;
  final String name;
  final double grams;
  final double p100;
  final double? kcal100;
  final String pkey;
  const Entry(this.id, this.ts, this.day, this.name, this.grams, this.p100, this.kcal100, this.pkey);
  double get protein => portionProtein(grams, p100);
  double? get kcal => kcal100 == null ? null : grams * kcal100! / 100;
}

class Recent {
  final Product product;
  final double grams;
  const Recent(this.product, this.grams);
}

double? _d(Object? v) => (v as num?)?.toDouble();

/// user.db — мои продукты, правки, записи, настройки (никогда не перезаписывается).
/// off.db — большая база Open Food Facts, только чтение, заменяется целиком при обновлении.
class Store {
  final Database db;
  final String dir;
  Database? off;

  Store(this.db, {this.dir = '', this.off}) {
    for (final sql in const [
      'CREATE TABLE IF NOT EXISTS mine(id INTEGER PRIMARY KEY, barcode TEXT UNIQUE, name TEXT NOT NULL, brand TEXT, p100 REAL NOT NULL, kcal100 REAL, pack_g REAL, updated INTEGER)',
      'CREATE TABLE IF NOT EXISTS cache(code TEXT PRIMARY KEY, name TEXT, brand TEXT, p100 REAL, kcal100 REAL, pack_g REAL, sk INTEGER)',
      'CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY, ts INTEGER, day TEXT, name TEXT, grams REAL, p100 REAL, kcal100 REAL, pkey TEXT)',
      'CREATE INDEX IF NOT EXISTS entries_day ON entries(day)',
      'CREATE TABLE IF NOT EXISTS recent(pkey TEXT PRIMARY KEY, name TEXT, brand TEXT, barcode TEXT, p100 REAL, kcal100 REAL, pack_g REAL, grams REAL, used INTEGER)',
      'CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT)',
    ]) {
      db.execute(sql);
    }
  }

  static Future<Store> openDefault() async {
    final d = (await getApplicationSupportDirectory()).path;
    await Directory(d).create(recursive: true);
    final s = Store(sqlite3.open('$d${Platform.pathSeparator}user.db'), dir: d);
    s.openOff();
    return s;
  }

  String get offPath => '$dir${Platform.pathSeparator}off.db';

  void openOff() {
    closeOff();
    if (!File(offPath).existsSync()) return;
    try {
      final o = sqlite3.open(offPath, mode: OpenMode.readOnly);
      o.select('SELECT 1 FROM products LIMIT 1');
      off = o;
    } catch (_) {
      off = null;
    }
  }

  void closeOff() {
    off?.dispose();
    off = null;
  }

  int offCount() {
    try {
      return (off?.select('SELECT count(*) AS c FROM products').first['c'] as int?) ?? 0;
    } catch (_) {
      return 0;
    }
  }

  // ---------- kv / профиль ----------

  String? kv(String k) {
    final r = db.select('SELECT v FROM kv WHERE k=?', [k]);
    return r.isEmpty ? null : r.first['v'] as String?;
  }

  void setKv(String k, String? v) => v == null
      ? db.execute('DELETE FROM kv WHERE k=?', [k])
      : db.execute('INSERT OR REPLACE INTO kv(k,v) VALUES(?,?)', [k, v]);

  Profile? profile() {
    final w = parseNum(kv('weight') ?? '');
    if (w == null || w <= 0) return null;
    return Profile(
      weight: w,
      height: parseNum(kv('height') ?? ''),
      age: int.tryParse(kv('age') ?? ''),
      male: kv('male') != '0',
      cut: kv('cut') == '1',
      activity: int.tryParse(kv('activity') ?? '') ?? 1,
    );
  }

  // ---------- продукты ----------

  Product _mineRow(Row r) => Product(
        key: 'my:${r['id']}',
        name: r['name'] as String,
        brand: r['brand'] as String?,
        barcode: r['barcode'] as String?,
        p100: _d(r['p100']),
        kcal100: _d(r['kcal100']),
        packG: _d(r['pack_g']),
        sk: 2,
        mine: true,
      );

  Product _offRow(Row r) => Product(
        key: 'bc:${r['code']}',
        name: (r['name'] as String?) ?? 'Товар ${r['code']}',
        brand: r['brand'] as String?,
        barcode: r['code'] as String?,
        p100: _d(r['p100']),
        kcal100: _d(r['kcal100']),
        packG: _d(r['pack_g']),
        sk: (r['sk'] as int?) ?? 0,
      );

  static List<String> _variants(String c) =>
      {c, if (c.length == 12) '0$c', if (c.length == 13 && c.startsWith('0')) c.substring(1)}.toList();

  /// Свой продукт/правка → кэш онлайна → большая база. Своё всегда важнее.
  Product? byBarcode(String code) {
    final vs = _variants(code.trim());
    final ph = List.filled(vs.length, '?').join(',');
    var r = db.select('SELECT * FROM mine WHERE barcode IN ($ph)', vs);
    if (r.isNotEmpty) return _mineRow(r.first);
    r = db.select('SELECT * FROM cache WHERE code IN ($ph)', vs);
    if (r.isNotEmpty) return _offRow(r.first);
    final o = off;
    if (o != null) {
      r = o.select('SELECT * FROM products WHERE code IN ($ph)', vs);
      if (r.isNotEmpty) return _offRow(r.first);
    }
    return null;
  }

  void cacheProduct(Product p) {
    if (p.barcode == null || p.p100 == null) return;
    db.execute('INSERT OR REPLACE INTO cache(code,name,brand,p100,kcal100,pack_g,sk) VALUES(?,?,?,?,?,?,?)',
        [p.barcode, p.name, p.brand, p.p100, p.kcal100, p.packG, p.sk]);
  }

  /// Сохранить в «мои продукты». Со штрихкодом — это и правка «на упаковке другое».
  Product saveMine({String? barcode, required String name, String? brand, required double p100, double? kcal100, double? packG}) {
    final now = DateTime.now().millisecondsSinceEpoch;
    int? id;
    if (barcode != null) {
      final r = db.select('SELECT id FROM mine WHERE barcode=?', [barcode]);
      if (r.isNotEmpty) id = r.first['id'] as int;
    } else {
      for (final r in db.select('SELECT id, name FROM mine WHERE barcode IS NULL')) {
        if (norm(r['name'] as String).trim() == norm(name).trim()) id = r['id'] as int;
      }
    }
    final args = [name, brand, p100, kcal100, packG, now];
    if (id == null) {
      db.execute('INSERT INTO mine(name,brand,p100,kcal100,pack_g,updated,barcode) VALUES(?,?,?,?,?,?,?)', [...args, barcode]);
      id = db.lastInsertRowId;
    } else {
      db.execute('UPDATE mine SET name=?,brand=?,p100=?,kcal100=?,pack_g=?,updated=? WHERE id=?', [...args, id]);
    }
    if (barcode != null) db.execute('DELETE FROM recent WHERE pkey=?', ['bc:$barcode']);
    return Product(key: 'my:$id', name: name, brand: brand, barcode: barcode, p100: p100, kcal100: kcal100, packG: packG, sk: 2, mine: true);
  }

  /// Свежая версия продукта (учитывает правки), иначе сам снимок.
  Product resolve(Product p) {
    if (p.key.startsWith('my:')) {
      final r = db.select('SELECT * FROM mine WHERE id=?', [int.tryParse(p.key.substring(3))]);
      if (r.isNotEmpty) return _mineRow(r.first);
    }
    if (p.barcode != null) return byBarcode(p.barcode!) ?? p;
    return p;
  }

  /// Порядок: мои → точное имя → Словакия → остальные. Не больше [limit].
  List<Product> search(String q, {int limit = 20}) {
    final groups = queryGroups(q);
    if (groups.isEmpty) return [];
    final mine = rankProducts(
        db.select('SELECT * FROM mine ORDER BY updated DESC').map(_mineRow).where((p) => matchesGroups(p.searchText, groups)).toList(), q);
    final others = <Product>[
      ...starter.where((p) => matchesGroups(p.searchText, groups)),
      ...db.select('SELECT * FROM cache').map(_offRow).where((p) => matchesGroups(p.searchText, groups)),
    ];
    final o = off;
    final fq = ftsQuery(q);
    if (o != null && fq != null) {
      try {
        others.addAll(o.select(
            'SELECT p.* FROM products_fts JOIN products p ON p.rowid = products_fts.rowid '
            'WHERE products_fts MATCH ? ORDER BY p.sk DESC, bm25(products_fts) LIMIT 80',
            [fq]).map(_offRow));
      } on SqliteException catch (_) {}
    }
    final seen = <String>{for (final p in mine) if (p.barcode != null) p.barcode!};
    final out = <Product>[...mine];
    for (final p in rankProducts(others, q)) {
      if (p.barcode != null && !seen.add(p.barcode!)) continue;
      out.add(p);
      if (out.length >= limit) break;
    }
    return out.take(limit).toList();
  }

  // ---------- записи дня ----------

  int addEntry(Product p, double grams, {DateTime? at}) {
    final t = at ?? DateTime.now();
    db.execute('INSERT INTO entries(ts,day,name,grams,p100,kcal100,pkey) VALUES(?,?,?,?,?,?,?)',
        [t.millisecondsSinceEpoch, dayKey(t), p.name, grams, p.p100, p.kcal100, p.key]);
    return db.lastInsertRowId;
  }

  void restoreEntry(Entry e) => db.execute('INSERT OR REPLACE INTO entries(id,ts,day,name,grams,p100,kcal100,pkey) VALUES(?,?,?,?,?,?,?,?)',
      [e.id, e.ts, e.day, e.name, e.grams, e.p100, e.kcal100, e.pkey]);

  void deleteEntry(int id) => db.execute('DELETE FROM entries WHERE id=?', [id]);

  void updateEntryGrams(int id, double grams) => db.execute('UPDATE entries SET grams=? WHERE id=?', [grams, id]);

  /// История — только сегодня: старые дни удаляем.
  void pruneEntries(String today) => db.execute('DELETE FROM entries WHERE day < ?', [today]);

  List<Entry> entries(String day) => db
      .select('SELECT * FROM entries WHERE day=? ORDER BY ts DESC', [day])
      .map((r) => Entry(r['id'] as int, r['ts'] as int, r['day'] as String, r['name'] as String, _d(r['grams'])!, _d(r['p100'])!,
          _d(r['kcal100']), r['pkey'] as String))
      .toList();

  // ---------- последние продукты ----------

  void touchRecent(Product p, double grams) => db.execute(
      'INSERT OR REPLACE INTO recent(pkey,name,brand,barcode,p100,kcal100,pack_g,grams,used) VALUES(?,?,?,?,?,?,?,?,?)',
      [p.key, p.name, p.brand, p.barcode, p.p100, p.kcal100, p.packG, grams, DateTime.now().millisecondsSinceEpoch]);

  double? lastGrams(String pkey) {
    final r = db.select('SELECT grams FROM recent WHERE pkey=?', [pkey]);
    return r.isEmpty ? null : _d(r.first['grams']);
  }

  List<Recent> recent({int limit = 12}) => db
      .select('SELECT * FROM recent ORDER BY used DESC LIMIT ?', [limit])
      .map((r) => Recent(
          Product(
            key: r['pkey'] as String,
            name: r['name'] as String,
            brand: r['brand'] as String?,
            barcode: r['barcode'] as String?,
            p100: _d(r['p100']),
            kcal100: _d(r['kcal100']),
            packG: _d(r['pack_g']),
            mine: (r['pkey'] as String).startsWith('my:'),
          ),
          _d(r['grams']) ?? 0))
      .toList();
}
