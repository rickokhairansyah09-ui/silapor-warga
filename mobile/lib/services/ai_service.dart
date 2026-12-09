import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class AiAnalysisResult {
  final String improvedTitle;
  final String improvedDescription;
  final String suggestedCategory;
  final String suggestedPriority;
  final String recommendedDepartment;
  final String safetyNote;
  final bool isPotentialSpam;

  AiAnalysisResult({
    required this.improvedTitle,
    required this.improvedDescription,
    required this.suggestedCategory,
    required this.suggestedPriority,
    required this.recommendedDepartment,
    required this.safetyNote,
    required this.isPotentialSpam,
  });

  factory AiAnalysisResult.fromJson(Map<String, dynamic> json) {
    return AiAnalysisResult(
      improvedTitle: json['improvedTitle'] ?? '',
      improvedDescription: json['improvedDescription'] ?? '',
      suggestedCategory: json['suggestedCategory'] ?? 'infrastruktur',
      suggestedPriority: json['suggestedPriority'] ?? 'Sedang',
      recommendedDepartment: json['recommendedDepartment'] ?? 'Dinas Terkait',
      safetyNote: json['safetyNote'] ?? '',
      isPotentialSpam: json['isPotentialSpam'] == true,
    );
  }
}

class AiService {
  static final AiService _instance = AiService._internal();
  factory AiService() => _instance;
  AiService._internal();

  static const _geminiKeyPref = 'silapor_mobile_gemini_key';
  static const String _envGeminiKey = String.fromEnvironment('GEMINI_API_KEY', defaultValue: '');

  String _savedKey = '';

  Future<void> init() async {
    final prefs = await SharedPreferences.getInstance();
    _savedKey = prefs.getString(_geminiKeyPref) ?? '';
  }

  String get apiKey => _envGeminiKey.isNotEmpty ? _envGeminiKey : _savedKey;
  bool get isConfigured => apiKey.trim().length > 10;

  Future<void> saveApiKey(String key) async {
    _savedKey = key.trim();
    final prefs = await SharedPreferences.getInstance();
    if (_savedKey.isEmpty) {
      await prefs.remove(_geminiKeyPref);
    } else {
      await prefs.setString(_geminiKeyPref, _savedKey);
    }
  }

  Future<AiAnalysisResult> analyzeReport({
    required String title,
    required String description,
    required String address,
  }) async {
    if (!isConfigured) {
      throw Exception('Gemini API Key belum diatur. Buka menu Pengaturan Integrasi untuk mengisinya.');
    }

    final prompt = '''
Kamu adalah asisten AI pelaporan pelayanan publik "SiLapor Warga".
Analisis keluhan warga berikut dan kembalikan JSON valid dengan field persis:
{
  "improvedTitle": "judul ringkas formal maksimal 12 kata bahasa Indonesia",
  "improvedDescription": "deskripsi jelas terstruktur maksimal 2 kalimat bahasa Indonesia",
  "suggestedCategory": "pilih tepat satu: infrastruktur | sampah | penerangan | drainase | keamanan",
  "suggestedPriority": "pilih tepat satu: Rendah | Sedang | Tinggi | Darurat",
  "recommendedDepartment": "nama dinas terkait di Indonesia",
  "safetyNote": "1 kalimat ringkas catatan risiko keselamatan warga",
  "isPotentialSpam": false
}

Input Warga:
- Judul: ${title.isEmpty ? '(kosong)' : title}
- Deskripsi: ${description.isEmpty ? '(kosong)' : description}
- Lokasi: ${address.isEmpty ? '(kosong)' : address}
''';

    const candidateModels = [
      'gemini-flash-latest',
      'gemini-2.5-flash-lite',
      'gemini-3-flash-preview',
      'gemini-3.5-flash-lite',
    ];

    http.Response? lastResponse;
    for (final model in candidateModels) {
      final uri = Uri.parse(
        'https://generativelanguage.googleapis.com/v1beta/models/$model:generateContent?key=${Uri.encodeComponent(apiKey)}',
      );
      final response = await http.post(
        uri,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'contents': [
            {
              'parts': [
                {'text': prompt}
              ]
            }
          ],
          'generationConfig': {
            'temperature': 0.2,
            'responseMimeType': 'application/json',
          },
        }),
      );
      lastResponse = response;
      if (response.statusCode == 200) {
        final payload = jsonDecode(response.body) as Map<String, dynamic>;
        final rawText = payload['candidates']?[0]?['content']?['parts']?[0]?['text'] as String?;
        if (rawText == null || rawText.isEmpty) {
          throw Exception('Respons Gemini API kosong.');
        }
        return AiAnalysisResult.fromJson(jsonDecode(rawText) as Map<String, dynamic>);
      }
      if (response.statusCode != 404 && response.statusCode != 400) {
        break;
      }
    }

    throw Exception('Gemini API HTTP ${lastResponse?.statusCode ?? 0}');
  }
}
