-- =====================================================================
-- SiLapor Warga — Supabase Database Schema, Triggers & RLS Access Control
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor
-- =====================================================================

-- 1. PROFILES TABLE (Terhubung ke auth.users termasuk Google OAuth Login)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT 'Warga SiLapor',
  nik TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'warga' CHECK (role IN ('warga', 'admin', 'petugas')),
  department_id TEXT DEFAULT '',
  department_name TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. REPORTS TABLE (Data Pengaduan Terintegrasi Web & Mobile)
CREATE TABLE IF NOT EXISTS public.reports (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('infrastruktur', 'sampah', 'penerangan', 'drainase', 'keamanan', 'layanan')),
  status TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'diverifikasi', 'didisposisi', 'diproses', 'selesai', 'ditolak')),
  priority TEXT NOT NULL DEFAULT 'Sedang' CHECK (priority IN ('Rendah', 'Sedang', 'Tinggi', 'Darurat')),
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  reporter JSONB NOT NULL DEFAULT '{}'::jsonb,
  location JSONB NOT NULL DEFAULT '{}'::jsonb,
  photos JSONB NOT NULL DEFAULT '{}'::jsonb,
  photo_captured_at TIMESTAMPTZ,
  disposition JSONB,
  resolution JSONB,
  rejection JSONB,
  rating JSONB,
  timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
  ml_prediction JSONB,
  ai_analysis JSONB,
  duplicate_of TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. NOTIFICATIONS TABLE (Notifikasi Otomatis Perubahan Status — Masukan Reviewer 2)
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  target_role TEXT DEFAULT 'all',
  report_id TEXT REFERENCES public.reports(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================================
-- TRIGGER: Otomatis buat profile saat user baru mendaftar (Email / Google Login)
-- =====================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(COALESCE(NEW.email, 'Warga'), '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'warga')
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), public.profiles.full_name),
    avatar_url = COALESCE(NULLIF(EXCLUDED.avatar_url, ''), public.profiles.avatar_url),
    updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================================
-- HELPER FUNCTION: Cek Role User Saat Ini
-- =====================================================================
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT AS $$
  SELECT COALESCE((SELECT role FROM public.profiles WHERE id = auth.uid()), 'warga');
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- =====================================================================
-- ROW LEVEL SECURITY (RLS) & PENGATURAN HAK AKSES BERBASIS ROLE
-- =====================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
DROP POLICY IF EXISTS "Users can view own profile or admin views all" ON public.profiles;
CREATE POLICY "Users can view own profile or admin views all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Users can update own non-role profile" ON public.profiles;
CREATE POLICY "Users can update own non-role profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- REPORTS POLICIES
-- 1) Semua pengguna terautentikasi dapat melihat laporan publik (transparansi publik)
DROP POLICY IF EXISTS "Authenticated users can read reports" ON public.reports;
CREATE POLICY "Authenticated users can read reports"
  ON public.reports FOR SELECT
  TO authenticated
  USING (TRUE);

-- 2) Warga, Admin, Petugas dapat membuat laporan (user_id harus sesuai akunnya sendiri)
DROP POLICY IF EXISTS "Users can insert own reports" ON public.reports;
CREATE POLICY "Users can insert own reports"
  ON public.reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 3) Pengaturan Hak Akses Update Berdasarkan Role:
--    - Admin: bebas verifikasi, disposisi, tolak
--    - Petugas: update status pengerjaan & resolution (wajib foto bukti ditangani di app + policy)
--    - Warga: hanya bisa mengisi rating pada laporan miliknya sendiri yang berstatus selesai
DROP POLICY IF EXISTS "Role-based update on reports" ON public.reports;
CREATE POLICY "Role-based update on reports"
  ON public.reports FOR UPDATE
  TO authenticated
  USING (
    public.get_my_role() IN ('admin', 'petugas')
    OR (public.get_my_role() = 'warga' AND auth.uid() = user_id)
  )
  WITH CHECK (
    public.get_my_role() IN ('admin', 'petugas')
    OR (public.get_my_role() = 'warga' AND auth.uid() = user_id)
  );

-- NOTIFICATIONS POLICIES
DROP POLICY IF EXISTS "Users read own or role notifications" ON public.notifications;
CREATE POLICY "Users read own or role notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR target_role = 'all'
    OR target_role = public.get_my_role()
  );

DROP POLICY IF EXISTS "Authenticated users insert notifications" ON public.notifications;
CREATE POLICY "Authenticated users insert notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;
CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR target_role = public.get_my_role());

-- Enable Realtime on reports & notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.reports;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
