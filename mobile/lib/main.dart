import 'package:flutter/material.dart';
import 'services/report_service.dart';
import 'services/ml_service.dart';
import 'services/ai_service.dart';
import 'theme/app_theme.dart';
import 'screens/login_screen.dart';
import 'screens/warga_main_screen.dart';
import 'screens/officer_tasks_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await MlService().init();
  await AiService().init();
  await ReportService().init();
  runApp(const SiLaporMobileApp());
}

class SiLaporMobileApp extends StatelessWidget {
  const SiLaporMobileApp({super.key});

  @override
  Widget build(BuildContext context) {
    final user = ReportService().currentUser;

    return MaterialApp(
      title: 'SiLapor Warga Mobile',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      home: user == null
          ? const LoginScreen()
          : (user.role == 'petugas'
              ? const OfficerTasksScreen()
              : const WargaMainScreen()),
    );
  }
}
