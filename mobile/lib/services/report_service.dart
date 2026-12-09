import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart' as sb;
import '../models/report.dart';
import '../models/user.dart';

class ReportService {
  static final ReportService _instance = ReportService._internal();
  factory ReportService() => _instance;
  ReportService._internal();

  List<Report> _reports = [];
  List<Map<String, dynamic>> _notifications = [];
  User? _currentUser;

  static const String _storageKey = 'silapor_mobile_reports_v1';
  static const String _userKey = 'silapor_mobile_user_v1';
  static const String _supaUrlKey = 'silapor_mobile_supa_url';
  static const String _supaAnonKey = 'silapor_mobile_supa_anon';

  static const String _envSupaUrl = String.fromEnvironment('SUPABASE_URL', defaultValue: '');
  static const String _envSupaAnon = String.fromEnvironment('SUPABASE_ANON_KEY', defaultValue: '');

  String _supabaseUrl = '';
  String _supabaseAnonKey = '';
  bool _supabaseInitialized = false;

  final List<User> _demoUsers = [
    User(
      id: 'user-warga-1',
      name: 'Budi Santoso',
      email: 'budi.santoso@email.com',
      role: 'warga',
      nik: '3201123456780001',
      phone: '081298765432',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
    ),
    User(
      id: 'user-admin-1',
      name: 'Hendra Wijaya, S.STP',
      email: 'dispatcher@kotaku.go.id',
      role: 'admin',
      departmentName: 'Command Center Pusat',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&auto=format&fit=crop&q=80',
    ),
    User(
      id: 'user-petugas-1',
      name: 'Agus Pratama',
      email: 'petugas.pu@kotaku.go.id',
      role: 'petugas',
      departmentId: 'dinas-pu',
      departmentName: 'Dinas Pekerjaan Umum & Penataan Ruang (PUPR)',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    ),
  ];

  List<User> get demoUsers => _demoUsers;
  User? get currentUser => _currentUser;
  String get supabaseUrl => _envSupaUrl.isNotEmpty ? _envSupaUrl : _supabaseUrl;
  String get supabaseAnonKey => _envSupaAnon.isNotEmpty ? _envSupaAnon : _supabaseAnonKey;
  bool get isSupabaseConfigured => supabaseUrl.trim().isNotEmpty && supabaseAnonKey.trim().isNotEmpty;
  bool get isSupabaseConnected => _supabaseInitialized && isSupabaseConfigured;
  List<Map<String, dynamic>> get notifications => List.unmodifiable(_notifications);

  Future<void> init() async {
    final prefs = await SharedPreferences.getInstance();
    _supabaseUrl = prefs.getString(_supaUrlKey) ?? '';
    _supabaseAnonKey = prefs.getString(_supaAnonKey) ?? '';

    await _tryInitSupabase();

    // Load User
    if (_supabaseInitialized) {
      await _hydrateSupabaseUser();
    }
    if (_currentUser == null) {
      final userJson = prefs.getString(_userKey);
      if (userJson != null) {
        _currentUser = User.fromJson(jsonDecode(userJson));
      } else {
        _currentUser = _demoUsers[0];
      }
    }

    // Load Reports (Cloud first, local fallback)
    if (_supabaseInitialized) {
      await syncReportsFromCloud();
    }

    if (_reports.isEmpty) {
      final reportsJson = prefs.getString(_storageKey);
      if (reportsJson != null) {
        try {
          final List<dynamic> list = jsonDecode(reportsJson);
          _reports = list.map((item) => Report.fromJson(item)).toList();
        } catch (_) {
          _loadInitialMockReports();
        }
      } else {
        _loadInitialMockReports();
      }
    }
  }

  Future<void> _tryInitSupabase() async {
    if (!isSupabaseConfigured || _supabaseInitialized) return;
    try {
      await sb.Supabase.initialize(
        url: supabaseUrl.trim(),
        publishableKey: supabaseAnonKey.trim(),
      );
      _supabaseInitialized = true;
    } catch (_) {
      // Already initialized or invalid credentials
      try {
        sb.Supabase.instance.client;
        _supabaseInitialized = true;
      } catch (_) {
        _supabaseInitialized = false;
      }
    }
  }

  Future<void> saveSupabaseConfig(String url, String anonKey) async {
    _supabaseUrl = url.trim();
    _supabaseAnonKey = anonKey.trim();
    final prefs = await SharedPreferences.getInstance();
    if (_supabaseUrl.isEmpty || _supabaseAnonKey.isEmpty) {
      await prefs.remove(_supaUrlKey);
      await prefs.remove(_supaAnonKey);
    } else {
      await prefs.setString(_supaUrlKey, _supabaseUrl);
      await prefs.setString(_supaAnonKey, _supabaseAnonKey);
      await _tryInitSupabase();
      if (_supabaseInitialized) {
        await syncReportsFromCloud();
      }
    }
  }

  Future<void> _hydrateSupabaseUser() async {
    if (!_supabaseInitialized) return;
    try {
      final client = sb.Supabase.instance.client;
      final session = client.auth.currentSession;
      final authUser = session?.user;
      if (authUser == null) return;

      final profile = await client
          .from('profiles')
          .select()
          .eq('id', authUser.id)
          .maybeSingle();

      _currentUser = User(
        id: authUser.id,
        name: profile?['full_name'] ??
            authUser.userMetadata?['full_name'] ??
            authUser.userMetadata?['name'] ??
            (authUser.email?.split('@')[0] ?? 'Warga'),
        email: authUser.email ?? '',
        role: profile?['role'] ?? authUser.userMetadata?['role'] ?? 'warga',
        nik: profile?['nik'] ?? '',
        phone: profile?['phone'] ?? '',
        departmentId: profile?['department_id'],
        departmentName: profile?['department_name'],
        avatar: profile?['avatar_url'] ??
            authUser.userMetadata?['avatar_url'] ??
            authUser.userMetadata?['picture'],
      );
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_userKey, jsonEncode(_currentUser!.toJson()));
    } catch (_) {}
  }

  Future<void> signInWithGoogle() async {
    if (!isSupabaseConfigured) {
      throw Exception('Konfigurasi Supabase URL & Anon Key terlebih dahulu di menu Integrasi.');
    }
    await _tryInitSupabase();
    final client = sb.Supabase.instance.client;
    await client.auth.signInWithOAuth(
      sb.OAuthProvider.google,
      redirectTo: 'io.supabase.silapor://login-callback/',
    );
    await _hydrateSupabaseUser();
  }

  Future<bool> syncReportsFromCloud() async {
    if (!_supabaseInitialized) return false;
    try {
      final client = sb.Supabase.instance.client;
      final List<dynamic> data = await client
          .from('reports')
          .select()
          .order('created_at', ascending: false);
      if (data.isNotEmpty) {
        _reports = data
            .map((row) => Report.fromJson(Map<String, dynamic>.from(row)))
            .toList();
        await _saveReports();
      }

      final List<dynamic> notifs = await client
          .from('notifications')
          .select()
          .order('created_at', ascending: false)
          .limit(15);
      _notifications = notifs.map((n) => Map<String, dynamic>.from(n)).toList();
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<void> _upsertReportCloud(Report report) async {
    if (!_supabaseInitialized) return;
    try {
      final client = sb.Supabase.instance.client;
      final uid = client.auth.currentUser?.id;
      await client.from('reports').upsert(report.toSupabaseRow(uid));
    } catch (_) {}
  }

  Future<void> _insertNotificationCloud(String reportId, String title, String message, String targetRole) async {
    _notifications.insert(0, {
      'report_id': reportId,
      'title': title,
      'message': message,
      'target_role': targetRole,
      'created_at': DateTime.now().toIso8601String(),
    });
    if (!_supabaseInitialized) return;
    try {
      final client = sb.Supabase.instance.client;
      await client.from('notifications').insert({
        'user_id': client.auth.currentUser?.id,
        'target_role': targetRole,
        'report_id': reportId,
        'title': title,
        'message': message,
      });
    } catch (_) {}
  }

  void _loadInitialMockReports() {
    _reports = [
      Report(
        id: 'LAP-2026-001',
        title: 'Jalan Ambles dan Berlubang Dalam Membahayakan Pengendara',
        description: 'Terdapat lubang berdiameter 1.2m di dekat pertigaan jalan utama.',
        category: 'infrastruktur',
        status: 'selesai',
        priority: 'Tinggi',
        isAnonymous: false,
        reporter: {
          'name': 'Budi Santoso',
          'nik': '3201123456780001',
          'phone': '081298765432',
          'email': 'budi.santoso@email.com',
        },
        location: ReportLocation(
          address: 'Jl. Pemuda No. 45, Kelurahan Melati',
          lat: -6.2088,
          lng: 106.8456,
          accuracy: '8 meter (Akurasi Tinggi)',
        ),
        photos: ReportPhotos(
          before: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&auto=format&fit=crop&q=80',
          after: 'https://images.unsplash.com/photo-1584463699042-30d879201509?w=800&auto=format&fit=crop&q=80',
        ),
        photoCapturedAt: '2026-10-12T08:25:00',
        mlPrediction: {'displayText': '~24 jam', 'roundedHours': 24, 'r2Score': 0.9591},
        disposition: ReportDisposition(
          departmentId: 'dinas-pu',
          departmentName: 'Dinas Pekerjaan Umum & Penataan Ruang (PUPR)',
          dispatcherName: 'Hendra Wijaya',
          dispatchedAt: '2026-10-12T09:15:00',
          slaHours: 48,
          slaDeadline: '2026-10-14T09:15:00',
          notes: 'Segera lakukan pengaspalan ulang.',
        ),
        resolution: ReportResolution(
          officerName: 'Agus Pratama & Tim PU',
          completedAt: '2026-10-13T16:45:00',
          notes: 'Pekerjaan penambalan cold-mix dan hotmix telah tuntas 100%.',
          proofPhoto: 'https://images.unsplash.com/photo-1584463699042-30d879201509?w=800&auto=format&fit=crop&q=80',
        ),
        rating: ReportRating(
          stars: 5,
          feedback: 'Luar biasa cepat responnya! Kemarin lapor, hari ini sudah mulus diaspal.',
          createdAt: '2026-10-13T18:00:00',
        ),
        timeline: [
          TimelineItem(status: 'menunggu', title: 'Laporan Diterima', time: '12 Okt 2026 08:30', actor: 'Budi Santoso', note: 'Geotagging presisi GPS.'),
          TimelineItem(status: 'diverifikasi', title: 'Diverifikasi Valid', time: '12 Okt 2026 09:05', actor: 'Admin', note: 'Data lengkap.'),
          TimelineItem(status: 'didisposisi', title: 'Disposisi ke Dinas PUPR', time: '12 Okt 2026 09:15', actor: 'Admin', note: 'Diteruskan ke regu reaksi cepat.'),
          TimelineItem(status: 'diproses', title: 'Pengerjaan Dimulai', time: '12 Okt 2026 13:30', actor: 'Agus Pratama', note: 'Tim tiba di lokasi.'),
          TimelineItem(status: 'selesai', title: 'Selesai & Ditutup', time: '13 Okt 2026 16:45', actor: 'Agus Pratama', note: 'Aspal rapi dengan bukti foto.'),
        ],
        createdAt: '2026-10-12T08:30:00',
      ),
      Report(
        id: 'LAP-2026-002',
        title: 'Tumpukan Sampah Liar Menggunung & Menimbulkan Bau Busuk',
        description: 'Lahan kosong di pinggir jalan raya dipenuhi sampah menutupi separuh trotoar.',
        category: 'sampah',
        status: 'diproses',
        priority: 'Sedang',
        isAnonymous: true,
        reporter: {
          'userId': 'user-warga-1',
          'name': 'Warga Terverifikasi (Anonim)',
          'nik': '3201************',
          'phone': '0813********'
        },
        location: ReportLocation(
          address: 'Jl. Rinjani Samping Pasar Baru',
          lat: -6.1852,
          lng: 106.8710,
          accuracy: '12 meter',
        ),
        photos: ReportPhotos(
          before: 'https://images.unsplash.com/photo-1605600659873-d808a13e4d2a?w=800&auto=format&fit=crop&q=80',
        ),
        photoCapturedAt: '2026-10-13T09:15:00',
        mlPrediction: {'displayText': '~14 jam', 'roundedHours': 14, 'r2Score': 0.9591},
        disposition: ReportDisposition(
          departmentId: 'dinas-lh',
          departmentName: 'Dinas Lingkungan Hidup & Kebersihan (DLHK)',
          dispatcherName: 'Hendra Wijaya',
          dispatchedAt: '2026-10-13T10:00:00',
          slaHours: 24,
          slaDeadline: '2026-10-14T10:00:00',
          notes: 'Kerahkan armada dump truck.',
        ),
        timeline: [
          TimelineItem(status: 'menunggu', title: 'Laporan Diterima', time: '13 Okt 2026 09:20', actor: 'Warga Anonim', note: 'Identitas disamarkan.'),
          TimelineItem(status: 'didisposisi', title: 'Disposisi ke DLHK', time: '13 Okt 2026 10:00', actor: 'Admin', note: 'Prioritas Sedang.'),
          TimelineItem(status: 'diproses', title: 'Armada Truk Tiba', time: '14 Okt 2026 08:15', actor: 'Tim DLHK', note: 'Pengangkutan sampah sedang berlangsung.'),
        ],
        createdAt: '2026-10-13T09:20:00',
      ),
    ];
    _saveReports();
  }

  Future<void> _saveReports() async {
    final prefs = await SharedPreferences.getInstance();
    final jsonString = jsonEncode(_reports.map((r) => r.toJson()).toList());
    await prefs.setString(_storageKey, jsonString);
  }

  List<Report> getReports() => List.unmodifiable(_reports);

  List<Report> getMyReports() {
    if (_currentUser == null) return [];
    return _reports.where((r) {
      return (r.userId != null && r.userId == _currentUser!.id) ||
          (r.reporter['userId'] == _currentUser!.id) ||
          (_currentUser!.nik != null && _currentUser!.nik!.isNotEmpty && r.reporter['nik'] == _currentUser!.nik) ||
          (r.reporter['email'] == _currentUser!.email);
    }).toList();
  }

  List<Report> getOfficerTasks(String deptId) {
    return _reports.where((r) => r.disposition?.departmentId == deptId).toList();
  }

  Future<void> addReport(Report report) async {
    _reports.insert(0, report);
    await _saveReports();
    await _upsertReportCloud(report);
    await _insertNotificationCloud(report.id, 'Laporan Baru Masuk', 'Tiket ${report.id}: ${report.title}', 'admin');
  }

  Future<void> startTask(String reportId, String officerName) async {
    final index = _reports.indexWhere((r) => r.id == reportId);
    if (index != -1) {
      _reports[index].status = 'diproses';
      _reports[index].timeline.add(
        TimelineItem(
          status: 'diproses',
          title: 'Petugas Memulai Pengerjaan',
          time: DateTime.now().toIso8601String(),
          actor: officerName,
          note: 'Tim teknis berada di lokasi fisik untuk perbaikan.',
        ),
      );
      await _saveReports();
      await _upsertReportCloud(_reports[index]);
      await _insertNotificationCloud(reportId, 'Pengerjaan Dimulai', 'Petugas $officerName mulai menangani $reportId.', 'warga');
    }
  }

  Future<void> resolveTask(String reportId, ReportResolution resolution) async {
    final index = _reports.indexWhere((r) => r.id == reportId);
    if (index != -1) {
      _reports[index].status = 'selesai';
      _reports[index].resolution = resolution;
      _reports[index].photos = ReportPhotos(
        before: _reports[index].photos.before,
        after: resolution.proofPhoto,
      );
      _reports[index].timeline.add(
        TimelineItem(
          status: 'selesai',
          title: 'Pekerjaan Selesai & Ditutup',
          time: resolution.completedAt,
          actor: resolution.officerName,
          note: resolution.notes,
        ),
      );
      await _saveReports();
      await _upsertReportCloud(_reports[index]);
      await _insertNotificationCloud(reportId, 'Tiket Selesai Diperbaiki', 'Laporan $reportId selesai dengan foto bukti perbaikan.', 'warga');
    }
  }

  Future<void> addRating(String reportId, ReportRating rating) async {
    final index = _reports.indexWhere((r) => r.id == reportId);
    if (index != -1) {
      _reports[index].rating = rating;
      _reports[index].timeline.add(
        TimelineItem(
          status: 'selesai',
          title: 'Warga Memberikan Rating ${rating.stars} Bintang',
          time: rating.createdAt,
          actor: 'Warga',
          note: rating.feedback,
        ),
      );
      await _saveReports();
      await _upsertReportCloud(_reports[index]);
    }
  }

  Future<bool> login(String email, String password) async {
    if (_supabaseInitialized) {
      try {
        await sb.Supabase.instance.client.auth.signInWithPassword(
          email: email.trim(),
          password: password.trim(),
        );
        await _hydrateSupabaseUser();
        await syncReportsFromCloud();
        return true;
      } catch (_) {
        // Allow demo account fallback if matching built-in demo user
        final isDemo = _demoUsers.any((u) => u.email.toLowerCase() == email.trim().toLowerCase());
        if (!isDemo) rethrow;
      }
    }

    final found = _demoUsers.firstWhere(
      (u) => u.email.toLowerCase() == email.trim().toLowerCase(),
      orElse: () => User(id: 'temp-${DateTime.now().millisecondsSinceEpoch}', name: email.split('@')[0], email: email, role: 'warga'),
    );
    _currentUser = found;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_userKey, jsonEncode(_currentUser!.toJson()));
    return true;
  }

  Future<void> setCurrentUser(User user) async {
    _currentUser = user;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_userKey, jsonEncode(user.toJson()));
  }

  Future<void> logout() async {
    if (_supabaseInitialized) {
      try {
        await sb.Supabase.instance.client.auth.signOut();
      } catch (_) {}
    }
    _currentUser = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_userKey);
  }
}
