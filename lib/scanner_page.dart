import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

/// Сразу полноэкранный сканер: EAN-13 / EAN-8 / UPC-A, автофокус, вспышка, вибрация при попадании.
class ScannerPage extends StatefulWidget {
  const ScannerPage({super.key});
  @override
  State<ScannerPage> createState() => _ScannerPageState();
}

class _ScannerPageState extends State<ScannerPage> {
  final controller = MobileScannerController(
    formats: const [BarcodeFormat.ean13, BarcodeFormat.ean8, BarcodeFormat.upcA],
    detectionSpeed: DetectionSpeed.noDuplicates,
  );
  bool torch = false;
  bool done = false;

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  void _onDetect(BarcodeCapture c) {
    if (done) return;
    final code = c.barcodes.map((b) => b.rawValue).whereType<String>().where((v) => RegExp(r'^\d{8,13}$').hasMatch(v)).firstOrNull;
    if (code == null) return;
    done = true;
    HapticFeedback.heavyImpact();
    Navigator.pop(context, code);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(children: [
        Positioned.fill(
          child: MobileScanner(
            controller: controller,
            onDetect: _onDetect,
            errorBuilder: (context, error) => const Center(
              child: Padding(
                padding: EdgeInsets.all(32),
                child: Text('Камера недоступна. Разреши доступ к камере или найди продукт по названию.',
                    textAlign: TextAlign.center, style: TextStyle(color: Colors.white, fontSize: 16)),
              ),
            ),
          ),
        ),
        Center(
          child: Container(
            width: 280,
            height: 160,
            decoration: BoxDecoration(
              border: Border.all(color: Colors.white, width: 3),
              borderRadius: BorderRadius.circular(20),
            ),
          ),
        ),
        SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(children: [
              IconButton.filled(
                style: IconButton.styleFrom(backgroundColor: Colors.black54),
                onPressed: () => Navigator.pop(context),
                icon: const Icon(Icons.close_rounded, color: Colors.white),
                tooltip: 'Закрыть',
              ),
              const Spacer(),
              IconButton.filled(
                style: IconButton.styleFrom(backgroundColor: torch ? Colors.white : Colors.black54),
                onPressed: () {
                  controller.toggleTorch();
                  setState(() => torch = !torch);
                },
                icon: Icon(torch ? Icons.flash_on_rounded : Icons.flash_off_rounded, color: torch ? Colors.black : Colors.white),
                tooltip: 'Вспышка',
              ),
            ]),
          ),
        ),
      ]),
    );
  }
}
