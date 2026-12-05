import 'package:belok/logic.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('белок порции: 120 г × 13 г/100 г = 15,6 г', () {
    expect(portionProtein(120, 13), closeTo(15.6, 1e-9));
    expect(fmt1(portionProtein(120, 13)), '15,6');
    expect(fmt1(120), '120');
    expect(parseNum('12,5'), 12.5);
  });

  test('нормы: Mifflin–St Jeor, TDEE, белок', () {
    const m = Profile(weight: 80, height: 180, age: 30, male: true, activity: 0);
    expect(m.bmr, 10 * 80 + 6.25 * 180 - 5 * 30 + 5); // 1780
    expect(m.tdee, closeTo(1780 * 1.2, 1e-9));
    expect(m.proteinGoal, 128);
    const f = Profile(weight: 60, height: 165, age: 28, male: false, cut: true, activity: 2);
    expect(f.bmr, 10 * 60 + 6.25 * 165 - 5 * 28 - 161);
    expect(f.tdee, closeTo(f.bmr! * 1.55, 1e-9));
    expect(f.proteinGoal, 120);
  });

  test('строка про вес', () {
    expect(kcalVerdict(hasEntries: true, incomplete: false, kcalToday: 1800, tdee: 2000), 'скорее будешь терять вес');
    expect(kcalVerdict(hasEntries: true, incomplete: false, kcalToday: 2000, tdee: 2000), 'вес примерно на месте');
    expect(kcalVerdict(hasEntries: true, incomplete: false, kcalToday: 2200, tdee: 2000), 'скорее будешь набирать');
    expect(kcalVerdict(hasEntries: true, incomplete: true, kcalToday: 2200, tdee: 2000), 'ккал неполные, оценка грубая');
    expect(kcalVerdict(hasEntries: false, incomplete: false, kcalToday: 0, tdee: 2000), isNull);
  });

  test('сутки сбрасываются в 04:00 по Братиславе (зима и лето)', () {
    expect(dayKey(DateTime.utc(2026, 12, 5, 2, 59)), '2026-12-04'); // 03:59 CET
    expect(dayKey(DateTime.utc(2026, 12, 5, 3, 0)), '2026-12-05'); // 04:00 CET
    expect(dayKey(DateTime.utc(2026, 7, 1, 1, 59)), '2026-06-30'); // 03:59 CEST
    expect(dayKey(DateTime.utc(2026, 7, 1, 2, 0)), '2026-07-01'); // 04:00 CEST
    expect(bratislavaOffsetHours(DateTime.utc(2026, 3, 29, 0, 59)), 1);
    expect(bratislavaOffsetHours(DateTime.utc(2026, 3, 29, 1, 0)), 2);
    expect(bratislavaOffsetHours(DateTime.utc(2026, 10, 25, 1, 0)), 1);
  });

  test('поиск без диакритики и по-русски', () {
    expect(norm('Ryža Grécky Łosoś'), 'ryza grecky losos');
    expect(matchesGroups('Ryža dlhozrnná', queryGroups('ryza')), isTrue);
    expect(matchesGroups('Tvaroh jemný', queryGroups('творог')), isTrue);
    expect(matchesGroups('Grécky jogurt biely', queryGroups('греческий йогурт')), isTrue);
    expect(matchesGroups('Kuracie prsia', queryGroups('курица')), isTrue);
    expect(matchesGroups('Čerstvé vajcia L', queryGroups('яйца')), isTrue);
    expect(matchesGroups('Polotučné mlieko', queryGroups('молоко')), isTrue);
    expect(matchesGroups('Whey protein', queryGroups('протеин')), isTrue);
    expect(ftsQuery('ryza'), '"ryza"*');
    expect(onlineTerms('творог'), 'tvaroh');
    expect(isBarcode('8586000000000'), isTrue);
    expect(isBarcode('творог'), isFalse);
  });

  test('разбор Open Food Facts', () {
    final p = productFromOff({
      'code': '8586000000001',
      'product_name': 'Tvaroh jemný',
      'brands': 'Rajo, X',
      'nutriments': {'proteins_100g': 12.5, 'energy_100g': 418.4},
      'quantity': '250 g',
      'countries_tags': ['en:slovakia'],
    })!;
    expect(p.p100, 12.5);
    expect(p.kcal100, closeTo(100, 1e-9));
    expect(p.packG, 250);
    expect(p.brand, 'Rajo');
    expect(p.sk, 2);
    expect(productFromOff({'code': '1', 'nutriments': {}})!.p100, isNull);
  });
}
