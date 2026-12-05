import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:window_manager/window_manager.dart';

import 'home.dart';
import 'off_api.dart';
import 'store.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  if (Platform.isWindows) {
    // То же узкое окно, что и телефон, по центру экрана.
    await windowManager.ensureInitialized();
    await windowManager.waitUntilReadyToShow(
      const WindowOptions(size: Size(420, 860), minimumSize: Size(360, 640), center: true, title: 'Белок'),
      () async {
        await windowManager.show();
        await windowManager.focus();
      },
    );
  }
  final store = await Store.openDefault();
  await DbUpdater.installBundled(store);
  runApp(BelokApp(store: store));
}

class BelokApp extends StatelessWidget {
  final Store store;
  const BelokApp({super.key, required this.store});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Белок',
      debugShowCheckedModeBanner: false,
      locale: const Locale('ru'),
      supportedLocales: const [Locale('ru')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(seedColor: warmAccent, surface: Colors.white),
        scaffoldBackgroundColor: warmBg,
      ),
      home: HomePage(store: store),
    );
  }
}
