# SiLapor Warga Mobile (Flutter App)

Aplikasi Mobile Pengaduan Masyarakat (**SiLapor Warga**) berbasis **Flutter** untuk platform **Android & iOS**, dirancang khusus sesuai spesifikasi **Product Requirements Document (PRD) Fase V1.0**.

---

## 📱 Fitur Utama Aplikasi Mobile

### 1. Sisi Warga (Pelapor)
* **Autentikasi & Registrasi:** Login dengan Email & Sandi, registrasi akun warga berbasis NIK 16 digit & nomor telepon, serta tombol 1-klik Akun Demo.
* **Formulir Pengaduan Cerdas:**
  * Pilihan kategori masalah (*Infrastruktur*, *Sampah*, *Penerangan*, *Drainase*, *Keamanan*).
  * Geotagging GPS otomatis dengan akurasi radius &lt; 50 meter.
  * Unggah foto bukti dari kamera ponsel langsung atau galeri.
  * Opsi pelaporan **Anonim** (melindungi identitas pelapor dari publik).
* **Pelacakan Laporan (Tracking Timeline):**
  * Visualisasi *stepper* 5 tahapan (*Diterima &rarr; Diverifikasi &rarr; Didisposisi &rarr; Diproses &rarr; Selesai*).
  * Komparasi foto kondisi sebelum vs sesudah perbaikan.
  * Dialog rating kepuasan (1–5 bintang) dan ulasan warga.
* **Riwayat Laporan Saya & Jelajah Publik:** Feed laporan di lingkungan sekitar.

### 2. Sisi Petugas Lapangan (Dinas Teknis)
* **Papan Tugas Berbasis Unit Kerja:** Filter tugas untuk *Dinas PUPR*, *Dinas Lingkungan Hidup (DLHK)*, dan *Dinas Perhubungan*.
* **Aksi Mulai Kerjakan:** Mengubah status tiket menjadi "Sedang Dikerjakan".
* **Validasi Ketat Penyelesaian (Acceptance Criteria #3):**
  * Petugas **wajib** melampirkan minimal 1 foto bukti "Sesudah" perbaikan dan deskripsi tindakan teknis sebelum tiket dapat ditutup.

---

## 📂 Struktur Berkas Proyek Flutter

```
silapor_mobile/
├── android/app/src/main/AndroidManifest.xml  # Izin GPS & Kamera Android
├── lib/
│   ├── main.dart                             # Entry point aplikasi
│   ├── models/
│   │   ├── report.dart                       # Model data laporan & timeline
│   │   └── user.dart                         # Model data pengguna & role
│   ├── services/
│   │   └── report_service.dart               # Service manajemen data & sesi
│   ├── theme/
│   │   └── app_theme.dart                    # Desain tema GovTech & warna status
│   └── screens/
│       ├── login_screen.dart                 # Layar Login & Akun Demo
│       ├── warga_main_screen.dart            # Layar utama warga (Lapor & Riwayat)
│       ├── tracking_screen.dart              # Layar pelacakan timeline & rating
│       └── officer_tasks_screen.dart         # Papan tugas petugas lapangan
└── pubspec.yaml                              # Dependensi Flutter
```

---

## 🚀 Panduan Menjalankan Aplikasi Flutter

### Langkah 1: Pasang Flutter SDK (Jika Belum Terpasang di Laptop)
1. Unduh **Flutter SDK for Windows** dari situs resmi: [https://docs.flutter.dev/get-started/install/windows/mobile](https://docs.flutter.dev/get-started/install/windows/mobile)
2. Ekstrak file zip ke folder, misalnya: `C:\src\flutter`.
3. Tambahkan path `C:\src\flutter\bin` ke dalam **Environment Variables (Path)** Windows Anda.
4. Buka terminal baru dan ketik `flutter doctor` untuk memastikan SDK siap.

### Langkah 2: Menjalankan Proyek
Buka terminal di folder proyek ini:
```bash
cd C:\Users\ACER\.gemini\antigravity\scratch\silapor_mobile

# 1. Mengunduh dependensi
flutter pub get

# 2. Menjalankan aplikasi ke emulator atau HP Android yang terhubung
flutter run
```

> [!TIP]
> Anda juga dapat menjalankan aplikasi ini di browser (Flutter Web) untuk peninjauan cepat dengan perintah:
> ```bash
> flutter run -d chrome
> ```
