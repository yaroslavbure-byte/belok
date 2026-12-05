import 'package:flutter/material.dart';

/// Своя цифровая клавиатура: системную не открываем. ⌫ долгим нажатием — очистить.
class Keypad extends StatelessWidget {
  final void Function(String key) onKey;
  final VoidCallback onClear;
  const Keypad({super.key, required this.onKey, required this.onClear});

  @override
  Widget build(BuildContext context) {
    const rows = [
      ['1', '2', '3'],
      ['4', '5', '6'],
      ['7', '8', '9'],
      [',', '0', '⌫'],
    ];
    return Column(
      children: [
        for (final row in rows)
          Expanded(
            child: Row(
              children: [
                for (final k in row)
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.all(4),
                      child: Material(
                        color: k == '⌫' ? const Color(0xFFFFE0EA) : Colors.white,
                        elevation: 1.5,
                        shadowColor: const Color(0x33000000),
                        borderRadius: BorderRadius.circular(18),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(18),
                          onTap: () => onKey(k),
                          onLongPress: k == '⌫' ? onClear : null,
                          child: Center(
                            child: k == '⌫'
                                ? const Icon(Icons.backspace_outlined, size: 26, color: Color(0xFFB0306E), semanticLabel: 'Стереть')
                                : Text(k, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700, color: Color(0xFF231B2E))),
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
      ],
    );
  }
}
