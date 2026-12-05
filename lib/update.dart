import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:open_filex/open_filex.dart';
import 'package:path_provider/path_provider.dart';

import 'off_api.dart';
import 'store.dart';

/// Куда ПК выкладывает новые версии и базу (ветка updates репозитория belok).
const updatesBase =
    String.fromEnvironment('UPDATES', defaultValue: 'https://raw.githubusercontent.com/yaroslavbure-byte/belok/updates/');
const appBuild = int.fromEnvironment('BUILD');

class UpdateInfo {
  final int build;
  final String? apk, win, db, dbDate;
  final int dbCount;
  const UpdateInfo(this.build, this.apk, this.win, this.db, this.dbDate, this.dbCount);

  String? get appFile => Platform.isAndroid ? apk : (Platform.isWindows ? win : null);
  bool get appNewer => appFile != null && build > appBuild;
  bool dbNewer(Store s) => db != null && dbDate != null && dbDate != s.kv('db_date');
}

/// Кнопка «Обновить»: новая версия приложения и/или новая база.
class Updater {
  static final info = ValueNotifier<UpdateInfo?>(null);
  static final progress = ValueNotifier<double?>(null);
  static final status = ValueNotifier<String>('');

  static Future<UpdateInfo?> check() async {
    try {
      final r = await http
          .get(Uri.parse('${updatesBase}version.json?t=${DateTime.now().millisecondsSinceEpoch}'))
          .timeout(const Duration(seconds: 10));
      if (r.statusCode != 200) return null;
      final j = jsonDecode(utf8.decode(r.bodyBytes)) as Map<String, dynamic>;
      final i = UpdateInfo((j['build'] as num?)?.toInt() ?? 0, j['apk'] as String?, j['win'] as String?, j['db'] as String?,
          j['db_date'] as String?, (j['db_count'] as num?)?.toInt() ?? 0);
      info.value = i;
      return i;
    } catch (_) {
      return null;
    }
  }

  static bool hasNews(Store s) {
    final i = info.value;
    return i != null && (i.appNewer || i.dbNewer(s));
  }

  /// Скачать и поставить новую версию. Android — системный установщик, Windows — замена файлов и перезапуск.
  static Future<void> installApp(UpdateInfo i) async {
    if (progress.value != null || i.appFile == null) return;
    progress.value = 0;
    status.value = 'Скачиваю новую версию…';
    try {
      final tmp = (await getTemporaryDirectory()).path;
      final sep = Platform.pathSeparator;
      final file = File('$tmp${sep}belok-update${Platform.isAndroid ? '.apk' : '.zip'}');
      final client = http.Client();
      try {
        final res = await client.send(http.Request('GET', Uri.parse('$updatesBase${i.appFile}')));
        if (res.statusCode != 200) throw HttpException('HTTP ${res.statusCode}');
        final total = res.contentLength ?? 0;
        var got = 0;
        final sink = file.openWrite();
        await for (final c in res.stream) {
          sink.add(c);
          got += c.length;
          if (total > 0) progress.value = got / total;
        }
        await sink.close();
      } finally {
        client.close();
      }
      if (Platform.isAndroid) {
        status.value = 'Открываю установщик…';
        final r = await OpenFilex.open(file.path, type: 'application/vnd.android.package-archive');
        status.value = r.type == ResultType.done ? 'Подтверди установку' : 'Не открылся установщик: ${r.message}';
      } else {
        status.value = 'Ставлю и перезапускаю…';
        final dir = '$tmp${sep}belok-update';
        final ex = await Process.run('powershell', [
          '-NoProfile',
          '-Command',
          "Remove-Item -LiteralPath '$dir' -Recurse -Force -ErrorAction SilentlyContinue; Expand-Archive -LiteralPath '${file.path}' -DestinationPath '$dir' -Force",
        ]);
        if (ex.exitCode != 0) throw Exception('unzip');
        final exe = Platform.resolvedExecutable;
        final appDir = File(exe).parent.path;
        // ждём, пока приложение закроется, копируем поверх и запускаем снова
        await Process.start('cmd', ['/c', 'timeout /t 2 /nobreak >nul & robocopy "$dir" "$appDir" /E >nul & start "" "$exe"'],
            mode: ProcessStartMode.detached);
        exit(0);
      }
    } catch (e) {
      status.value = 'Не получилось обновить (${e.runtimeType}). Попробуй ещё раз.';
    } finally {
      progress.value = null;
    }
  }

  static Future<void> updateDb(Store s, UpdateInfo i, {VoidCallback? onDone}) =>
      DbUpdater.run(s, url: '$updatesBase${i.db}', date: i.dbDate, onDone: onDone);
}
