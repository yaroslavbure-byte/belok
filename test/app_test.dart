// Нужен системный SQLite с FTS5 (Linux/macOS — обычно есть; на Ubuntu: apt install libsqlite3-dev).
import 'package:belok/home.dart';
import 'package:belok/keypad.dart';
import 'package:belok/logic.dart';
import 'package:belok/store.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sqlite3/sqlite3.dart';

Database offDb() {
  final o = sqlite3.openInMemory();
  o.execute('CREATE TABLE products(code TEXT PRIMARY KEY, name TEXT, brand TEXT, pack_g REAL, p100 REAL, kcal100 REAL, countries TEXT, stores TEXT, sk INTEGER)');
  o.execute("CREATE VIRTUAL TABLE products_fts USING fts5(txt, content='', tokenize='unicode61 remove_diacritics 2')");
  void add(String code, String name, String brand, double p, int sk) {
    o.execute('INSERT INTO products(code,name,brand,p100,kcal100,sk) VALUES(?,?,?,?,?,?)', [code, name, brand, p, 100.0, sk]);
    o.execute('INSERT INTO products_fts(rowid, txt) VALUES(?, ?)', [o.lastInsertRowId, norm('$name $brand')]);
  }

  add('8580000000001', 'Ryža dlhozrnná', 'Lidl', 7, 2);
  add('4000000000002', 'Tvaroh jemný', 'Milsani', 12, 0);
  add('8580000000003', 'Tvaroh jemný', 'Rajo', 11, 2);
  add('5900000000004', 'Twaróg półtłusty', 'Biedronka', 18, 0);
  return o;
}

void main() {
  test('база: штрихкод, правка важнее базы, поиск, сортировка', () {
    final s = Store(sqlite3.openInMemory(), off: offDb());
    expect(s.byBarcode('8580000000003')!.p100, 11);
    expect(s.byBarcode('9999999999999'), isNull); // неизвестный → приложение спросит белок

    // «на упаковке другое» — дальше для этого штрихкода только моя цифра
    s.saveMine(barcode: '8580000000003', name: 'Tvaroh jemný', p100: 13);
    expect(s.byBarcode('8580000000003')!.p100, 13);

    final r = s.search('творог');
    expect(r.first.mine, isTrue); // моё первым
    expect(r.where((p) => p.barcode == '8580000000003').length, 1); // без дубля из базы
    expect(r.map((p) => p.name), contains('Twaróg półtłusty'));
    expect(s.search('ryza').any((p) => p.name == 'Ryža dlhozrnná'), isTrue);
    expect(s.search('tvaroh jemny').first.mine, isTrue);
    expect(s.search('яйца').first.name, 'Яйца куриные'); // стартовая база без интернета
  });

  testWidgets('главный сценарий: 120 г × 13 г = 15,6; запись; повтор без вопроса; неизвестный штрихкод один раз',
      (tester) async {
    tester.view.physicalSize = const Size(1080, 2340);
    tester.view.devicePixelRatio = 2.7;
    addTearDown(tester.view.reset);

    final s = Store(sqlite3.openInMemory());
    s.setKv('weight', '75'); // держать: 1,6 × 75 = 120 г
    await tester.pumpWidget(MaterialApp(home: HomePage(store: s)));
    expect(find.text('ещё 120 г до цели'), findsOneWidget);

    Future<void> keys(String seq) async {
      for (final ch in seq.split('')) {
        await tester.tap(find.descendant(of: find.byType(Keypad), matching: find.text(ch)));
        await tester.pump();
      }
    }

    // ручной ввод с упаковки
    await tester.tap(find.byTooltip('Ввести вручную'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('С упаковки'));
    await tester.pumpAndSettle();
    await keys('13'); // фокус сразу на «белок на 100 г»
    await tester.tap(find.text('Граммы'));
    await tester.pump();
    await keys('120');
    expect(find.textContaining('+15,6 г в порции'), findsOneWidget); // живьём, до записи

    await tester.tap(find.text('Записать 15,6 г'));
    await tester.pumpAndSettle(const Duration(milliseconds: 100));
    expect(find.text('ещё 105 г до цели'), findsOneWidget); // 120 − 15,6
    expect(find.text('15,6'), findsOneWidget); // крупно: съедено сегодня
    expect(find.text('Отменить'), findsOneWidget); // отмена на 5 секунд

    // повтор той же еды: плитка, прошлые граммы, белок не спрашиваем
    await tester.tap(find.text('С упаковки'));
    await tester.pump();
    expect(find.textContaining('+15,6 г в порции'), findsOneWidget);
    expect(find.text('Белок на 100 г'), findsNothing);

    // неизвестный штрихкод: спрашиваем белок один раз
    final st = tester.state<HomeState>(find.byType(HomePage));
    st.clear();
    await tester.runAsync(() => st.handleBarcode('8589999999990'));
    await tester.pump();
    expect(find.text('Белок на 100 г'), findsOneWidget);
    await keys('20');
    await tester.tap(find.text('Граммы'));
    await tester.pump();
    await keys('100');
    await tester.tap(find.text('Записать 20 г'));
    await tester.pump();
    await tester.runAsync(() => st.handleBarcode('8589999999990'));
    await tester.pump();
    expect(find.text('Белок на 100 г'), findsNothing);
    expect(st.cur!.p100, 20);

    // «просто белок»: 30 г сразу в счёт дня
    st.clear();
    st.startDirect();
    await tester.pump();
    await keys('30');
    await tester.tap(find.text('Записать 30 г'));
    await tester.pump();
    expect(find.text('65,6'), findsOneWidget); // 15,6 + 20 + 30

    await tester.pumpWidget(const SizedBox()); // гасим таймер смены суток
  });
}
