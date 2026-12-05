import 'package:flutter/material.dart';

import 'home.dart' show ink, muted, warmBg;
import 'logic.dart';
import 'update_panel.dart';
import 'store.dart';

class SettingsPage extends StatefulWidget {
  final Store store;
  const SettingsPage({super.key, required this.store});
  @override
  State<SettingsPage> createState() => _SettingsPageState();
}

class _SettingsPageState extends State<SettingsPage> {
  Store get s => widget.store;
  late final weight = TextEditingController(text: s.kv('weight') ?? '');
  late final height = TextEditingController(text: s.kv('height') ?? '');
  late final age = TextEditingController(text: s.kv('age') ?? '');

  @override
  void dispose() {
    for (final c in [weight, height, age]) {
      c.dispose();
    }
    super.dispose();
  }

  void _set(String k, String v) => setState(() => s.setKv(k, v.trim().isEmpty ? null : v.trim().replaceAll(',', '.')));

  Widget _num(String label, TextEditingController c, String k, String suffix) => Expanded(
        child: TextField(
          controller: c,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          onChanged: (v) => _set(k, v),
          decoration: InputDecoration(
            labelText: label,
            suffixText: suffix,
            filled: true,
            fillColor: Colors.white,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
          ),
        ),
      );

  Widget _seg<T>(List<(T, String)> items, T value, void Function(T) on) => SizedBox(
        width: double.infinity,
        child: SegmentedButton<T>(
          showSelectedIcon: false,
          segments: [for (final i in items) ButtonSegment(value: i.$1, label: Text(i.$2))],
          selected: {value},
          onSelectionChanged: (v) => on(v.first),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final p = s.profile();
    final male = s.kv('male') != '0';
    final cut = s.kv('cut') == '1';
    final act = int.tryParse(s.kv('activity') ?? '') ?? 1;
    const gap = SizedBox(height: 14);
    return Scaffold(
      backgroundColor: warmBg,
      appBar: AppBar(backgroundColor: warmBg, surfaceTintColor: Colors.transparent, title: const Text('Настройки', style: TextStyle(fontWeight: FontWeight.w800))),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 460),
          child: ListView(padding: const EdgeInsets.all(16), children: [
            Row(children: [
              _num('Вес', weight, 'weight', 'кг'),
              const SizedBox(width: 8),
              _num('Рост', height, 'height', 'см'),
              const SizedBox(width: 8),
              _num('Возраст', age, 'age', ''),
            ]),
            gap,
            _seg<bool>(const [(true, 'Мужчина'), (false, 'Женщина')], male, (v) => _set('male', v ? '1' : '0')),
            gap,
            _seg<bool>(const [(false, 'Держать'), (true, 'Сушка')], cut, (v) => _set('cut', v ? '1' : '0')),
            gap,
            _seg<int>(const [(0, 'Сидя'), (1, 'Обычно'), (2, 'Тренировки')], act, (v) => _set('activity', '$v')),
            gap,
            Text(
              p == null
                  ? 'Укажи вес — посчитаю норму белка.'
                  : 'Норма белка: ${p.proteinGoal.round()} г/день'
                      '${p.tdee != null ? ' · расход ≈ ${p.tdee!.round()} ккал' : ' · для ккал нужны рост и возраст'}',
              style: const TextStyle(color: ink, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 28),
            UpdatePanel(store: s),
            const SizedBox(height: 32),
            const Text('База: Open Food Facts · USDA FoodData Central', style: TextStyle(color: muted, fontSize: 12)),
          ]),
        ),
      ),
    );
  }
}
