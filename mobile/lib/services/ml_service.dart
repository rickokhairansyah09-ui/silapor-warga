import 'dart:convert';
import 'dart:math';
import 'package:flutter/services.dart';
import '../models/report.dart';

class MlPredictionResult {
  final double estimatedHours;
  final int roundedHours;
  final String displayText;
  final double r2Score;
  final double maeHours;

  MlPredictionResult({
    required this.estimatedHours,
    required this.roundedHours,
    required this.displayText,
    required this.r2Score,
    required this.maeHours,
  });

  Map<String, dynamic> toJson() => {
        'algorithm': 'Multiple Linear Regression (OLS)',
        'estimatedHours': estimatedHours,
        'roundedHours': roundedHours,
        'displayText': displayText,
        'r2Score': r2Score,
        'maeHours': maeHours,
      };
}

class MlClassificationResult {
  final String predictedCategory;
  final double confidencePercent;
  final String suggestedPriority;

  MlClassificationResult({
    required this.predictedCategory,
    required this.confidencePercent,
    required this.suggestedPriority,
  });
}

class DuplicateMatch {
  final Report report;
  final int distanceMeters;
  final int similarityPercent;

  DuplicateMatch({
    required this.report,
    required this.distanceMeters,
    required this.similarityPercent,
  });
}

class MlService {
  static final MlService _instance = MlService._internal();
  factory MlService() => _instance;
  MlService._internal();

  Map<String, dynamic>? _artifact;

  static const _stopwords = {
    'di', 'dan', 'yang', 'ke', 'dari', 'pada', 'untuk', 'dengan',
    'ini', 'itu', 'atau', 'karena', 'sehingga', 'saat', 'ada', 'sudah',
  };

  Future<void> init() async {
    if (_artifact != null) return;
    try {
      final raw = await rootBundle.loadString('assets/ml/trained_models.json');
      _artifact = jsonDecode(raw) as Map<String, dynamic>;
    } catch (_) {
      // Fallback coefficients matching trained_models.json if asset load fails in unit tests
      _artifact = {
        'dataset_info': {'total_samples': 240, 'split_ratio': '80/20'},
        'regression_model': {
          'algorithm': 'Multiple Linear Regression (OLS)',
          'coefficients': {
            'intercept': 14.6876,
            'cat_infrastruktur': 7.5243,
            'cat_sampah': -5.1672,
            'cat_penerangan': -1.9969,
            'cat_drainase': 3.0406,
            'priority_num': -1.9396,
            'workload': 1.1479,
            'distance_km': 0.9994,
            'is_weekend': 5.5998,
          },
          'metrics': {'mae_hours': 2.03, 'rmse_hours': 2.584, 'r2_score': 0.9591},
        },
      };
    }
  }

  Map<String, dynamic> get summary {
    final reg = _artifact?['regression_model'] ?? {};
    final regMetrics = reg['metrics'] ?? {'mae_hours': 2.03, 'rmse_hours': 2.584, 'r2_score': 0.9591};
    final cls = _artifact?['classification_model'] ?? {};
    final clsMetrics = cls['metrics'] ?? {'accuracy': 1.0};
    final ds = _artifact?['dataset_info'] ?? {'total_samples': 240, 'split_ratio': '80/20'};
    return {
      'dataset': ds,
      'regressionMetrics': regMetrics,
      'classificationMetrics': clsMetrics,
    };
  }

  List<String> tokenize(String text) {
    return text
        .toLowerCase()
        .replaceAll(RegExp(r'[^a-z0-9\s]'), ' ')
        .split(RegExp(r'\s+'))
        .where((t) => t.length > 2 && !_stopwords.contains(t))
        .toList();
  }

  MlPredictionResult predictResolutionHours({
    required String category,
    String priority = 'Sedang',
    int workload = 4,
    double distanceKm = 3.5,
  }) {
    final reg = _artifact?['regression_model'] ?? {};
    final c = Map<String, dynamic>.from(reg['coefficients'] ?? {
      'intercept': 14.6876,
      'cat_infrastruktur': 7.5243,
      'cat_sampah': -5.1672,
      'cat_penerangan': -1.9969,
      'cat_drainase': 3.0406,
      'priority_num': -1.9396,
      'workload': 1.1479,
      'distance_km': 0.9994,
      'is_weekend': 5.5998,
    });
    final metrics = Map<String, dynamic>.from(reg['metrics'] ?? {'r2_score': 0.9591, 'mae_hours': 2.03});

    const prioMap = {'Rendah': 1, 'Sedang': 2, 'Tinggi': 3, 'Darurat': 4};
    final prioNum = prioMap[priority] ?? 2;
    final weekday = DateTime.now().weekday;
    final isWeekend = (weekday == DateTime.saturday || weekday == DateTime.sunday) ? 1 : 0;

    final raw = (c['intercept'] as num).toDouble() +
        (category == 'infrastruktur' ? (c['cat_infrastruktur'] as num).toDouble() : 0.0) +
        (category == 'sampah' ? (c['cat_sampah'] as num).toDouble() : 0.0) +
        (category == 'penerangan' ? (c['cat_penerangan'] as num).toDouble() : 0.0) +
        (category == 'drainase' ? (c['cat_drainase'] as num).toDouble() : 0.0) +
        (c['priority_num'] as num).toDouble() * prioNum +
        (c['workload'] as num).toDouble() * max(0, workload) +
        (c['distance_km'] as num).toDouble() * max(0.2, distanceKm) +
        (c['is_weekend'] as num).toDouble() * isWeekend;

    final est = (max(2.0, raw) * 10).round() / 10;
    final rounded = est.round();
    String text = '~$rounded jam';
    if (rounded >= 24) {
      final days = rounded ~/ 24;
      final rem = rounded % 24;
      text = rem > 0 ? '~$days hari $rem jam ($rounded jam)' : '~$days hari ($rounded jam)';
    }

    return MlPredictionResult(
      estimatedHours: est,
      roundedHours: rounded,
      displayText: text,
      r2Score: (metrics['r2_score'] as num).toDouble(),
      maeHours: (metrics['mae_hours'] as num).toDouble(),
    );
  }

  MlClassificationResult? classifyComplaintText(String title, String description) {
    final clsModel = _artifact?['classification_model']?['model_params'];
    if (clsModel == null) return null;

    final tokens = tokenize('$title $description');
    if (tokens.isEmpty) return null;

    final classes = List<String>.from(clsModel['classes'] ?? []);
    final logPriors = Map<String, dynamic>.from(clsModel['log_priors'] ?? {});
    final defaultProb = Map<String, dynamic>.from(clsModel['default_log_prob'] ?? {});
    final logLik = Map<String, dynamic>.from(clsModel['log_likelihoods'] ?? {});

    final scores = <String, double>{};
    for (final cls in classes) {
      double score = (logPriors[cls] as num).toDouble();
      final table = Map<String, dynamic>.from(logLik[cls] ?? {});
      final fallback = (defaultProb[cls] as num).toDouble();
      for (final tok in tokens) {
        score += table.containsKey(tok) ? (table[tok] as num).toDouble() : fallback;
      }
      scores[cls] = score;
    }

    final bestCls = scores.entries.reduce((a, b) => a.value > b.value ? a : b).key;
    final maxScore = scores.values.reduce(max);
    final exps = <String, double>{};
    double sumExp = 0;
    for (final cls in classes) {
      final v = exp(scores[cls]! - maxScore);
      exps[cls] = v;
      sumExp += v;
    }

    final confidence = ((exps[bestCls]! / sumExp) * 1000).round() / 10;
    final lower = '$title $description'.toLowerCase();
    const emergencyWords = ['darurat', 'roboh', 'listrik', 'korslet', 'banjir', 'kecelakaan', 'ambles', 'bahaya'];
    final suggestedPriority = emergencyWords.any((w) => lower.contains(w)) ? 'Tinggi' : 'Sedang';

    return MlClassificationResult(
      predictedCategory: bestCls,
      confidencePercent: confidence,
      suggestedPriority: suggestedPriority,
    );
  }

  double calculateDistanceMeters(double lat1, double lng1, double lat2, double lng2) {
    const r = 6371000.0;
    double toRad(double deg) => deg * pi / 180.0;
    final dLat = toRad(lat2 - lat1);
    final dLng = toRad(lng2 - lng1);
    final a = sin(dLat / 2) * sin(dLat / 2) +
        cos(toRad(lat1)) * cos(toRad(lat2)) * sin(dLng / 2) * sin(dLng / 2);
    final c = 2 * atan2(sqrt(a), sqrt(1 - a));
    return r * c;
  }

  List<DuplicateMatch> findDuplicateReports({
    required double lat,
    required double lng,
    required String title,
    required String description,
    required String category,
    required List<Report> existingReports,
  }) {
    final inputTokens = tokenize('$title $description').toSet();
    final matches = <DuplicateMatch>[];

    for (final rep in existingReports) {
      if (rep.status == 'ditolak' || rep.status == 'selesai') continue;
      final dist = calculateDistanceMeters(lat, lng, rep.location.lat, rep.location.lng);
      if (dist > 250) continue;

      final repTokens = tokenize('${rep.title} ${rep.description}').toSet();
      final inter = inputTokens.intersection(repTokens).length;
      final unionCount = inputTokens.union(repTokens).length;
      final jaccard = unionCount > 0 ? inter / unionCount : 0.0;
      final sameCategory = rep.category == category;

      if (dist <= 150 && (sameCategory || jaccard >= 0.2)) {
        final sim = min(99, ((jaccard * 0.65 + (sameCategory ? 0.35 : 0.0)) * 100).round());
        matches.add(DuplicateMatch(
          report: rep,
          distanceMeters: dist.round(),
          similarityPercent: sim,
        ));
      }
    }

    matches.sort((a, b) => a.distanceMeters.compareTo(b.distanceMeters));
    return matches;
  }

  String? validateAntiSpam({
    required String title,
    required String description,
    required bool isAnonymous,
    String? userId,
    required List<Report> existingReports,
  }) {
    final cleanTitle = title.trim();
    final cleanDesc = description.trim();
    if (cleanTitle.length < 8) return 'Judul laporan minimal 8 karakter yang jelas.';
    if (cleanDesc.length < 15) return 'Deskripsi laporan minimal 15 karakter.';

    final combined = '$cleanTitle $cleanDesc'.toLowerCase();
    const spamWords = ['asdf', 'qwerty', 'testing123', 'spam', 'judi', 'slot gacor', 'pinjol'];
    if (spamWords.any((w) => combined.contains(w))) {
      return 'Laporan ditolak oleh filter anti-spam otomatis.';
    }

    if (userId != null && userId.isNotEmpty) {
      final cutoff = DateTime.now().subtract(const Duration(minutes: 15));
      final recent = existingReports.where((r) {
        final dt = DateTime.tryParse(r.createdAt);
        return (r.reporter['userId'] == userId) && dt != null && dt.isAfter(cutoff);
      }).length;
      final limit = isAnonymous ? 2 : 3;
      if (recent >= limit) {
        return 'Batas pengiriman tercapai ($limit laporan per 15 menit) untuk mencegah spam.';
      }
    }
    return null;
  }
}
