import 'dart:async';

import 'package:flutter/material.dart';

import 'home.dart' show ink, muted, warmAccent, warmBg;
import 'logic.dart';
import 'off_api.dart';
import 'store.dart';

/// Поиск с двух букв, мгновенно по локальной базе, не больше 20 строк.
/// Возвращает Product, [manual] или строку-штрихкод.
class SearchPage extends StatefulWidget {
  static const manual = '__manual__';
  final Store store;
  const SearchPage({super.key, required this.store});
  @override
  State<SearchPage> createState() => _SearchPageState();
}

class _SearchPageState extends State<SearchPage> {
  final ctl = TextEditingController();
  List<Product> results = [];
  bool online = false;
  Timer? _debounce;
  int _gen = 0;

  @override
  void dispose() {
    _debounce?.cancel();
    ctl.dispose();
    super.dispose();
  }

  void _onChanged(String q) {
    _debounce?.cancel();
    final gen = ++_gen;
    final t = q.trim();
    if (t.length < 2 || isBarcode(t)) {
      setState(() {
        results = [];
        online = false;
      });
      return;
    }
    final local = widget.store.search(t);
    setState(() {
      results = local;
      online = false;
    });
    // онлайн только если локально мало совпадений
    if (local.length >= 5 || t.length < 3) return;
    _debounce = Timer(const Duration(milliseconds: 700), () async {
      setState(() => online = true);
      final more = await OffApi.search(t);
      if (!mounted || gen != _gen) return;
      final seen = {for (final p in results) p.barcode ?? p.key};
      setState(() {
        online = false;
        results = [...results, ...more.where((p) => seen.add(p.barcode ?? p.key))].take(20).toList();
      });
    });
  }

  void _pick(Product p) {
    widget.store.cacheProduct(p); // онлайн-находка остаётся офлайн
    Navigator.pop(context, p);
  }

  @override
  Widget build(BuildContext context) {
    final q = ctl.text.trim();
    return Scaffold(
      backgroundColor: warmBg,
      appBar: AppBar(
        backgroundColor: warmBg,
        surfaceTintColor: Colors.transparent,
        titleSpacing: 0,
        title: TextField(
          controller: ctl,
          autofocus: true,
          onChanged: _onChanged,
          textInputAction: TextInputAction.search,
          onSubmitted: (v) {
            if (isBarcode(v)) Navigator.pop(context, v.trim());
          },
          style: const TextStyle(fontSize: 18),
          decoration: const InputDecoration(
            hintText: 'творог, vajcia, skyr…',
            border: InputBorder.none,
          ),
        ),
        actions: [
          if (q.isNotEmpty)
            IconButton(
              icon: const Icon(Icons.close_rounded),
              onPressed: () {
                ctl.clear();
                _onChanged('');
              },
            ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 460),
          child: ListView(children: [
            ListTile(
              leading: const Icon(Icons.edit_note_rounded, color: warmAccent),
              title: const Text('Ввести с упаковки', style: TextStyle(fontWeight: FontWeight.w600)),
              subtitle: const Text('белок на 100 г — и в «мои продукты»'),
              onTap: () => Navigator.pop(context, SearchPage.manual),
            ),
            if (isBarcode(q))
              ListTile(
                leading: const Icon(Icons.qr_code_rounded, color: warmAccent),
                title: Text('Штрихкод $q'),
                onTap: () => Navigator.pop(context, q),
              ),
            if (online) const LinearProgressIndicator(minHeight: 2, color: warmAccent),
            if (q.length >= 2 && !isBarcode(q) && results.isEmpty && !online)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Text('Ничего не нашлось. Введи с упаковки — запомню.', style: TextStyle(color: muted)),
              ),
            for (final p in results)
              ListTile(
                onTap: () => _pick(p),
                title: Text(p.name, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: ink)),
                subtitle: Text(
                  [if (p.mine) 'моё', if (p.brand != null) p.brand!].join(' · '),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(color: muted),
                ),
                trailing: p.p100 == null
                    ? const Text('нет белка', style: TextStyle(color: muted))
                    : Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
                        Text('${fmt1(p.p100!)} г', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                        const Text('на 100 г', style: TextStyle(fontSize: 11, color: muted)),
                      ]),
              ),
          ]),
        ),
      ),
    );
  }
}
