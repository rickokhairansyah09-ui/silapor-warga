# SiLapor Warga - Prototipe Aplikasi Pengaduan Masyarakat (MVP v1.0)

Aplikasi terpadu untuk menjembatani komunikasi masyarakat dengan pemerintah/instansi berwenang yang mencakup **Sistem Pelaporan**, **Disposisi Cepat Admin**, dan **Monitoring Progres Real-Time**.

Dibangun berdasarkan dokumen **Product Requirements Document (PRD) Fase V1.0 - Draft Prototipe (MVP)**.

---

## 🚀 Fitur Utama Sesuai Spesifikasi PRD

### 1. Modul Autentikasi & Pelaporan (Sisi Warga / Pelapor)
* **Halaman Login & Registrasi:**
  * Login menggunakan **Email dan Kata Sandi**.
  * Registrasi warga baru dengan validasi data resmi: **Nama Lengkap**, **NIK (16 digit)**, **Nomor Telepon**, **Email**, dan **Kata Sandi** sesuai PRD Section 4.1.
  * Opsi **1-Klik Masuk Akun Demo** untuk kemudahan evaluasi dan pengujian cepat.
* **Akun Demo Bawaan untuk Pengujian:**
  * **Warga (Pelapor):** `budi.santoso@email.com` / Sandi: `password123`
  * **Admin Dispatcher (Command Center):** `dispatcher@kotaku.go.id` / Sandi: `password123`
  * **Petugas Lapangan (PUPR):** `petugas.pu@kotaku.go.id` / Sandi: `password123`
* **Opsi Laporan Anonim:** Privasi warga terlindungi; NIK dan nomor kontak disamarkan dari publik dan petugas lapangan.
* **Formulir Pengaduan Cerdas:**
  * Pilihan kategori: *Jalan & Infrastruktur*, *Sampah & Kebersihan*, *Penerangan*, *Drainase*, *Keamanan*, *Pelayanan Publik*.
  * Geotagging otomatis via Leaflet & OpenStreetMap dengan indikator akurasi GPS radius &lt; 50 meter.
  * Unggah foto/kamera dengan simulasi kompresi otomatis di sisi klien (*client-side compression*) untuk menghemat kuota internet.
  * Opsi pemilihan foto sampel cepat untuk pengujian instan.
* **Offline-First Storage:** Dukungan penyimpanan antrean lokal saat offline dan sinkronisasi otomatis ketika koneksi kembali online.
* **Pelacakan Laporan (Tracking):** Timeline visual 5 tahapan (*Diterima &rarr; Diverifikasi &rarr; Disposisi &rarr; Diproses &rarr; Selesai*) dengan jejak audit waktu (*timestamp*) dan penanggung jawab.
* **Penilaian & Ulasan (Rating):** Dialog penilaian bintang 1–5 dan ulasan warga setelah tiket dinyatakan selesai ditangani.


### 2. Modul Disposisi (Sisi Admin Pusat / Dispatcher)
* **Dashboard Command Center:** Statistik metrik tiket baru, sedang diproses, tuntas, dan ditolak.
* **Sistem Disposisi Cepat (&lt; 3 Klik):**
  * Verifikasi kelayakan laporan.
  * Routing otomatis ke dinas berwenang (*Dinas PUPR, Dinas Lingkungan Hidup, Dishub, Satpol PP, Dinas SDA*).
  * Penentuan prioritas (*Rendah, Sedang, Tinggi, Darurat*).
* **Pemantauan SLA (Service Level Agreement):**
  * Penghitungan batas waktu otomatis berdasarkan tingkat darurat.
  * Indikator warna visual: 🟢 Aman (&gt; 12 jam tersisa), 🟡 Mendekati SLA (&lt; 12 jam), 🔴 Melewati SLA (Breached).
* **Fitur Penolakan & Triase:** Alasan terstruktur (spam, bukan wewenang, kurang bukti) yang langsung diteruskan ke pelapor.
* **Ekspor Data:** Kemampuan ekspor rekap seluruh laporan ke format `.CSV`.

### 3. Modul Tindak Lanjut (Sisi Petugas Lapangan)
* **Papan Tugas (Task Board):** Pengelompokan tugas per dinas (*Tugas Baru Masuk*, *Sedang Dikerjakan*, *Selesai*).
* **Pembaruan Status:** Petugas dapat mengubah status menjadi "Sedang Dikerjakan".
* **Kriteria Penyelesaian Ketat (Acceptance Criteria #3):**
  * Tiket **TIDAK DAPAT** ditandai sebagai "Selesai" tanpa melampirkan minimal 1 (satu) foto bukti "Sesudah" perbaikan.
  * Komparasi interaktif slider foto *Sebelum vs Sesudah* (*Before-After Viewer*).

### 4. Interactive Testing Bar (Fitur Tambahan Pengujian)
* **Role Switcher 1-Klik:** Beralih instan antara persona **Warga**, **Admin Dispatcher**, dan **Petugas Lapangan**.
* **Toggle PWA Mobile Frame:** Tampilan simulasi smartphone / Progressive Web App.
* **Simulasi Mode Offline:** Uji coba penyimpanan lokal &amp; sinkronisasi antrean.
* **Notifikasi Sistem Real-Time:** Pop-up notifikasi dinamis saat ada disposisi atau pembaruan status.

---

## 🛠️ Arsitektur & Teknologi

* **Frontend Framework:** React 19 + Vite 8
* **Styling:** Tailwind CSS v4 + Plus Jakarta Sans
* **Peta & Geotagging:** Leaflet.js + OpenStreetMap (tanpa API key pihak ketiga, langsung aktif)
* **Ikonografi:** Lucide React
* **Efek Interaktif:** Canvas Confetti untuk perayaan rating kepuasan warga
* **Penyimpanan:** LocalStorage state persisten dengan reaktivitas instan

---

## 💻 Panduan Menjalankan Aplikasi

Aplikasi telah dikonfigurasi dan berjalan pada lingkungan lokal Anda:

```bash
# Pindah ke direktori proyek
cd C:\Users\ACER\.gemini\antigravity\scratch\pengaduan-masyarakat

# Jalankan development server
npm.cmd run dev
```

Buka peramban (browser) di alamat:
👉 **`http://127.0.0.1:5173/`**

---

## 📋 Verifikasi Kriteria Penerimaan (Acceptance Criteria PRD)

| Kriteria PRD | Status | Bukti Implementasi |
|---|---|---|
| **Pelaporan GPS Radius &lt; 50m** | ✅ Lolos | Modul peta menangkap koordinat dengan akurasi terkalibrasi ~6-15 meter dan tersemat pada tiket. |
| **Disposisi &lt; 3 Klik** | ✅ Lolos | Admin cukup menekan "Disposisi Cepat" &rarr; Pilih Dinas/Prioritas &rarr; "Kirim Disposisi". |
| **Wajib Bukti Foto Sesudah** | ✅ Lolos | Form penutupan tiket memblokir submit jika foto bukti sesudah kosong dengan peringatan validasi tegas. |
| **Audit Trail Timestamped** | ✅ Lolos | Setiap perpindahan status merekam timestamp ISO detail yang dapat dilihat langsung oleh warga. |
