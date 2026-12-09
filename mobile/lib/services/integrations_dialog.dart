import 'package:flutter/material.dart';
import '../services/report_service.dart';
import '../services/ai_service.dart';
import '../services/ml_service.dart';

Future<void> showIntegrationsDialog(BuildContext context, {VoidCallback? onSaved}) async {
  final reportService = ReportService();
  final aiService = AiService();
  final mlSummary = MlService().summary;

  final supaUrlCtrl = TextEditingController(text: reportService.supabaseUrl);
  final supaKeyCtrl = TextEditingController(text: reportService.supabaseAnonKey);
  final geminiCtrl = TextEditingController(text: aiService.apiKey);

  await showDialog(
    context: context,
    builder: (ctx) => AlertDialog(
      title: const Row(
        children: [
          Icon(Icons.cloud_done, color: Colors.blue),
          SizedBox(width: 8),
          Expanded(
            child: Text(
              'Integrasi Supabase, AI & ML',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
          ),
        ],
      ),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: Colors.blue.shade50,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.blue.shade200),
              ),
              child: Text(
                'Model ML Terlatih: Regresi R²=${mlSummary['regressionMetrics']['r2_score']} '
                '(MAE=${mlSummary['regressionMetrics']['mae_hours']}j) | '
                'Naive Bayes=${((mlSummary['classificationMetrics']['accuracy'] as num) * 100).toStringAsFixed(0)}%',
                style: TextStyle(fontSize: 11, color: Colors.blue.shade900, fontWeight: FontWeight.w600),
              ),
            ),
            const SizedBox(height: 12),
            const Text('Supabase Project URL', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            TextField(
              controller: supaUrlCtrl,
              style: const TextStyle(fontSize: 12),
              decoration: const InputDecoration(hintText: 'https://xxxx.supabase.co'),
            ),
            const SizedBox(height: 10),
            const Text('Supabase Anon Key', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            TextField(
              controller: supaKeyCtrl,
              obscureText: true,
              style: const TextStyle(fontSize: 12),
              decoration: const InputDecoration(hintText: 'eyJhbGciOiJIUzI1...'),
            ),
            const SizedBox(height: 10),
            const Text('Google Gemini API Key', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            TextField(
              controller: geminiCtrl,
              obscureText: true,
              style: const TextStyle(fontSize: 12),
              decoration: const InputDecoration(hintText: 'AIzaSy...'),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(ctx),
          child: const Text('Batal'),
        ),
        ElevatedButton(
          onPressed: () async {
            await reportService.saveSupabaseConfig(supaUrlCtrl.text, supaKeyCtrl.text);
            await aiService.saveApiKey(geminiCtrl.text);
            if (ctx.mounted) Navigator.pop(ctx);
            onSaved?.call();
          },
          child: const Text('Simpan'),
        ),
      ],
    ),
  );
}
