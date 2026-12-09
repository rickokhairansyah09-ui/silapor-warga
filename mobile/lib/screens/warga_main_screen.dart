import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../models/report.dart';
import '../services/report_service.dart';
import '../services/ml_service.dart';
import '../services/ai_service.dart';
import '../services/integrations_dialog.dart';
import '../theme/app_theme.dart';
import 'tracking_screen.dart';
import 'login_screen.dart';

class WargaMainScreen extends StatefulWidget {
  const WargaMainScreen({super.key});

  @override
  State<WargaMainScreen> createState() => _WargaMainScreenState();
}

class _WargaMainScreenState extends State<WargaMainScreen> {
  int _currentIndex = 0;
  final ReportService _service = ReportService();
  final MlService _ml = MlService();
  final AiService _ai = AiService();
  final ImagePicker _picker = ImagePicker();

  // New report form controllers
  final _titleController = TextEditingController();
  final _descController = TextEditingController();
  final _addressController = TextEditingController(text: 'Jl. Jenderal Sudirman No. 28, Jakarta');
  String _selectedCategory = 'infrastruktur';
  bool _isAnonymous = false;
  String _selectedPhoto = 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&auto=format&fit=crop&q=80';
  String _photoCapturedAt = DateTime.now().toIso8601String();
  String _compressionLabel = 'Kompresi Hemat Data Aktif';
  bool _isSubmitting = false;
  bool _isAiLoading = false;
  AiAnalysisResult? _aiResult;
  MlClassificationResult? _nbResult;
  List<DuplicateMatch> _duplicates = [];

  final List<Map<String, String>> _categories = [
    {'id': 'infrastruktur', 'name': 'Jalan & Infrastruktur'},
    {'id': 'sampah', 'name': 'Sampah & Kebersihan'},
    {'id': 'penerangan', 'name': 'Penerangan & Listrik'},
    {'id': 'drainase', 'name': 'Drainase & Banjir'},
    {'id': 'keamanan', 'name': 'Keamanan & Ketertiban'},
  ];

  @override
  void dispose() {
    _titleController.dispose();
    _descController.dispose();
    _addressController.dispose();
    super.dispose();
  }

  void _recomputeMlInsights() {
    final title = _titleController.text.trim();
    final desc = _descController.text.trim();
    setState(() {
      _nbResult = (title + desc).length >= 8 ? _ml.classifyComplaintText(title, desc) : null;
      _duplicates = _ml.findDuplicateReports(
        lat: -6.2146,
        lng: 106.8214,
        title: title,
        description: desc,
        category: _selectedCategory,
        existingReports: _service.getReports(),
      );
    });
  }

  Future<void> _pickPhoto(ImageSource source) async {
    try {
      final XFile? file = await _picker.pickImage(
        source: source,
        imageQuality: 60,
        maxWidth: 1024,
      );
      if (file == null) return;
      final bytes = await file.readAsBytes();
      final lastMod = await file.lastModified();
      final kb = (bytes.length / 1024).round();
      final dataUrl = 'data:image/jpeg;base64,${base64Encode(bytes)}';

      if (!mounted) return;
      setState(() {
        _selectedPhoto = dataUrl;
        _photoCapturedAt = lastMod.toIso8601String();
        _compressionLabel = 'Kompresi Hemat Kuota ($kb KB • ${source == ImageSource.camera ? "Live Kamera" : "Galeri"})';
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Gagal mengambil foto: $e')),
      );
    }
  }

  Future<void> _runGeminiAi() async {
    final title = _titleController.text.trim();
    final desc = _descController.text.trim();
    if (title.isEmpty && desc.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Isi judul atau keluhan terlebih dahulu.')),
      );
      return;
    }
    setState(() => _isAiLoading = true);
    try {
      final res = await _ai.analyzeReport(
        title: title,
        description: desc,
        address: _addressController.text.trim(),
      );
      if (!mounted) return;
      setState(() {
        _aiResult = res;
        _isAiLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _isAiLoading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', ''))),
      );
    }
  }

  void _handleSubmitReport() async {
    final title = _titleController.text.trim();
    final desc = _descController.text.trim();
    final address = _addressController.text.trim();
    final user = _service.currentUser;

    // Reviewer 3: Anti-spam & Rate Limiting validation
    final spamReason = _ml.validateAntiSpam(
      title: title,
      description: desc,
      isAnonymous: _isAnonymous,
      userId: user?.id,
      existingReports: _service.getReports(),
    );
    if (spamReason != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(spamReason), backgroundColor: Colors.red.shade700),
      );
      return;
    }

    setState(() => _isSubmitting = true);

    final reportId = 'LAP-2026-${(100 + _service.getReports().length + 1)}';
    final workload = _service.getReports().where((r) => r.status == 'didisposisi' || r.status == 'diproses').length;
    final priority = _aiResult?.suggestedPriority ?? _nbResult?.suggestedPriority ?? 'Sedang';
    final mlPred = _ml.predictResolutionHours(
      category: _selectedCategory,
      priority: priority,
      workload: workload > 0 ? workload : 4,
      distanceKm: 3.5,
    );

    final newReport = Report(
      id: reportId,
      userId: user?.id,
      title: title,
      description: desc,
      category: _selectedCategory,
      status: 'menunggu',
      priority: priority,
      isAnonymous: _isAnonymous,
      reporter: {
        'userId': user?.id ?? '',
        'name': _isAnonymous ? 'Warga Terverifikasi (Anonim)' : (user?.name ?? 'Warga'),
        'nik': _isAnonymous ? '3201************' : (user?.nik ?? '3201123456780001'),
        'phone': _isAnonymous ? '0812********' : (user?.phone ?? '081298765432'),
        'email': _isAnonymous ? 'anonim@silapor.id' : (user?.email ?? ''),
      },
      location: ReportLocation(
        address: address.isEmpty ? 'Jl. Lokasi Kejadian Terverifikasi' : address,
        lat: -6.2146,
        lng: 106.8214,
        accuracy: '10 meter (GPS Handphone)',
      ),
      photos: ReportPhotos(before: _selectedPhoto),
      photoCapturedAt: _photoCapturedAt,
      mlPrediction: mlPred.toJson(),
      duplicateOf: _duplicates.isNotEmpty ? _duplicates.first.report.id : null,
      timeline: [
        TimelineItem(
          status: 'menunggu',
          title: 'Laporan Diterima Sistem',
          time: DateTime.now().toIso8601String(),
          actor: _isAnonymous ? 'Warga Anonim' : (user?.name ?? 'Warga'),
          note: 'Dikirim via Mobile Flutter. Estimasi ML Regresi: ${mlPred.displayText}.',
        ),
      ],
      createdAt: DateTime.now().toIso8601String(),
    );

    await _service.addReport(newReport);

    if (!mounted) return;
    setState(() {
      _isSubmitting = false;
      _titleController.clear();
      _descController.clear();
      _aiResult = null;
      _nbResult = null;
      _duplicates = [];
      _currentIndex = 1; // Go to My Reports tab
    });

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Laporan $reportId terkirim! Estimasi selesai: ${mlPred.displayText}')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = _service.currentUser;

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(user?.name ?? 'Warga', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
            Text(
              user?.role == 'warga' ? 'Warga Terverifikasi' : 'Petugas / Admin',
              style: const TextStyle(fontSize: 10, color: Colors.white70),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.sync),
            tooltip: 'Sinkronisasi Supabase',
            onPressed: () async {
              final ok = await _service.syncReportsFromCloud();
              if (!context.mounted) return;
              setState(() {});
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(ok
                      ? 'Data berhasil disinkronkan dengan Supabase Cloud!'
                      : 'Mode lokal aktif (atur Supabase di Pengaturan Integrasi).'),
                ),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.notifications_outlined),
            tooltip: 'Notifikasi Status',
            onPressed: () {
              final notifs = _service.notifications;
              showModalBottomSheet(
                context: context,
                builder: (_) => ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    const Text('Notifikasi Perubahan Status', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                    const Divider(),
                    if (notifs.isEmpty)
                      const Padding(
                        padding: EdgeInsets.all(16),
                        child: Text('Belum ada notifikasi perubahan status terbaru.'),
                      )
                    else
                      ...notifs.map((n) => ListTile(
                            leading: const Icon(Icons.notifications_active, color: Colors.blue),
                            title: Text(n['title'] ?? '', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                            subtitle: Text(n['message'] ?? '', style: const TextStyle(fontSize: 12)),
                          )),
                  ],
                ),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.settings_outlined),
            tooltip: 'Integrasi Supabase & AI',
            onPressed: () => showIntegrationsDialog(context, onSaved: () {
              if (mounted) setState(() {});
            }),
          ),
          IconButton(
            icon: const Icon(Icons.logout),
            tooltip: 'Keluar',
            onPressed: () async {
              await _service.logout();
              if (context.mounted) {
                Navigator.pushReplacement(
                  context,
                  MaterialPageRoute(builder: (_) => const LoginScreen()),
                );
              }
            },
          ),
        ],
      ),
      body: _buildCurrentTab(),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (index) => setState(() => _currentIndex = index),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.add_circle_outline), selectedIcon: Icon(Icons.add_circle), label: 'Buat Lapor'),
          NavigationDestination(icon: Icon(Icons.assignment_outlined), selectedIcon: Icon(Icons.assignment), label: 'Laporan Saya'),
          NavigationDestination(icon: Icon(Icons.public_outlined), selectedIcon: Icon(Icons.public), label: 'Jelajah Publik'),
        ],
      ),
    );
  }

  Widget _buildCurrentTab() {
    switch (_currentIndex) {
      case 0:
        return _buildCreateReportForm();
      case 1:
        return _buildMyReportsTab();
      case 2:
        return _buildPublicFeedTab();
      default:
        return const SizedBox();
    }
  }

  // TAB 1: FORM BUAT LAPORAN BARU
  Widget _buildCreateReportForm() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF1D4ED8), Color(0xFF3B82F6)],
              ),
              borderRadius: BorderRadius.circular(16),
            ),
            child: const Row(
              children: [
                Icon(Icons.campaign_outlined, color: Colors.white, size: 36),
                SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Sampaikan Pengaduan', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16)),
                      Text('Laporkan kerusakan fasilitas umum untuk segera ditindaklanjuti.', style: TextStyle(color: Colors.white70, fontSize: 11)),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),

          // Kategori
          const Text('1. Kategori Masalah', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _categories.map((c) {
              final isSelected = _selectedCategory == c['id'];
              return ChoiceChip(
                label: Text(c['name']!, style: TextStyle(fontSize: 11, color: isSelected ? Colors.white : Colors.black87)),
                selected: isSelected,
                selectedColor: AppTheme.primaryBlue,
                onSelected: (val) {
                  if (val) setState(() => _selectedCategory = c['id']!);
                },
              );
            }).toList(),
          ),
          const SizedBox(height: 16),

          // Judul
          const Text('2. Judul Pengaduan', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
          const SizedBox(height: 6),
          TextField(
            controller: _titleController,
            onChanged: (_) => _recomputeMlInsights(),
            decoration: const InputDecoration(
              hintText: 'Contoh: Jalan Ambles Depan Kampus',
            ),
          ),
          const SizedBox(height: 14),

          // Deskripsi
          const Text('Deskripsi Kondisi Lapangan', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
          const SizedBox(height: 6),
          TextField(
            controller: _descController,
            onChanged: (_) => _recomputeMlInsights(),
            maxLines: 3,
            decoration: const InputDecoration(
              hintText: 'Jelaskan kronologi dan detail kerusakan...',
            ),
          ),
          const SizedBox(height: 10),

          // ML Naive Bayes & Gemini AI Assistant Card
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.indigo.shade50,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: Colors.indigo.shade200),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Asisten ML & Gemini AI', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                    TextButton.icon(
                      onPressed: _isAiLoading ? null : _runGeminiAi,
                      icon: _isAiLoading
                          ? const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 2))
                          : const Icon(Icons.auto_awesome, size: 16),
                      label: const Text('Rapikan (Gemini)', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
                if (_nbResult != null)
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          'Naive Bayes ML: ${_nbResult!.predictedCategory.toUpperCase()} (${_nbResult!.confidencePercent}%)',
                          style: TextStyle(fontSize: 11, color: Colors.indigo.shade900),
                        ),
                      ),
                      if (_selectedCategory != _nbResult!.predictedCategory)
                        TextButton(
                          onPressed: () => setState(() => _selectedCategory = _nbResult!.predictedCategory),
                          child: const Text('Terapkan', style: TextStyle(fontSize: 11)),
                        ),
                    ],
                  ),
                if (_aiResult != null) ...[
                  const Divider(),
                  Text('Saran Judul: ${_aiResult!.improvedTitle}', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                  Text('Dinas: ${_aiResult!.recommendedDepartment} (${_aiResult!.suggestedPriority})', style: const TextStyle(fontSize: 11)),
                  Align(
                    alignment: Alignment.centerRight,
                    child: TextButton(
                      onPressed: () {
                        setState(() {
                          if (_aiResult!.improvedTitle.isNotEmpty) _titleController.text = _aiResult!.improvedTitle;
                          if (_aiResult!.improvedDescription.isNotEmpty) _descController.text = _aiResult!.improvedDescription;
                          _selectedCategory = _aiResult!.suggestedCategory;
                        });
                        _recomputeMlInsights();
                      },
                      child: const Text('Terapkan Saran Gemini', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Lokasi & Alamat
          const Text('3. Alamat Lokasi Kejadian', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
          const SizedBox(height: 6),
          TextField(
            controller: _addressController,
            decoration: const InputDecoration(
              prefixIcon: Icon(Icons.location_on, color: Colors.red),
              hintText: 'Alamat lengkap atau patokan...',
            ),
          ),
          if (_duplicates.isNotEmpty) ...[
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: Colors.amber.shade50,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.amber.shade300),
              ),
              child: Text(
                'Peringatan Duplikat: Laporan aktif serupa ditemukan ±${_duplicates.first.distanceMeters}m (${_duplicates.first.report.id}: ${_duplicates.first.report.title}).',
                style: TextStyle(fontSize: 11, color: Colors.amber.shade900),
              ),
            ),
          ],
          const SizedBox(height: 16),

          // Foto Bukti (Kamera Live & Kompresi Hemat Data)
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('4. Bukti Foto Masalah', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
              Text(_compressionLabel, style: const TextStyle(fontSize: 10, color: Colors.blue)),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _pickPhoto(ImageSource.camera),
                  icon: const Icon(Icons.camera_alt, size: 16),
                  label: const Text('Kamera Live', style: TextStyle(fontSize: 12)),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _pickPhoto(ImageSource.gallery),
                  icon: const Icon(Icons.photo_library, size: 16),
                  label: const Text('Galeri', style: TextStyle(fontSize: 12)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          ClipRRect(
            borderRadius: BorderRadius.circular(12),
            child: _selectedPhoto.startsWith('data:image')
                ? Image.memory(
                    base64Decode(_selectedPhoto.split(',').last),
                    height: 140,
                    width: double.infinity,
                    fit: BoxFit.cover,
                  )
                : Image.network(
                    _selectedPhoto,
                    height: 140,
                    width: double.infinity,
                    fit: BoxFit.cover,
                  ),
          ),
          const SizedBox(height: 16),

          // Estimasi ML Regresi Card
          Builder(builder: (_) {
            final workload = _service.getReports().where((r) => r.status == 'didisposisi' || r.status == 'diproses').length;
            final eta = _ml.predictResolutionHours(
              category: _selectedCategory,
              priority: _aiResult?.suggestedPriority ?? _nbResult?.suggestedPriority ?? 'Sedang',
              workload: workload > 0 ? workload : 4,
            );
            return Container(
              padding: const EdgeInsets.all(12),
              margin: const EdgeInsets.only(bottom: 12),
              decoration: BoxDecoration(
                color: Colors.blue.shade50,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.blue.shade200),
              ),
              child: Row(
                children: [
                  const Icon(Icons.schedule, color: Colors.blue, size: 20),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Estimasi ML Regresi: ${eta.displayText} (R²=${eta.r2Score})',
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.blue.shade900),
                    ),
                  ),
                ],
              ),
            );
          }),

          // Opsi Anonim
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            value: _isAnonymous,
            onChanged: (val) => setState(() => _isAnonymous = val ?? false),
            title: const Text('Laporkan Secara Anonim', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
            subtitle: const Text('Identitas (NIK & No. HP) akan disamarkan dari publik.', style: TextStyle(fontSize: 11)),
          ),
          const SizedBox(height: 20),

          // Tombol Kirim
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: _isSubmitting ? null : _handleSubmitReport,
              child: _isSubmitting
                  ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                  : const Text('Kirimkan Pengaduan Resmi'),
            ),
          ),
        ],
      ),
    );
  }

  // TAB 2: RIWAYAT LAPORAN SAYA
  Widget _buildMyReportsTab() {
    final list = _service.getMyReports();
    if (list.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.folder_open_outlined, size: 54, color: Colors.grey.shade400),
            const SizedBox(height: 12),
            const Text('Belum ada riwayat laporan Anda', style: TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            const Text('Kirim laporan pertama Anda di tab Buat Lapor.', style: TextStyle(fontSize: 12, color: Colors.grey)),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: list.length,
      itemBuilder: (context, index) => _buildReportItemCard(list[index]),
    );
  }

  // TAB 3: JELAJAH PUBLIK
  Widget _buildPublicFeedTab() {
    final list = _service.getReports();
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: list.length,
      itemBuilder: (context, index) => _buildReportItemCard(list[index]),
    );
  }

  Widget _buildReportItemCard(Report report) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () {
          Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => TrackingScreen(report: report)),
          );
        },
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    '#${report.id}',
                    style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.bold, color: Colors.blue),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(
                      color: _getStatusColor(report.status).withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      report.status.toUpperCase(),
                      style: TextStyle(color: _getStatusColor(report.status), fontSize: 10, fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                report.title,
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
              ),
              const SizedBox(height: 4),
              Text(
                report.description,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
              ),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.location_on, size: 14, color: Colors.grey),
                      const SizedBox(width: 4),
                      Text(
                        report.location.address.split(',')[0],
                        style: const TextStyle(fontSize: 11, color: Colors.grey),
                      ),
                    ],
                  ),
                  const Text('Detail >', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.blue)),
                ],
              ),
            ],
          ),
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
