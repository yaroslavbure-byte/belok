import 'package:flutter/material.dart';

import 'home.dart' show ink, muted, warmAccent, warmHero;
import 'off_api.dart';
import 'store.dart';
import 'update.dart';

/// Одна кнопка: проверить → поставить новую версию и/или скачать новую базу.
class UpdatePanel extends StatefulWidget {
  final Store store;
  const UpdatePanel({super.key, required this.store});
  @override
  State<UpdatePanel> createState() => _UpdatePanelState();
}

class _UpdatePanelState extends State<UpdatePanel> {
  bool checking = false;
  bool checked = false;

  @override
  void initState() {
    super.initState();
    _check();
  }

  Future<void> _check() async {
    setState(() => checking = true);
    await Updater.check();
    if (mounted) {
      setState(() {
        checking = false;
        checked = true;
      });
    }
  }

  Widget _btn(String text, VoidCallback? on) => Container(
        height: 48,
        decoration: BoxDecoration(gradient: const LinearGradient(colors: warmHero), borderRadius: BorderRadius.circular(16)),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: on,
            child: Center(child: Text(text, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 16))),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final s = widget.store;
    final i = Updater.info.value;
    final dbLine = s.off == null
        ? 'Большой базы нет — работает стартовая и твои продукты.'
        : 'В базе ${s.offCount()} товаров${s.kv('db_date') != null ? ' (база: ${s.kv('db_date')})' : ''}.';
    return Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const Text('Обновления', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: ink)),
      const SizedBox(height: 4),
      Text('Версия приложения: ${appBuild == 0 ? 'тестовая' : appBuild}', style: const TextStyle(color: muted)),
      Text(dbLine, style: const TextStyle(color: muted)),
      const SizedBox(height: 14),
      if (checking) const LinearProgressIndicator(color: warmAccent),
      if (checked && i == null)
        const Text('Не удалось проверить — нет интернета или обновления ещё не выложены.', style: TextStyle(color: muted)),
      if (i != null && !i.appNewer && !i.dbNewer(s))
        const Text('Всё свежее ✓', style: TextStyle(color: ink, fontWeight: FontWeight.w700)),
      if (i != null && i.appNewer) ...[
        _btn('Установить новую версию ${i.build}', Updater.progress.value != null ? null : () => Updater.installApp(i)),
        const SizedBox(height: 10),
      ],
      if (i != null && i.dbNewer(s)) ...[
        _btn('Скачать базу от ${i.dbDate}${i.dbCount > 0 ? ' (${i.dbCount} товаров)' : ''}',
            DbUpdater.running ? null : () => Updater.updateDb(s, i, onDone: () {
                  if (mounted) setState(() {});
                })),
        const SizedBox(height: 10),
      ],
      for (final (p, t) in [(Updater.progress, Updater.status), (DbUpdater.progress, DbUpdater.status)])
        ValueListenableBuilder<double?>(
          valueListenable: p,
          builder: (_, v, __) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            if (v != null) LinearProgressIndicator(value: v, color: warmAccent, minHeight: 6, borderRadius: BorderRadius.circular(3)),
            ValueListenableBuilder<String>(
              valueListenable: t,
              builder: (_, msg, __) =>
                  msg.isEmpty ? const SizedBox.shrink() : Padding(padding: const EdgeInsets.only(top: 6), child: Text(msg, style: const TextStyle(color: muted))),
            ),
          ]),
        ),
      const SizedBox(height: 8),
      TextButton(onPressed: checking ? null : _check, child: const Text('Проверить ещё раз')),
    ]);
  }
}
