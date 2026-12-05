import 'dart:convert';
import 'dart:io';
import 'dart:isolate';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:http/http.dart' as http;
import 'package:sqlite3/sqlite3.dart';

import 'logic.dart';
import 'store.dart';

/// Open Food Facts (ODbL). Без ключей; User-Agent обязателен по их правилам.
class OffApi {
  static const _ua = {'User-Agent': 'Belok/1.0 (personal protein counter; Flutter)'};
  static const _fields =
      'code,product_name,product_name_sk,product_name_cs,product_name_de,product_name_en,generic_name,brands,nutriments,product_quantity,product_quantity_unit,quantity,countries_tags';

  /// null — товара нет или нет сети. Товар может прийти без белка (p100 == null).
  static Future<Product?> fetch(String code) async {
    try {
      final r = await http
          .get(Uri.parse('https://world.openfoodfacts.org/api/v2/product/$code.json?fields=$_fields'), headers: _ua)
          .timeout(const Duration(seconds: 8));
      if (r.statusCode != 200) return null;
      final j = jsonDecode(utf8.decode(r.bodyBytes)) as Map<String, dynamic>;
      if (j['status'] != 1 || j['product'] is! Map) return null;
      return productFromOff((j['product'] as Map).cast<String, dynamic>(), code: code);
    } catch (_) {
      return null;
    }
  }

  static Future<List<Product>> search(String q) async {
    try {
      final uri = Uri.https('world.openfoodfacts.org', '/cgi/search.pl', {
        'search_terms': onlineTerms(q),
        'search_simple': '1',
        'json': '1',
        'page_size': '20',
        'fields': _fields,
      });
      final r = await http.get(uri, headers: _ua).timeout(const Duration(seconds: 10));
      if (r.statusCode != 200) return [];
      final j = jsonDecode(utf8.decode(r.bodyBytes)) as Map<String, dynamic>;
      return ((j['products'] as List?) ?? [])
          .whereType<Map>()
          .map((m) => productFromOff(m.cast<String, dynamic>()))
          .whereType<Product>()
          .toList();
    } catch (_) {
      return [];
    }
  }
}

/// Скачивание большой базы: off.db.gz с докачкой (HTTP Range), распаковка в фоне, атомарная замена.
/// user.db (мои продукты и правки) не трогается никогда.
class DbUpdater {
  static final progress = ValueNotifier<double?>(null); // null — не идёт; 0..1
  static final status = ValueNotifier<String>('');
  static bool get running => progress.value != null;

  /// Первый запуск: база, вшитая в приложение, — сразу офлайн, без скачивания.
  static Future<void> installBundled(Store s) async {
    if (s.off != null) return;
    try {
      final data = await rootBundle.load('assets/products.db.gz');
      final date = (await rootBundle.loadString('assets/db_date.txt')).trim();
      final sep = Platform.pathSeparator;
      final gz = File('${s.dir}${sep}bundled.db.gz');
      await gz.writeAsBytes(data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes));
      final tmp = '${s.dir}${sep}off.db.tmp', gzPath = gz.path;
      await Isolate.run(() => _unpack(gzPath, tmp));
      if (File(s.offPath).existsSync()) File(s.offPath).deleteSync();
      File(tmp).renameSync(s.offPath);
      gz.deleteSync();
      s.openOff();
      s.setKv('db_date', 'встроенная $date'); // полная база из обновлений будет считаться новее
    } catch (_) {
      // сборка без вшитой базы — работаем на стартовой
    }
  }

  static Future<void> run(Store s, {required String url, String? date, VoidCallback? onDone}) async {
    if (running) return;
    final u = url;
    progress.value = 0;
    status.value = 'Проверяю…';
    final sep = Platform.pathSeparator;
    final part = File('${s.dir}${sep}off.db.gz.part');
    final tmp = File('${s.dir}${sep}off.db.tmp');
    final client = http.Client();
    try {
      final head = await client.head(Uri.parse(u)).timeout(const Duration(seconds: 20));
      final etag = head.headers['etag'] ?? head.headers['last-modified'] ?? '';
      if (s.off != null && etag.isNotEmpty && etag == s.kv('db_etag')) {
        status.value = 'База актуальна';
        return;
      }
      if (s.kv('db_part_etag') != etag && part.existsSync()) part.deleteSync(); // на сервере новый файл
      s.setKv('db_part_etag', etag);

      var have = part.existsSync() ? part.lengthSync() : 0;
      final req = http.Request('GET', Uri.parse(u));
      req.headers.addAll(OffApi._ua);
      if (have > 0) req.headers['Range'] = 'bytes=$have-';
      final res = await client.send(req);
      if (res.statusCode == 416) {
        // уже скачано целиком
      } else if (res.statusCode == 200 || res.statusCode == 206) {
        if (res.statusCode == 200) have = 0;
        final len = res.contentLength;
        final total = len == null ? null : have + len;
        final sink = part.openWrite(mode: have == 0 ? FileMode.write : FileMode.append);
        status.value = have > 0 ? 'Докачиваю…' : 'Скачиваю…';
        try {
          await for (final chunk in res.stream) {
            sink.add(chunk);
            have += chunk.length;
            if (total != null && total > 0) progress.value = have / total * 0.9;
          }
        } finally {
          await sink.close();
        }
      } else {
        throw HttpException('HTTP ${res.statusCode}');
      }

      status.value = 'Распаковываю…';
      progress.value = 0.92;
      final partPath = part.path, tmpPath = tmp.path;
      final int count;
      try {
        count = await Isolate.run(() => _unpack(partPath, tmpPath));
      } catch (_) {
        if (part.existsSync()) part.deleteSync(); // битый архив — в следующий раз скачаем заново
        if (tmp.existsSync()) tmp.deleteSync();
        status.value = 'Файл повреждён, нажми ещё раз';
        return;
      }
      s.closeOff();
      final dst = File(s.offPath);
      if (dst.existsSync()) dst.deleteSync();
      tmp.renameSync(s.offPath);
      s.openOff();
      part.deleteSync();
      s.setKv('db_etag', etag);
      if (date != null) s.setKv('db_date', date);
      status.value = 'Готово: $count товаров';
    } catch (e) {
      status.value = 'Не получилось (${e.runtimeType}). Нажми ещё раз — докачаю.';
    } finally {
      client.close();
      progress.value = null;
      if (s.off == null) s.openOff();
      onDone?.call();
    }
  }

  static int _unpack(String gzPath, String outPath) {
    final out = File(outPath);
    if (out.existsSync()) out.deleteSync();
    final raf = out.openSync(mode: FileMode.write);
    try {
      final dec = gzip.decoder.startChunkedConversion(_FileSink(raf));
      final inp = File(gzPath).openSync();
      try {
        while (true) {
          final b = inp.readSync(1 << 20);
          if (b.isEmpty) break;
          dec.add(b);
        }
        dec.close();
      } finally {
        inp.closeSync();
      }
    } finally {
      raf.closeSync();
    }
    final db = sqlite3.open(outPath, mode: OpenMode.readOnly);
    try {
      return db.select('SELECT count(*) AS c FROM products').first['c'] as int;
    } finally {
      db.dispose();
    }
  }
}

class _FileSink implements Sink<List<int>> {
  final RandomAccessFile f;
  _FileSink(this.f);
  @override
  void add(List<int> data) => f.writeFromSync(data);
  @override
  void close() {}
}
