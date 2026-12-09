import 'package:flutter/material.dart';
import '../models/report.dart';
import '../services/report_service.dart';
import '../theme/app_theme.dart';
import 'tracking_screen.dart';
import 'login_screen.dart';

class OfficerTasksScreen extends StatefulWidget {
  const OfficerTasksScreen({super.key});

  @override
  State<OfficerTasksScreen> createState() => _OfficerTasksScreenState();
}

class _OfficerTasksScreenState extends State<OfficerTasksScreen> with SingleTickerProviderStateMixin {
  final ReportService _service = ReportService();
  late TabController _tabController;
  String _selectedDeptId = 'dinas-pu';

  final List<Map<String, String>> _departments = [
    {'id': 'dinas-pu', 'name': 'Dinas Pekerjaan Umum (PUPR)'},
    {'id': 'dinas-lh', 'name': 'Dinas Lingkungan Hidup (DLHK)'},
    {'id': 'dishub', 'name': 'Dinas Perhubungan (Dishub)'},
  ];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  void _showResolveDialog(Report report) {
    final notesController = TextEditingController(text: 'Pekerjaan perbaikan fisik di lapangan telah tuntas diselesaikan.');
    String proofPhoto = 'https://images.unsplash.com/photo-1584463699042-30d879201509?w=800&auto=format&fit=crop&q=80';
    String? validationError;

    showDialog(
      context: context,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setDialogState) {
            return AlertDialog(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
              title: const Row(
                children: [
                  Icon(Icons.check_circle_outline, color: Colors.green),
                  SizedBox(width: 8),
                  Text('Penyelesaian Tugas', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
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
                        color: Colors.amber.shade50,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: Colors.amber.shade300),
                      ),
                      child: const Row(
                        children: [
                          Icon(Icons.warning_amber_rounded, color: Colors.amber, size: 20),
                          SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Wajib melampirkan minimal 1 bukti foto "Sesudah" sebelum tiket ditutup.',
                              style: TextStyle(fontSize: 11, color: Color(0xFF78350F), fontWeight: FontWeight.w600),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    if (validationError != null)
                      Text(validationError!, style: const TextStyle(color: Colors.red, fontSize: 11)),

                    const Text('Pratinjau Foto Bukti Sesudah:', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 6),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: Image.network(
                        proofPhoto,
                        height: 120,
                        width: double.infinity,
                        fit: BoxFit.cover,
                      ),
                    ),
                    const SizedBox(height: 14),

                    const Text('Catatan Rincian Pekerjaan:', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 4),
                    TextField(
                      controller: notesController,
                      maxLines: 2,
                      decoration: const InputDecoration(
                        hintText: 'Tuliskan tindakan teknis yang telah diambil...',
                      ),
                    ),
                  ],
                ),
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context),
                  child: const Text('Batal'),
                ),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: AppTheme.statusCompleted),
                  onPressed: () async {
                    if (notesController.text.trim().isEmpty) {
                      setDialogState(() => validationError = 'Catatan pekerjaan tidak boleh kosong.');
                      return;
                    }

                    final resolution = ReportResolution(
                      officerName: _service.currentUser?.name ?? 'Petugas Lapangan',
                      completedAt: DateTime.now().toIso8601String(),
                      notes: notesController.text.trim(),
                      proofPhoto: proofPhoto,
                    );

                    await _service.resolveTask(report.id, resolution);
                    if (context.mounted) {
                      Navigator.pop(context);
                      setState(() {});
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Tiket berhasil diselesaikan dan ditutup!')),
                      );
                    }
                  },
                  child: const Text('Tutup Tiket Selesai'),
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
    final tasks = _service.getOfficerTasks(_selectedDeptId);
    final pending = tasks.where((t) => t.status == 'didisposisi').toList();
    final inProgress = tasks.where((t) => t.status == 'diproses').toList();
    final completed = tasks.where((t) => t.status == 'selesai').toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Papan Tugas Petugas Lapangan'),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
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
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(100),
          child: Column(
            children: [
              // Department Selector Dropdown
              Container(
                margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                padding: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    dropdownColor: const Color(0xFF1E293B),
                    value: _selectedDeptId,
                    isExpanded: true,
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                    icon: const Icon(Icons.arrow_drop_down, color: Colors.white),
                    items: _departments.map((d) {
                      return DropdownMenuItem(
                        value: d['id'],
                        child: Text(d['name']!),
                      );
                    }).toList(),
                    onChanged: (val) {
                      if (val != null) setState(() => _selectedDeptId = val);
                    },
                  ),
                ),
              ),
              TabBar(
                controller: _tabController,
                indicatorColor: Colors.amber,
                labelColor: Colors.amber,
                unselectedLabelColor: Colors.white70,
                tabs: [
                  Tab(text: 'Baru (${pending.length})'),
                  Tab(text: 'Diproses (${inProgress.length})'),
                  Tab(text: 'Selesai (${completed.length})'),
                ],
              ),
            ],
          ),
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _buildTaskList(pending, 'pending'),
          _buildTaskList(inProgress, 'in_progress'),
          _buildTaskList(completed, 'completed'),
        ],
      ),
    );
  }

  Widget _buildTaskList(List<Report> list, String tabType) {
    if (list.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.task_alt, size: 54, color: Colors.grey.shade400),
            const SizedBox(height: 12),
            Text(
              'Tidak ada tugas pada kategori ini',
              style: TextStyle(color: Colors.grey.shade600, fontSize: 14),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: list.length,
      itemBuilder: (context, index) {
        final item = list[index];
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '#${item.id}',
                      style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.bold, color: Colors.blue),
                    ),
                    Text(
                      item.priority,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: item.priority == 'Tinggi' ? Colors.red : Colors.orange,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  item.title,
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                ),
                const SizedBox(height: 4),
                Text(
                  item.location.address,
                  style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    OutlinedButton(
                      style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 12)),
                      onPressed: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => TrackingScreen(report: item)),
                        );
                      },
                      child: const Text('Detail Peta', style: TextStyle(fontSize: 11)),
                    ),
                    const Spacer(),
                    if (tabType == 'pending')
                      ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.statusInProgress,
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        ),
                        onPressed: () async {
                          await _service.startTask(item.id, _service.currentUser?.name ?? 'Petugas Lapangan');
                          setState(() {});
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Status diubah: Sedang Dikerjakan')),
                            );
                          }
                        },
                        icon: const Icon(Icons.play_arrow, size: 16),
                        label: const Text('Mulai Kerjakan', style: TextStyle(fontSize: 11)),
                      ),
                    if (tabType == 'in_progress')
                      ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.statusCompleted,
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        ),
                        onPressed: () => _showResolveDialog(item),
                        icon: const Icon(Icons.check, size: 16),
                        label: const Text('Selesaikan Tugas', style: TextStyle(fontSize: 11)),
                      ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
