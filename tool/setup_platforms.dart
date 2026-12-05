// Генерирует android/ и windows/ через `flutter create` (lib/ и pubspec не трогает)
// и вносит то, что нужно приложению. Запуск из корня проекта:  dart run tool/setup_platforms.dart
import 'dart:io';

void main() {
  if (!Directory('android').existsSync() || !Directory('windows').existsSync()) {
    final r = Process.runSync('flutter', ['create', '--platforms=android,windows', '--org', 'sk.belok', '--project-name', 'belok', '.'],
        runInShell: true);
    stdout.write(r.stdout);
    stderr.write(r.stderr);
    if (r.exitCode != 0) exit(r.exitCode);
  }

  // flutter create кладёт демо-тест со счётчиком — он не про это приложение
  final demo = File('test/widget_test.dart');
  if (demo.existsSync() && demo.readAsStringSync().contains('MyApp')) demo.deleteSync();

  // Android: интернет (в release его нет по умолчанию), камера только по кнопке сканера, имя
  final mf = File('android/app/src/main/AndroidManifest.xml');
  var m = mf.readAsStringSync();
  for (final line in [
    '<uses-permission android:name="android.permission.INTERNET"/>',
    '<uses-permission android:name="android.permission.CAMERA"/>',
    '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES"/>',
    '<uses-feature android:name="android.hardware.camera" android:required="false"/>',
  ]) {
    if (!m.contains(line)) m = m.replaceFirst('<application', '$line\n    <application');
  }
  m = m.replaceFirst(RegExp(r'android:label="[^"]*"'), 'android:label="Белок"');
  mf.writeAsStringSync(m);

  // minSdk 24 (Android 7) — с запасом для камеры и сканера
  for (final f in [File('android/app/build.gradle.kts'), File('android/app/build.gradle')]) {
    if (!f.existsSync()) continue;
    final g = f
        .readAsStringSync()
        .replaceAll(RegExp(r'minSdk\s*=\s*flutter\.minSdkVersion'), 'minSdk = 24')
        .replaceAll(RegExp(r'minSdkVersion\s+flutter\.minSdkVersion'), 'minSdkVersion 24');
    f.writeAsStringSync(g);
  }
  stdout.writeln('Готово: android/ и windows/ настроены.');
}
