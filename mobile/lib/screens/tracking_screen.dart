import 'package:flutter/material.dart';
import '../models/report.dart';
import '../services/report_service.dart';
import '../theme/app_theme.dart';

class TrackingScreen extends StatefulWidget {
  final Report report;

  const TrackingScreen({super.key, required this.report});

  @override
  State<TrackingScreen> createState() => _TrackingScreenState();
}

class _TrackingScreenState extends State<TrackingScreen> {
  final ReportService _service = ReportService();
  late Report _report;

  @override
  void initState() {
    super.initState();
    _report = widget.report;
  }

  int _getStepIndex(String status) {
    switch (status) {
      case 'menunggu':
        return 0;
      case 'diverifikasi':
        return 1;
      case 'didisposisi':
        return 2;
      case 'diproses':
        return 3;
      case 'selesai':
        return 4;
      default:
        return 0;
    }
  }

  void _showRatingDialog() {
    int selectedStars = 5;
    final feedbackController = TextEditingController();

    showDialog(
      context: context,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setDialogState) {
            return AlertDialog(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
              title: const Column(
                children: [
                  Icon(Icons.stars_rounded, color: Colors.amber, size: 48),
                  SizedBox(height: 6),
                  Text('Beri Penilaian Warga', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                ],
              ),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text(
                    'Seberapa puas Anda dengan hasil perbaikan fasilitas publik oleh petugas?',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 12, color: Colors.black54),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(5, (index) {
                      final starValue = index + 1;
                      return IconButton(
                        icon: Icon(
                          starValue <= selectedStars ? Icons.star_rounded : Icons.star_outline_rounded,
                          color: Colors.amber,
                          size: 32,
                        ),
                        onPressed: () {
                          setDialogState(() => selectedStars = starValue);
                        },
                      );
                    }),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: feedbackController,
                    maxLines: 2,
                    decoration: const InputDecoration(
                      hintText: 'Pesan / masukan ulasan (opsional)...',
                    ),
                  ),
                ],
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context),
                  child: const Text('Batal'),
                ),
                ElevatedButton(
                  onPressed: () async {
                    final rating = ReportRating(
                      stars: selectedStars,
                      feedback: feedbackController.text.trim().isEmpty
                          ? 'Perbaikan cepat dan memuaskan.'
                          : feedbackController.text.trim(),
                      createdAt: DateTime.now().toIso8601String(),
                    );
                    await _service.addRating(_report.id, rating);
                    setState(() {
                      _report.rating = rating;
                    });
                    if (context.mounted) {
                      Navigator.pop(context);
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Terima kasih atas penilaian Anda!')),
                      );
                    }
                  },
                  child: const Text('Kirim Rating'),
                ),
              ],
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final currentStep = _getStepIndex(_report.status);

    final steps = [
      {'title': 'Diterima', 'desc': 'Laporan masuk ke sistem'},
      {'title': 'Diverifikasi', 'desc': 'Divalidasi admin pusat'},
      {'title': 'Didisposisi', 'desc': 'Diteruskan ke dinas teknis'},
      {'title': 'Diproses', 'desc': 'Pengerjaan lapangan'},
      {'title': 'Selesai', 'desc': 'Tuntas & bukti foto'},
    ];

    return Scaffold(
      appBar: AppBar(
        title: Text('Tiket #${_report.id}'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Status and Priority Card
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: _getStatusColor(_report.status).withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: _getStatusColor(_report.status)),
                          ),
                          child: Text(
                            _report.status.toUpperCase(),
                            style: TextStyle(
                              color: _getStatusColor(_report.status),
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.blue.shade50,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: Colors.blue.shade300),
                          ),
                          child: Text(
                            'Prioritas: ${_report.priority}',
                            style: TextStyle(
                              color: Colors.blue.shade900,
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      _report.title,
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      _report.description,
                      style: TextStyle(fontSize: 13, color: Colors.grey.shade700, height: 1.4),
                    ),
                    if (_report.mlPrediction != null || _report.photoCapturedAt != null) ...[
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: Colors.blue.shade50,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: Colors.blue.shade200),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            if (_report.mlPrediction != null)
                              Text(
                                'Estimasi ML Regresi: ${_report.mlPrediction!['displayText'] ?? '-'}',
                                style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.blue.shade900),
                              ),
                            if (_report.photoCapturedAt != null)
                              Text(
                                'Waktu Ambil Foto: ${_report.photoCapturedAt}',
                                style: TextStyle(fontSize: 10, color: Colors.blue.shade800),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),

            // 5-Step Visual Stepper
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'PROGRES TAHAPAN PENANGANAN',
                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.grey),
                    ),
                    const SizedBox(height: 16),
                    ...List.generate(steps.length, (index) {
                      final isPassed = index <= currentStep;
                      final isCurrent = index == currentStep;
                      return Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Column(
                            children: [
                              Container(
                                width: 24,
                                height: 24,
                                decoration: BoxDecoration(
                                  color: isPassed ? AppTheme.primaryBlue : Colors.grey.shade300,
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  isPassed ? Icons.check : Icons.circle,
                                  size: isPassed ? 14 : 8,
                                  color: Colors.white,
                                ),
                              ),
                              if (index < steps.length - 1)
                                Container(
                                  width: 2,
                                  height: 36,
                                  color: isPassed && index < currentStep
                                      ? AppTheme.primaryBlue
                                      : Colors.grey.shade300,
                                ),
                            ],
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Padding(
                              padding: const EdgeInsets.only(top: 2),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    steps[index]['title']!,
                                    style: TextStyle(
                                      fontWeight: isCurrent ? FontWeight.bold : FontWeight.w600,
                                      fontSize: 13,
                                      color: isCurrent ? AppTheme.primaryBlue : Colors.black87,
                                    ),
                                  ),
                                  Text(
                                    steps[index]['desc']!,
                                    style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      );
                    }),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),

            // Photos Comparison
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'BUKTI FOTO KONDISI LAPANGAN',
                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.grey),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Kondisi Sebelum:', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.red)),
                              const SizedBox(height: 4),
                              ClipRRect(
                                borderRadius: BorderRadius.circular(10),
                                child: _report.photos.before != null
                                    ? Image.network(
                                        _report.photos.before!,
                                        height: 120,
                                        width: double.infinity,
                                        fit: BoxFit.cover,
                                        errorBuilder: (_, __, ___) => Container(
                                          height: 120,
                                          color: Colors.grey.shade200,
                                          child: const Icon(Icons.image_not_supported),
                                        ),
                                      )
                                    : Container(
                                        height: 120,
                                        color: Colors.grey.shade200,
                                        child: const Center(child: Text('Tidak ada foto')),
                                      ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Kondisi Sesudah:', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.green)),
                              const SizedBox(height: 4),
                              ClipRRect(
                                borderRadius: BorderRadius.circular(10),
                                child: _report.photos.after != null
                                    ? Image.network(
                                        _report.photos.after!,
                                        height: 120,
                                        width: double.infinity,
                                        fit: BoxFit.cover,
                                        errorBuilder: (_, __, ___) => Container(
                                          height: 120,
                                          color: Colors.grey.shade200,
                                          child: const Icon(Icons.image_not_supported),
                                        ),
                                      )
                                    : Container(
                                        height: 120,
                                        color: Colors.grey.shade100,
                                        child: const Center(
                                          child: Text(
                                            'Menunggu perbaikan',
                                            textAlign: TextAlign.center,
                                            style: TextStyle(fontSize: 10, color: Colors.grey),
                                          ),
                                        ),
                                      ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),

            // Rating Box if completed
            if (_report.status == 'selesai')
              Card(
                color: Colors.amber.shade50,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                  side: BorderSide(color: Colors.amber.shade300),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text(
                            'Penilaian Warga:',
                            style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF78350F)),
                          ),
                          if (_report.rating != null)
                            Row(
                              children: List.generate(
                                _report.rating!.stars,
                                (_) => const Icon(Icons.star, color: Colors.amber, size: 18),
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      if (_report.rating != null)
                        Text(
                          '"${_report.rating!.feedback}"',
                          style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic, color: Color(0xFF92400E)),
                        )
                      else ...[
                        const Text(
                          'Pekerjaan telah rampung! Berikan ulasan dan rating kepuasan Anda.',
                          style: TextStyle(fontSize: 12, color: Color(0xFF92400E)),
                        ),
                        const SizedBox(height: 10),
                        ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(backgroundColor: Colors.amber.shade700),
                          onPressed: _showRatingDialog,
                          icon: const Icon(Icons.star, size: 16),
                          label: const Text('Beri Nilai Bintang (1-5)'),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'menunggu':
        return AppTheme.statusPending;
      case 'didisposisi':
        return AppTheme.statusDispatched;
      case 'diproses':
        return AppTheme.statusInProgress;
      case 'selesai':
        return AppTheme.statusCompleted;
      case 'ditolak':
        return AppTheme.statusRejected;
      default:
        return Colors.grey;
    }
  }
}
