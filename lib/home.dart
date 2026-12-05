import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'keypad.dart';
import 'logic.dart';
import 'off_api.dart';
import 'scanner_page.dart';
import 'search_page.dart';
import 'settings_page.dart';
import 'store.dart';
import 'update.dart';
import 'update_panel.dart';

const ink = Color(0xFF231B2E);
const muted = Color(0xFF7D7290);
const warmBg = Color(0xFFFFF1E8);
const warmAccent = Color(0xFFFF6A3D);
const doneBg = Color(0xFFE6FAF1);
const doneAccent = Color(0xFF14B87A);

// фон и герой: тёплые, пока белок не добран; зелёно-бирюзовые, когда норма закрыта
const warmBgGrad = [Color(0xFFFFF1E6), Color(0xFFFFE4F0)];
const doneBgGrad = [Color(0xFFE5FBF1), Color(0xFFDFF3FF)];
const warmHero = [Color(0xFFFF9A3C), Color(0xFFFF4F8B)];
const doneHero = [Color(0xFF1FCB8E), Color(0xFF14A3E0)];
const pastels = [
  Color(0xFFFFE2CC), Color(0xFFFFD7EA), Color(0xFFE2DBFF), Color(0xFFD3EFFF), Color(0xFFD5F7E3), Color(0xFFFFF0BF),
];
const pastelInk = [
  Color(0xFFB4531D), Color(0xFFB0306E), Color(0xFF5B45C2), Color(0xFF1F78B0), Color(0xFF1E8A52), Color(0xFF9A7400),
];

final bool scannerSupported = Platform.isAndroid || Platform.isIOS;

class HomePage extends StatefulWidget {
  final Store store;
  const HomePage({super.key, required this.store});
  @override
  State<HomePage> createState() => HomeState();
}

class HomeState extends State<HomePage> with WidgetsBindingObserver {
  Store get s => widget.store;

  Product? cur; // выбранный продукт
  bool manual = false; // ввод с упаковки: белок/100 г редактируется
  bool direct = false; // «просто белок»: вводят сразу граммы белка
  String? pendingBarcode; // штрихкод, к которому привяжется ручной ввод
  String grams = '', p100 = '', kcal100 = '';
  int field = 0; // куда пишет клавиатура: 0 граммы, 1 белок/100, 2 ккал/100
  int? editingId; // правка записи из списка дня
  bool looking = false;
  bool fresh = false; // значение подставлено — первая цифра заменит его, а не допишется
  final nameCtl = TextEditingController();
  final keyFocus = FocusNode();

  late String day;
  List<Entry> today = [];
  List<Recent> recent = [];
  Profile? profile;
  Timer? _tick;
  Timer? _undoTimer;
  String? undoText;
  VoidCallback? _undo;

  @override
  void initState() {
    super.initState();
    day = dayKey(DateTime.now());
    s.pruneEntries(day);
    _reload();
    WidgetsBinding.instance.addObserver(this);
    _tick = Timer.periodic(const Duration(minutes: 1), (_) => _checkDay());
    WidgetsBinding.instance.addPostFrameCallback((_) => _checkUpdates());
  }

  @override
  void dispose() {
    _tick?.cancel();
    _undoTimer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    nameCtl.dispose();
    keyFocus.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _checkDay();
  }

  void _checkDay() {
    final d = dayKey(DateTime.now());
    if (d == day) return;
    day = d;
    s.pruneEntries(day);
    _reload();
  }

  void _reload() => setState(() {
        today = s.entries(day);
        recent = s.recent();
        profile = s.profile();
      });

  // ---------- вычисления ----------

  double? get _g => parseNum(grams);
  double? get _p => direct ? 100 : (manual ? parseNum(p100) : cur?.p100);
  double? get _k => direct ? null : (manual ? parseNum(kcal100) : cur?.kcal100);
  double get portion => (_g != null && _p != null) ? portionProtein(_g!, _p!) : 0;
  double get todayProtein => today.fold(0.0, (a, e) => a + e.protein);
  double get todayKcal => today.fold(0.0, (a, e) => a + (e.kcal ?? 0));
  bool get canRecord => (_g ?? 0) > 0 && _p != null && (direct || manual || cur != null);
  double? get remaining => profile == null ? null : profile!.proteinGoal - todayProtein;
  bool get done => remaining != null && remaining! <= 0;

  // ---------- ввод ----------

  String get _active => field == 0 ? grams : (field == 1 ? p100 : kcal100);

  void _setActive(String v) => setState(() {
        if (field == 0) {
          grams = v;
        } else if (field == 1) {
          p100 = v;
        } else {
          kcal100 = v;
        }
      });

  bool _valid(String v) {
    final parts = v.split(',');
    if (parts[0].length > 4 || (parts.length > 1 && parts[1].length > 1)) return false;
    final n = parseNum(v) ?? 0;
    return field == 0 ? n <= 5000 : (field == 1 ? n <= 100 : n <= 900);
  }

  void key(String k) {
    FocusManager.instance.primaryFocus?.unfocus();
    keyFocus.requestFocus();
    var v = _active;
    if (fresh && k != '⌫') v = '';
    fresh = false;
    if (k == '⌫') {
      if (v.isNotEmpty) v = v.substring(0, v.length - 1);
    } else if (k == ',') {
      if (v.contains(',')) return;
      v = v.isEmpty ? '0,' : '$v,';
    } else {
      final next = (v == '0' ? '' : v) + k;
      if (!_valid(next)) return;
      v = next;
    }
    _setActive(v);
  }

  void _addGrams(double d) => setState(() {
        field = 0;
        fresh = true;
        grams = fmt1(((parseNum(grams) ?? 0) + d).clamp(0, 5000).toDouble());
      });

  void select(Product p, {double? lastGrams}) => setState(() {
        direct = false;
        editingId = null;
        pendingBarcode = null;
        cur = p;
        if (p.p100 == null) {
          _toManual(p); // в базе нет белка — сразу два поля, как с упаковки
        } else {
          manual = false;
          field = 0;
        }
        final lg = lastGrams ?? s.lastGrams(p.key);
        grams = lg != null && lg > 0 ? fmt1(lg) : '';
        fresh = true;
      });

  void _toManual(Product? base, {String? barcode}) {
    manual = true;
    editingId = null;
    pendingBarcode = barcode ?? base?.barcode;
    p100 = base?.p100 != null ? fmt1(base!.p100!) : '';
    kcal100 = base?.kcal100 != null ? fmt1(base!.kcal100!.roundToDouble()) : '';
    nameCtl.text = base?.name ?? '';
    field = p100.isEmpty ? 1 : 0;
    fresh = true;
  }

  void startDirect() => setState(() {
        clearFields();
        direct = true;
        field = 0;
      });

  void startManual({Product? base, String? barcode}) => setState(() {
        direct = false;
        cur = base;
        _toManual(base, barcode: barcode);
      });

  void clear() => setState(clearFields);

  void clearFields() {
        direct = false;
        cur = null;
        manual = false;
        pendingBarcode = null;
        editingId = null;
        grams = p100 = kcal100 = '';
        nameCtl.clear();
        field = 0;
        fresh = false;
  }

  Future<void> record() async {
    if (!canRecord) return;
    final g = _g!, p = _p!;
    var prod = cur;
    if (direct) prod = const Product(key: 'direct', name: 'Белок (без продукта)', p100: 100);
    if (manual) {
      final typed = nameCtl.text.trim();
      final name = typed.isNotEmpty ? typed : (cur?.name ?? (pendingBarcode != null ? 'Товар $pendingBarcode' : 'С упаковки'));
      prod = s.saveMine(barcode: pendingBarcode, name: name, brand: cur?.brand, p100: p, kcal100: _k, packG: cur?.packG);
    }
    if (editingId != null) {
      s.updateEntryGrams(editingId!, g);
      clear();
      _reload();
      return;
    }
    final id = s.addEntry(prod!, g);
    if (!direct) s.touchRecent(prod, g);
    HapticFeedback.lightImpact();
    clear();
    _reload();
    _snack('Записано ${fmt1(portionProtein(g, p))} г белка', () {
      s.deleteEntry(id);
      _reload();
    });
  }

  /// Короткая отмена на 5 секунд — сверху, чтобы не закрывать клавиатуру и кнопку.
  void _snack(String text, VoidCallback undo) {
    _undoTimer?.cancel();
    setState(() {
      undoText = text;
      _undo = undo;
    });
    _undoTimer = Timer(const Duration(seconds: 5), () {
      if (mounted) setState(() => undoText = null);
    });
  }

  void _doUndo() {
    _undoTimer?.cancel();
    _undo?.call();
    setState(() => undoText = null);
  }

  // ---------- три пути ----------

  Future<void> openSearch() async {
    final r = await Navigator.of(context).push<Object>(MaterialPageRoute(builder: (_) => SearchPage(store: s)));
    if (!mounted || r == null) return;
    if (r is Product) {
      select(s.resolve(r));
    } else if (r == SearchPage.manual) {
      startManual();
    } else if (r is String) {
      await handleBarcode(r);
    }
  }

  Future<void> openScanner() async {
    final code = await Navigator.of(context).push<String>(MaterialPageRoute(builder: (_) => const ScannerPage()));
    if (code != null && mounted) await handleBarcode(code);
  }

  /// Локально мгновенно; если нет — один запрос в OFF; если и там нет или нет белка — два поля, и запомним.
  Future<void> handleBarcode(String code) async {
    var p = s.byBarcode(code);
    if (p == null) {
      setState(() => looking = true);
      p = await OffApi.fetch(code);
      if (!mounted) return;
      setState(() => looking = false);
      if (p != null) s.cacheProduct(p);
    }
    if (p != null && p.p100 != null) {
      select(p);
    } else {
      startManual(base: p, barcode: code);
    }
  }

  void _editEntry(Entry e) => setState(() {
        cur = Product(key: e.pkey, name: e.name, p100: e.p100, kcal100: e.kcal100);
        manual = false;
        direct = false;
        pendingBarcode = null;
        grams = fmt1(e.grams);
        field = 0;
        fresh = true;
        editingId = e.id;
      });

  Future<void> _openSettings() async {
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => SettingsPage(store: s)));
    if (mounted) _reload();
  }

  void _chooseManual() => showModalBottomSheet<void>(
        context: context,
        showDragHandle: true,
        backgroundColor: Colors.white,
        builder: (ctx) => SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              _choice(ctx, Icons.bolt_rounded, 'Просто белок', 'Знаю, сколько граммов белка съел — например, 30', pastels[1], pastelInk[1], startDirect),
              const SizedBox(height: 10),
              _choice(ctx, Icons.inventory_2_rounded, 'С упаковки', 'Белок на 100 г + граммы, запомню продукт', pastels[2], pastelInk[2], () => startManual()),
            ]),
          ),
        ),
      );

  Widget _choice(BuildContext ctx, IconData icon, String title, String sub, Color bg, Color fg, VoidCallback go) => Material(
        color: bg,
        borderRadius: BorderRadius.circular(20),
        child: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: () {
            Navigator.pop(ctx);
            go();
          },
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(children: [
              Icon(icon, color: fg, size: 32),
              const SizedBox(width: 14),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(title, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: fg)),
                  Text(sub, style: TextStyle(color: fg.withValues(alpha: 0.8))),
                ]),
              ),
            ]),
          ),
        ),
      );

  Future<void> _checkUpdates() async {
    await Updater.check();
    if (mounted) setState(() {});
  }

  void _openUpdates() => showModalBottomSheet<void>(
        context: context,
        showDragHandle: true,
        backgroundColor: Colors.white,
        builder: (_) => Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 24), child: UpdatePanel(store: s)),
      ).then((_) {
        if (mounted) setState(() {});
      });

  // ---------- список дня ----------

  void _openToday() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheet) => ConstrainedBox(
          constraints: BoxConstraints(maxHeight: MediaQuery.of(ctx).size.height * 0.75),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Row(children: [
                const Text('Сегодня', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
                const Spacer(),
                Text('${fmt1(todayProtein)} г белка · ${todayKcal.round()} ккал', style: const TextStyle(color: muted)),
              ]),
            ),
            if (today.isEmpty)
              const Padding(padding: EdgeInsets.all(32), child: Text('Пока пусто', style: TextStyle(color: muted))),
            Flexible(
              child: ListView(shrinkWrap: true, children: [
                for (final e in today)
                  Dismissible(
                    key: ValueKey(e.id),
                    direction: DismissDirection.endToStart,
                    background: Container(
                      color: const Color(0xFFE5484D),
                      alignment: Alignment.centerRight,
                      padding: const EdgeInsets.only(right: 24),
                      child: const Icon(Icons.delete_outline, color: Colors.white),
                    ),
                    onDismissed: (_) {
                      s.deleteEntry(e.id);
                      _reload();
                      setSheet(() {});
                      _snack('Удалено: ${e.name}', () {
                        s.restoreEntry(e);
                        _reload();
                      });
                    },
                    child: ListTile(
                      title: Text(e.name, maxLines: 1, overflow: TextOverflow.ellipsis),
                      subtitle: Text('${fmt1(e.grams)} г · ${fmt1(e.p100)} г/100 г', style: const TextStyle(color: muted)),
                      trailing: Text('${fmt1(e.protein)} г', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                      onTap: () {
                        Navigator.pop(ctx);
                        _editEntry(e);
                      },
                    ),
                  ),
              ]),
            ),
            const Padding(
              padding: EdgeInsets.fromLTRB(20, 4, 20, 16),
              child: Text('Свайп влево — удалить, тап — поправить граммы', style: TextStyle(color: muted, fontSize: 12)),
            ),
          ]),
        ),
      ),
    );
  }

  // ---------- клавиатура компьютера (Windows) ----------

  KeyEventResult _onKey(FocusNode node, KeyEvent e) {
    if (e is! KeyDownEvent && e is! KeyRepeatEvent) return KeyEventResult.ignored;
    if (FocusManager.instance.primaryFocus != keyFocus) return KeyEventResult.ignored; // печатают имя
    final ch = e.character;
    if (ch != null && RegExp(r'^[0-9]$').hasMatch(ch)) {
      key(ch);
    } else if (ch == ',' || ch == '.') {
      key(',');
    } else if (e.logicalKey == LogicalKeyboardKey.backspace) {
      key('⌫');
    } else if (e.logicalKey == LogicalKeyboardKey.enter || e.logicalKey == LogicalKeyboardKey.numpadEnter) {
      record();
    } else {
      return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  // ---------- UI ----------

  BoxDecoration _card([Color c = Colors.white]) => BoxDecoration(
        color: c,
        borderRadius: BorderRadius.circular(20),
        boxShadow: const [BoxShadow(color: Color(0x14000000), blurRadius: 12, offset: Offset(0, 4))],
      );

  @override
  Widget build(BuildContext context) {
    final accent = done ? doneAccent : warmAccent;
    return AnimatedContainer(
      duration: const Duration(milliseconds: 700),
      decoration: BoxDecoration(
        gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: done ? doneBgGrad : warmBgGrad),
      ),
      child: Focus(
        focusNode: keyFocus,
        autofocus: true,
        onKeyEvent: _onKey,
        child: Scaffold(
          backgroundColor: Colors.transparent,
          body: SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 460),
                child: LayoutBuilder(builder: (context, c) {
                  final keypadH = (c.maxHeight * 0.31).clamp(196.0, 290.0);
                  return Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    child: Column(children: [
                      ValueListenableBuilder<double?>(
                        valueListenable: DbUpdater.progress,
                        builder: (_, v, __) => v == null
                            ? const SizedBox(height: 3)
                            : LinearProgressIndicator(value: v, minHeight: 3, color: accent, backgroundColor: Colors.transparent),
                      ),
                      _topBar(accent),
                      Expanded(child: _hero()),
                      const SizedBox(height: 10),
                      if (!manual && recent.isNotEmpty) ...[_recentRow(), const SizedBox(height: 8)],
                      _productRow(accent),
                      const SizedBox(height: 8),
                      manual ? _manualFields(accent) : _gramsRow(accent),
                      const SizedBox(height: 8),
                      SizedBox(height: keypadH, child: Keypad(onKey: key, onClear: () => _setActive(''))),
                      const SizedBox(height: 8),
                      _recordButton(),
                      const SizedBox(height: 10),
                    ]),
                  );
                }),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _topBar(Color accent) {
    final news = Updater.hasNews(s);
    return SizedBox(
      height: 48,
      child: Row(children: [
        Material(
          color: Colors.white.withValues(alpha: 0.8),
          shape: const StadiumBorder(),
          child: InkWell(
            customBorder: const StadiumBorder(),
            onTap: _openToday,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Icon(Icons.restaurant_rounded, size: 18, color: accent),
                const SizedBox(width: 6),
                Text(today.isEmpty ? 'Сегодня' : 'Сегодня · ${today.length}',
                    style: const TextStyle(color: ink, fontWeight: FontWeight.w600)),
              ]),
            ),
          ),
        ),
        Expanded(
          child: Center(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 200),
              child: undoText == null
                  ? const SizedBox.shrink()
                  : Tooltip(
                      message: undoText!,
                      child: ActionChip(
                        key: ValueKey(undoText),
                        avatar: Icon(Icons.undo_rounded, size: 18, color: accent),
                        label: const Text('Отменить', style: TextStyle(fontWeight: FontWeight.w700)),
                        onPressed: _doUndo,
                        backgroundColor: Colors.white,
                        side: BorderSide.none,
                        shape: const StadiumBorder(),
                      ),
                    ),
            ),
          ),
        ),
        IconButton(
          onPressed: _openUpdates,
          tooltip: news ? 'Есть обновление' : 'Обновить',
          icon: Badge(
            isLabelVisible: news,
            backgroundColor: const Color(0xFFFF3B6B),
            child: const Icon(Icons.system_update_alt_rounded, color: ink),
          ),
        ),
        IconButton(onPressed: _openSettings, icon: const Icon(Icons.tune_rounded, color: ink), tooltip: 'Настройки'),
      ]),
    );
  }

  /// Челлендж дня: сколько белка уже съедено, человечек бежит к флажку, взял норму — зелёная галочка.
  Widget _hero() {
    final k = _k;
    final portionKcal = (_g != null && k != null) ? (_g! * k / 100).round() : null;
    final verdict = kcalVerdict(
      hasEntries: today.isNotEmpty,
      incomplete: today.any((e) => e.kcal100 == null),
      kcalToday: todayKcal,
      tdee: profile?.tdee,
    );
    final rem = remaining;
    final goal = profile?.proteinGoal;
    const white70 = Color(0xB3FFFFFF);
    return AnimatedContainer(
      duration: const Duration(milliseconds: 700),
      width: double.infinity,
      decoration: BoxDecoration(
        gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: done ? doneHero : warmHero),
        borderRadius: BorderRadius.circular(32),
        boxShadow: [BoxShadow(color: (done ? doneHero : warmHero).last.withValues(alpha: 0.35), blurRadius: 24, offset: const Offset(0, 10))],
      ),
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 14),
      child: FittedBox(
        fit: BoxFit.scaleDown,
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Text('съедено белка сегодня', style: TextStyle(color: white70, fontSize: 14, fontWeight: FontWeight.w600)),
          Row(crossAxisAlignment: CrossAxisAlignment.baseline, textBaseline: TextBaseline.alphabetic, children: [
            Text(
              fmt1(todayProtein),
              style: const TextStyle(
                fontSize: 88,
                height: 1.05,
                fontWeight: FontWeight.w900,
                color: Colors.white,
                letterSpacing: -3,
                fontFeatures: [FontFeature.tabularFigures()],
              ),
            ),
            const SizedBox(width: 6),
            Text(goal == null ? 'г' : '/ ${goal.round()} г',
                style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800, color: white70)),
          ]),
          const SizedBox(height: 6),
          if (goal == null)
            GestureDetector(
              onTap: _openSettings,
              child: const Text('Укажи вес — поставлю цель', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: Colors.white)),
            )
          else if (done)
            _goalDone()
          else
            _track(todayProtein / goal, (todayProtein + portion) / goal),
          const SizedBox(height: 8),
          Text(
            rem == null
                ? ''
                : rem > 0
                    ? (portion > 0 ? '+${fmt1(portion)} г в порции · останется ${fmt1((rem - portion).clamp(0, 9999).toDouble())} г' : 'ещё ${rem.ceil()} г до цели')
                    : (portion > 0 ? '+${fmt1(portion)} г в порции' : 'Цель на сегодня взята!'),
            style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.white),
          ),
          const SizedBox(height: 6),
          Text('порция ${portionKcal ?? '—'} ккал · сегодня ${todayKcal.round()} ккал', style: const TextStyle(color: white70, fontSize: 12)),
          if (verdict != null) Text(verdict, style: const TextStyle(color: white70, fontSize: 12)),
        ]),
      ),
    );
  }

  /// Дорожка: заливка — съеденное, светлая полоса — эта порция, человечек на текущем месте, флажок — цель.
  Widget _track(double now, double withPortion) {
    const w = 270.0, h = 52.0, runner = 34.0;
    final a = now.clamp(0.0, 1.0), b = withPortion.clamp(0.0, 1.0);
    return SizedBox(
      width: w + 36,
      height: h,
      child: Stack(clipBehavior: Clip.none, children: [
        Positioned(left: 0, top: h - 14, width: w, height: 10, child: _bar(1, Colors.white.withValues(alpha: 0.28))),
        Positioned(left: 0, top: h - 14, width: w, height: 10, child: _bar(b, Colors.white.withValues(alpha: 0.5))),
        Positioned(left: 0, top: h - 14, width: w, height: 10, child: _bar(a, Colors.white)),
        Positioned(left: w + 2, top: 2, child: const Icon(Icons.sports_score_rounded, color: Colors.white, size: 34)),
        AnimatedPositioned(
          duration: const Duration(milliseconds: 600),
          curve: Curves.easeOutBack,
          left: (w * a - runner / 2).clamp(-6.0, w - runner / 2),
          top: 0,
          child: const Icon(Icons.directions_run_rounded, color: Colors.white, size: runner),
        ),
      ]),
    );
  }

  Widget _bar(double frac, Color c) => Align(
        alignment: Alignment.centerLeft,
        child: AnimatedFractionallySizedBox(
          duration: const Duration(milliseconds: 600),
          widthFactor: frac,
          child: Container(decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(5))),
        ),
      );

  Widget _goalDone() => TweenAnimationBuilder<double>(
        tween: Tween(begin: 0.4, end: 1),
        duration: const Duration(milliseconds: 700),
        curve: Curves.elasticOut,
        builder: (_, v, child) => Transform.scale(scale: v, child: child),
        child: Container(
          width: 64,
          height: 64,
          decoration: const BoxDecoration(
            color: Colors.white,
            shape: BoxShape.circle,
            boxShadow: [BoxShadow(color: Color(0x33000000), blurRadius: 12, offset: Offset(0, 4))],
          ),
          child: const Icon(Icons.check_rounded, color: doneAccent, size: 46, semanticLabel: 'Цель взята'),
        ),
      );

  Widget _recentRow() => SizedBox(
        height: 52,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          itemCount: recent.length,
          separatorBuilder: (_, __) => const SizedBox(width: 8),
          itemBuilder: (_, i) {
            final r = recent[i];
            final ci = r.product.name.hashCode.abs() % pastels.length;
            return Material(
              color: pastels[ci],
              borderRadius: BorderRadius.circular(16),
              child: InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: () => select(s.resolve(r.product), lastGrams: r.grams),
                child: Container(
                  width: 132,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [
                    Text(r.product.name,
                        maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontWeight: FontWeight.w700, color: pastelInk[ci])),
                    Text('${fmt1(r.grams)} г · ${fmt1(r.product.p100 ?? 0)}/100',
                        style: TextStyle(color: pastelInk[ci].withValues(alpha: 0.75), fontSize: 12), maxLines: 1),
                  ]),
                ),
              ),
            );
          },
        ),
      );

  Widget _productRow(Color accent) {
    final Widget main;
    if (looking) {
      main = _pill(child: Row(children: [
        SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: accent)),
        const SizedBox(width: 12),
        const Text('Ищу товар…', style: TextStyle(color: muted)),
      ]));
    } else if (cur == null && !manual && !direct) {
      main = _pill(
        onTap: openSearch,
        child: Row(children: [
          Icon(Icons.search_rounded, color: accent),
          const SizedBox(width: 10),
          const Expanded(child: Text('Найти продукт', style: TextStyle(color: muted, fontSize: 16, fontWeight: FontWeight.w500))),
        ]),
      );
    } else {
      final title = direct ? 'Просто белок' : (manual ? (cur?.name ?? 'С упаковки') : cur!.name);
      final sub = direct
          ? 'без продукта — вводи сразу граммы белка'
          : manual
          ? (pendingBarcode != null ? 'штрихкод $pendingBarcode — запомню' : 'сохраню в «мои продукты»')
          : '${fmt1(cur!.p100!)} г белка / 100 г${cur!.brand != null ? ' · ${cur!.brand}' : ''}';
      main = _pill(
        onTap: editingId == null && !direct ? openSearch : null,
        child: Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
              Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: ink)),
              Text(sub, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: muted, fontSize: 12)),
            ]),
          ),
          if (!manual && !direct && editingId == null)
            TextButton(
              onPressed: () {
                startManual(base: cur, barcode: cur?.barcode);
                setState(() => field = 1);
              },
              style: TextButton.styleFrom(foregroundColor: accent, padding: const EdgeInsets.symmetric(horizontal: 8)),
              child: const Text('на упаковке\nдругое', textAlign: TextAlign.center, style: TextStyle(fontSize: 11, height: 1.1, fontWeight: FontWeight.w700)),
            ),
          IconButton(onPressed: clear, icon: const Icon(Icons.close_rounded, color: muted), tooltip: 'Сбросить'),
        ]),
      );
    }
    return SizedBox(
      height: 56,
      child: Row(children: [
        Expanded(child: main),
        if (cur == null && !manual && !direct) ...[
          const SizedBox(width: 8),
          _roundBtn(Icons.edit_note_rounded, 'Ввести вручную', _chooseManual, const [Color(0xFFB9A6FF), Color(0xFF7C5CFF)]),
        ],
        if (scannerSupported) ...[
          const SizedBox(width: 8),
          _roundBtn(Icons.qr_code_scanner_rounded, 'Сканировать штрихкод', openScanner, done ? doneHero : warmHero),
        ],
      ]),
    );
  }

  Widget _pill({required Widget child, VoidCallback? onTap}) => Container(
        decoration: _card(),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(20),
            onTap: onTap,
            child: Container(
              height: 56,
              alignment: Alignment.centerLeft,
              padding: const EdgeInsets.only(left: 16, right: 4),
              child: child,
            ),
          ),
        ),
      );

  Widget _roundBtn(IconData icon, String tip, VoidCallback onTap, List<Color> grad) => Tooltip(
        message: tip,
        child: Container(
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: grad, begin: Alignment.topLeft, end: Alignment.bottomRight),
            borderRadius: BorderRadius.circular(20),
            boxShadow: [BoxShadow(color: grad.last.withValues(alpha: 0.35), blurRadius: 12, offset: const Offset(0, 4))],
          ),
          child: Material(
            color: Colors.transparent,
            child: InkWell(
              borderRadius: BorderRadius.circular(20),
              onTap: onTap,
              child: SizedBox(width: 62, height: 56, child: Icon(icon, color: Colors.white, size: 30, semanticLabel: tip)),
            ),
          ),
        ),
      );

  Widget _numField(String label, String value, int idx, Color accent, {double size = 40}) {
    final active = field == idx;
    return GestureDetector(
      onTap: () => setState(() {
        field = idx;
        fresh = true;
        FocusManager.instance.primaryFocus?.unfocus();
        keyFocus.requestFocus();
      }),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 2),
        decoration: _card().copyWith(border: Border.all(color: active ? accent : Colors.transparent, width: 2)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [
          Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: active ? accent : muted, fontSize: 12, fontWeight: FontWeight.w600)),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Container(
              decoration: BoxDecoration(
                color: active && fresh && value.isNotEmpty ? accent.withValues(alpha: 0.16) : null,
                borderRadius: BorderRadius.circular(6),
              ),
              child: Text(
                value.isEmpty ? '0' : value,
                maxLines: 1,
                style: TextStyle(
                  fontSize: size,
                  height: 1.1,
                  fontWeight: FontWeight.w800,
                  color: value.isEmpty ? Colors.black26 : ink,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ),
          ),
        ]),
      ),
    );
  }

  Widget _quick() {
    Widget chip(String t, int ci, VoidCallback f) => Material(
          color: pastels[ci],
          borderRadius: BorderRadius.circular(14),
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: f,
            child: SizedBox(
              width: 64,
              height: 30,
              child: Center(child: Text(t, style: TextStyle(fontWeight: FontWeight.w800, color: pastelInk[ci]))),
            ),
          ),
        );
    return Column(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
      chip(direct ? '+10' : '+50', 2, () => _addGrams(direct ? 10 : 50)),
      chip(direct ? '+25' : '+100', 3, () => _addGrams(direct ? 25 : 100)),
    ]);
  }

  Widget _gramsRow(Color accent) {
    final pack = cur?.packG;
    return SizedBox(
      height: 66,
      child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Expanded(child: _numField(direct ? 'Сколько белка съел, г' : 'Граммы', grams, 0, accent, size: 36)),
        const SizedBox(width: 8),
        _quick(),
        if (pack != null) ...[
          const SizedBox(width: 8),
          Material(
            color: pastels[4],
            borderRadius: BorderRadius.circular(14),
            child: InkWell(
              borderRadius: BorderRadius.circular(14),
              onTap: () => setState(() {
                field = 0;
                fresh = true;
                grams = fmt1(pack.clamp(0, 5000).toDouble());
              }),
              child: SizedBox(
                width: 72,
                child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Text('вся пачка', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: pastelInk[4])),
                  Text('${fmt1(pack)} г', style: TextStyle(fontSize: 12, color: pastelInk[4])),
                ]),
              ),
            ),
          ),
        ],
      ]),
    );
  }

  Widget _manualFields(Color accent) => Column(children: [
        SizedBox(
          height: 66,
          child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Expanded(child: _numField('Белок на 100 г', p100, 1, accent, size: 34)),
            const SizedBox(width: 8),
            Expanded(child: _numField('Граммы', grams, 0, accent, size: 34)),
            const SizedBox(width: 8),
            _quick(),
          ]),
        ),
        const SizedBox(height: 8),
        SizedBox(
          height: 48,
          child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(width: 140, child: _numField('ккал/100 г, необяз.', kcal100, 2, accent, size: 18)),
            const SizedBox(width: 8),
            Expanded(
              child: TextField(
                controller: nameCtl,
                textCapitalization: TextCapitalization.sentences,
                decoration: InputDecoration(
                  hintText: 'Имя (необязательно)',
                  filled: true,
                  fillColor: Colors.white,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(20), borderSide: BorderSide.none),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                ),
              ),
            ),
          ]),
        ),
      ]);

  Widget _recordButton() {
    final on = canRecord;
    final grad = done ? doneHero : warmHero;
    return AnimatedOpacity(
      duration: const Duration(milliseconds: 200),
      opacity: on ? 1 : 0.45,
      child: Container(
        height: 58,
        decoration: BoxDecoration(
          gradient: LinearGradient(colors: grad),
          borderRadius: BorderRadius.circular(22),
          boxShadow: on ? [BoxShadow(color: grad.last.withValues(alpha: 0.4), blurRadius: 16, offset: const Offset(0, 6))] : null,
        ),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(22),
            onTap: on ? record : null,
            child: Center(
              child: Text(
                editingId != null ? 'Сохранить' : (on ? 'Записать ${fmt1(portion)} г' : 'Записать'),
                style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: Colors.white),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
