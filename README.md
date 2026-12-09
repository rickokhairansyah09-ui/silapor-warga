# SiLapor Warga — Ekosistem Pengaduan Masyarakat Terpadu Berbasis AI

**Pengembang:** Hendricko Muhammad Zuhair Khairansyah (NIM: `25523104`)  
**Mata Kuliah:** Fundamen Sains Data — Proyek Besar Tahap Implementasi  
**Aplikasi Web (Live):** [https://silapor-warga.netlify.app](https://silapor-warga.netlify.app)  
**Aplikasi Mobile (APK):** [Download SiLaporWarga-v1.0-release.apk (Google Drive)](https://drive.google.com/file/d/1GjqQzHvLMWFgLjnl4-XI39E-IYdwqOQT/view?usp=sharing)  

---

## Ringkasan Arsitektur Proyek

Repositori ini berisi seluruh ekosistem aplikasi **SiLapor Warga** yang saling terhubung:

* `web/` — Aplikasi Web Portal & Command Center Admin Dispatcher (**React + Vite + Tailwind CSS + Leaflet**)
* `mobile/` — Aplikasi Mobile Warga & Petugas Lapangan (**Flutter + Dart**)
* `ml/` — Modul Training & Evaluasi Machine Learning (**Python**) beserta dataset `dataset_pengaduan.csv` dan bobot model terlatih `trained_models.json`
* `supabase/` — Skema Database PostgreSQL, Trigger Profil Google Login, Realtime Publication, dan **Row Level Security (RLS)** untuk pengaturan hak akses (`warga`, `admin`, `petugas`)

---

## Fitur Utama & Persyaratan Teknis

1. **Integrasi Mobile & Web Berbagi Data (End-to-End):**
   * Warga melaporkan keluhan via Mobile atau Web $\rightarrow$ masuk ke tabel `reports` Supabase $\rightarrow$ Admin memverifikasi & disposisi di Web $\rightarrow$ Petugas lapangan menyelesaikan dengan foto *before-after* $\rightarrow$ Warga memantau progres 5 tahap & menerima notifikasi otomatis.
2. **Supabase Auth + Google Login + RBAC (RLS):**
   * Mendukung **Google Login (OAuth)** maupun Email/Password, dengan pembatasan hak akses antar peran `warga`, `admin`, dan `petugas` melalui kebijakan RLS di `supabase/schema.sql`.
3. **AI API (Google Gemini 2.5 Flash):**
   * *Smart Report Assistant* untuk merapikan judul/deskripsi warga, mendeteksi kategori & risiko keselamatan, serta *Admin AI Triage* untuk rekomendasi instruksi lapangan.
4. **Machine Learning (Bukan Sekadar AI API):**
   * **Multiple Linear Regression (Ridge OLS):** Memprediksi estimasi durasi penyelesaian (jam) berdasarkan kategori, prioritas, beban antrean dinas, jarak lokasi, dan hari kerja/akhir pekan ($R^2 = 0.9591$, $\text{MAE} = 2.03\text{ jam}$, $\text{RMSE} = 2.584\text{ jam}$).
   * **Multinomial Naive Bayes:** Mengklasifikasikan kategori laporan secara otomatis dari teks keluhan warga.
   * **Deteksi Duplikat & Anti-Spam:** Pengecekan jarak GPS Haversine (< 150 m) + kesamaan kata + filter anti-spam dan *rate limiting* mode anonim.

---

## Petunjuk Menjalankan Aplikasi

### 1. Setup Backend Supabase
1. Buat project gratis di [Supabase](https://supabase.com).
2. Buka **SQL Editor** dan jalankan seluruh isi file `supabase/schema.sql`.
3. Aktifkan **Google Provider** pada menu *Authentication → Providers → Google*.
4. Catat `Project URL` dan `Anon Public Key`.

### 2. Menjalankan Modul Machine Learning (`ml/`)
```bash
cd ml
python train_models.py
```
Perintah ini melatih ulang model dari `dataset_pengaduan.csv` (240 data historis, split 80/20) dan menghasilkan `trained_models.json`.

### 3. Menjalankan Aplikasi Web (`web/`)
```bash
cd web
cp .env.example .env
# Isi VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, dan VITE_GEMINI_API_KEY (atau atur langsung di menu "Integrasi AI" dalam aplikasi)
npm install
npm run dev
```
Untuk build produksi siap deploy (Vercel/Netlify):
```bash
npm run build
```

### 4. Menjalankan Aplikasi Mobile (`mobile/`)
```bash
cd mobile
flutter pub get
flutter run
```
Untuk build file instalasi Android (`.apk`):
```bash
flutter build apk --release
```
*(Hasil APK tersimpan di `mobile/build/app/outputs/flutter-apk/app-release.apk`).*
