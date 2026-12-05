// Чистая логика без Flutter и БД: формулы, поиск, сутки. Покрыта test/logic_test.dart.

class Product {
  final String key; // 'my:12', 'bc:8586000000000', 'base:3'
  final String name;
  final String? brand;
  final String? barcode;
  final double? p100; // белок на 100 г
  final double? kcal100;
  final double? packG;
  final int sk; // 2 Словакия/своё, 1 Чехия, 0 остальное
  final bool mine;
  final String extra; // доп. слова для поиска (стартовая база)

  const Product({
    required this.key,
    required this.name,
    this.brand,
    this.barcode,
    this.p100,
    this.kcal100,
    this.packG,
    this.sk = 0,
    this.mine = false,
    this.extra = '',
  });

  String get searchText => '$name ${brand ?? ''} $extra';
}

double portionProtein(double grams, double p100) => grams * p100 / 100;

double? parseNum(String s) => s.isEmpty ? null : double.tryParse(s.replaceAll(',', '.'));

/// 15.6 -> "15,6", 120.0 -> "120"
String fmt1(double v) {
  final r = (v * 10).round() / 10;
  final s = r == r.roundToDouble() ? r.toStringAsFixed(0) : r.toStringAsFixed(1);
  return s.replaceAll('.', ',');
}

// ---------- профиль и нормы ----------

class Profile {
  final double weight;
  final double? height;
  final int? age;
  final bool male;
  final bool cut; // сушка
  final int activity; // 0 сидя, 1 обычно, 2 тренировки

  const Profile({
    required this.weight,
    this.height,
    this.age,
    this.male = true,
    this.cut = false,
    this.activity = 1,
  });

  double get proteinGoal => weight * (cut ? 2.0 : 1.6);

  /// Mifflin–St Jeor
  double? get bmr => height == null || age == null
      ? null
      : 10 * weight + 6.25 * height! - 5 * age! + (male ? 5 : -161);

  double? get tdee => bmr == null ? null : bmr! * const [1.2, 1.375, 1.55][activity];
}

String? kcalVerdict({
  required bool hasEntries,
  required bool incomplete,
  required double kcalToday,
  required double? tdee,
}) {
  if (!hasEntries || tdee == null) return null;
  if (incomplete) return 'ккал неполные, оценка грубая';
  if (kcalToday < tdee * 0.95) return 'скорее будешь терять вес';
  if (kcalToday > tdee * 1.05) return 'скорее будешь набирать';
  return 'вес примерно на месте';
}

// ---------- сутки: сброс в 04:00 по Europe/Bratislava ----------

DateTime _lastSundayUtc1h(int year, int month) {
  final last = DateTime.utc(year, month + 1, 0);
  final d = last.subtract(Duration(days: last.weekday % 7)); // weekday: пн=1..вс=7
  return DateTime.utc(d.year, d.month, d.day, 1);
}

/// CET/CEST: летнее время с последнего воскресенья марта 01:00 UTC до последнего воскресенья октября 01:00 UTC.
int bratislavaOffsetHours(DateTime t) {
  final u = t.toUtc();
  final start = _lastSundayUtc1h(u.year, 3);
  final end = _lastSundayUtc1h(u.year, 10);
  return (!u.isBefore(start) && u.isBefore(end)) ? 2 : 1;
}

String dayKey(DateTime t) {
  final u = t.toUtc();
  final l = u.add(Duration(hours: bratislavaOffsetHours(u) - 4));
  String two(int n) => n.toString().padLeft(2, '0');
  return '${l.year}-${two(l.month)}-${two(l.day)}';
}

// ---------- поиск ----------

const _dia = {
  'á': 'a', 'ä': 'a', 'à': 'a', 'â': 'a', 'ą': 'a', 'č': 'c', 'ć': 'c', 'ç': 'c', 'ď': 'd',
  'é': 'e', 'ě': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'ę': 'e', 'í': 'i', 'î': 'i', 'ï': 'i',
  'ĺ': 'l', 'ľ': 'l', 'ł': 'l', 'ň': 'n', 'ń': 'n', 'ó': 'o', 'ô': 'o', 'ö': 'o', 'ő': 'o',
  'ò': 'o', 'ŕ': 'r', 'ř': 'r', 'š': 's', 'ś': 's', 'ť': 't', 'ú': 'u', 'ů': 'u', 'ü': 'u',
  'ű': 'u', 'ù': 'u', 'ý': 'y', 'ž': 'z', 'ź': 'z', 'ż': 'z', 'ß': 'ss', 'ё': 'е',
};

/// нижний регистр + без диакритики: «Ryža» -> «ryza». Та же функция в tool/build_db.py.
String norm(String s) {
  final b = StringBuffer();
  for (final r in s.toLowerCase().runes) {
    final ch = String.fromCharCode(r);
    b.write(_dia[ch] ?? ch);
  }
  return b.toString();
}

final _split = RegExp(r'[^a-z0-9а-я]+');
List<String> tokens(String s) => norm(s).split(_split).where((t) => t.isNotEmpty).toList();

/// Русская основа -> префиксы на sk/cs/de/pl/en (уже без диакритики). Первый — для онлайн-поиска.
const ruSyn = <String, List<String>>{
  'яйц': ['vajcia', 'vajce', 'vejce', 'eier', 'jajka', 'egg'],
  'яиц': ['vajcia', 'vajce', 'vejce', 'eier', 'jajka', 'egg'],
  'твор': ['tvaroh', 'twarog', 'quark', 'topfen'],
  'кур': ['kuracie', 'kureci', 'hahnchen', 'huhn', 'kurczak', 'chicken'],
  'грудк': ['prsia', 'prsn', 'prsa', 'brust', 'piers', 'breast'],
  'молок': ['mlieko', 'mleko', 'milch', 'milk'],
  'молоч': ['mliecn', 'mlecn', 'milch'],
  'протеин': ['protein'],
  'сывороточ': ['whey', 'srvatk', 'syrovatk'],
  'греческ': ['grecky', 'grecki', 'recky', 'griech', 'greek'],
  'гречк': ['pohanka', 'buchweizen', 'gryka'],
  'йогурт': ['jogurt', 'joghurt', 'yogurt'],
  'скир': ['skyr'],
  'сыр': ['syr', 'kase', 'ser', 'cheese', 'eidam', 'gouda'],
  'тун': ['tuniak', 'tunak', 'thunfisch', 'tunczyk', 'tuna'],
  'говя': ['hovadzie', 'hovezi', 'rind', 'wolow', 'beef'],
  'индей': ['morcacie', 'kruti', 'pute', 'indyk', 'turkey'],
  'индюш': ['morcacie', 'kruti', 'pute', 'indyk', 'turkey'],
  'тофу': ['tofu'],
  'чечев': ['sosovica', 'cocka', 'linsen', 'soczewic', 'lentil'],
  'рис': ['ryza', 'ryze', 'reis', 'ryz', 'rice'],
  'овся': ['ovsene', 'ovesne', 'hafer', 'owsian', 'oat'],
  'хлеб': ['chlieb', 'chleb', 'brot', 'bread'],
  'ветчин': ['sunka', 'schinken', 'szynka', 'ham'],
  'лосос': ['losos', 'lachs', 'salmon'],
  'кефир': ['kefir'],
  'фасол': ['fazula', 'fazole', 'bohnen', 'fasol', 'beans'],
  'нут': ['cicer', 'cizrna', 'kichererbs', 'ciecierz', 'chickpea'],
  'арахис': ['arasid', 'erdnuss', 'arachid', 'peanut'],
  'орех': ['orech', 'nuss', 'orzech', 'nut'],
  'кревет': ['krevety', 'garnat', 'garnel', 'krewetk', 'shrimp'],
  'свин': ['bravcov', 'veprov', 'schwein', 'wieprz', 'pork'],
  'колбас': ['salama', 'klobas', 'wurst', 'kielbas'],
  'батонч': ['tycink', 'riegel', 'baton', 'bar'],
  'моцарел': ['mozzarell'],
  'сметан': ['smotan', 'smetan', 'sahne', 'smietan'],
  'паста': ['pasta', 'maslo'],
  'каш': ['kasa', 'kase', 'brei', 'kasza', 'porridge'],
  'макарон': ['cestovin', 'testovin', 'nudel', 'makaron', 'pasta'],
};

/// Одна группа на слово запроса: само слово + переводы.
List<List<String>> queryGroups(String q) => tokens(q).map((t) {
      final out = <String>{t};
      if (RegExp('[а-я]').hasMatch(t)) {
        ruSyn.forEach((k, v) {
          if (t.startsWith(k) || k.startsWith(t)) out.addAll(v);
        });
      }
      return out.toList();
    }).toList();

/// Запрос FTS5: слова через AND, переводы через OR, все — префиксы.
String? ftsQuery(String q) {
  final g = queryGroups(q);
  if (g.isEmpty) return null;
  return g.map((alts) {
    final parts = alts.map((e) => '"$e"*').toList();
    return parts.length == 1 ? parts.first : '(${parts.join(' OR ')})';
  }).join(' ');
}

/// Для онлайн-поиска OFF: русские слова заменяем первым переводом.
String onlineTerms(String q) => queryGroups(q).map((g) => g.length > 1 ? g[1] : g[0]).join(' ');

bool matchesGroups(String text, List<List<String>> groups) {
  final words = tokens(text);
  return groups.every((alts) => alts.any((a) => words.any((w) => w.startsWith(a))));
}

/// Сортировка: точное имя, потом Словакия, потом исходный порядок (стабильно).
List<Product> rankProducts(List<Product> list, String q) {
  final qn = tokens(q).join(' ');
  final idx = <Product, int>{for (var i = 0; i < list.length; i++) list[i]: i};
  int exact(Product p) => tokens(p.name).join(' ') == qn ? 1 : 0;
  final out = [...list];
  out.sort((a, b) {
    final e = exact(b) - exact(a);
    if (e != 0) return e;
    final s = b.sk - a.sk;
    if (s != 0) return s;
    return idx[a]! - idx[b]!;
  });
  return out;
}

bool isBarcode(String s) => RegExp(r'^\d{8}$|^\d{12,13}$').hasMatch(s.trim());

// ---------- разбор продукта Open Food Facts ----------

double? _num(Object? v) {
  if (v is num) return v.toDouble();
  if (v is String) return double.tryParse(v.replaceAll(',', '.').trim());
  return null;
}

double? packGrams(Map<String, dynamic> p) {
  final unit = (p['product_quantity_unit'] ?? 'g').toString().toLowerCase();
  final q = _num(p['product_quantity']);
  if (q != null && q > 0) {
    if (unit == 'g' || unit == 'ml') return q;
    if (unit == 'kg' || unit == 'l') return q * 1000;
  }
  final m = RegExp(r'(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b').firstMatch((p['quantity'] ?? '').toString().toLowerCase());
  if (m == null) return null;
  final v = _num(m.group(1));
  if (v == null || v <= 0) return null;
  return (m.group(2) == 'kg' || m.group(2) == 'l') ? v * 1000 : v;
}

Product? productFromOff(Map<String, dynamic> p, {String? code}) {
  final c = (p['code'] ?? code)?.toString().trim() ?? '';
  if (c.isEmpty) return null;
  String name = '';
  for (final k in ['product_name', 'product_name_sk', 'product_name_cs', 'product_name_de', 'product_name_en', 'generic_name']) {
    final v = (p[k] ?? '').toString().trim();
    if (v.isNotEmpty) {
      name = v;
      break;
    }
  }
  final n = p['nutriments'] is Map ? (p['nutriments'] as Map).cast<String, dynamic>() : <String, dynamic>{};
  var prot = _num(n['proteins_100g']);
  if (prot != null && (prot < 0 || prot > 100)) prot = null;
  var kcal = _num(n['energy-kcal_100g']);
  if (kcal == null) {
    final kj = _num(n['energy-kj_100g']) ?? _num(n['energy_100g']);
    if (kj != null) kcal = kj / 4.184;
  }
  final countries = (p['countries_tags'] is List) ? (p['countries_tags'] as List).map((e) => '$e').toList() : const <String>[];
  final brand = (p['brands'] ?? '').toString().split(',').first.trim();
  return Product(
    key: 'bc:$c',
    name: name.isEmpty ? 'Товар $c' : name,
    brand: brand.isEmpty ? null : brand,
    barcode: c,
    p100: prot,
    kcal100: kcal,
    packG: packGrams(p),
    sk: countries.contains('en:slovakia') ? 2 : countries.contains('en:czech-republic') ? 1 : 0,
  );
}
