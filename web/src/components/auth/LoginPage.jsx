import React, { useState } from 'react';
import { 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  User, 
  CreditCard, 
  Phone, 
  ShieldCheck, 
  Building2, 
  HardHat, 
  Users, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { DEFAULT_USERS } from '../../data/mockData';
import { authenticateUser, registerUser } from '../../utils/storage';
import {
  isSupabaseConfigured,
  signInWithGoogleSupabase,
  signInWithEmailSupabase,
  signUpWithEmailSupabase,
  fetchSupabaseCurrentUserProfile,
} from '../../utils/supabaseClient';
import { Database } from 'lucide-react';

export default function LoginPage({ onLoginSuccess, onOpenIntegrations }) {
  const [activeTab, setActiveTab] = useState('login'); // 'login' | 'register'
  
  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regNik, setRegNik] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState(false);

  const supabaseEnabled = isSupabaseConfigured();

  // Handle Google OAuth Login via Supabase
  const handleGoogleLogin = async () => {
    setLoginError('');
    if (!isSupabaseConfigured()) {
      setLoginError('Google Login membutuhkan konfigurasi Supabase URL & Anon Key. Klik tombol "Pengaturan Supabase & AI" di bawah untuk menghubungkan.');
      return;
    }
    setIsLoading(true);
    try {
      await signInWithGoogleSupabase();
    } catch (err) {
      setLoginError(err.message || 'Gagal memulai Google Login melalui Supabase.');
      setIsLoading(false);
    }
  };

  // Handle Login submission
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoading(true);

    try {
      if (isSupabaseConfigured()) {
        try {
          await signInWithEmailSupabase(loginEmail, loginPassword);
          const profile = await fetchSupabaseCurrentUserProfile();
          if (profile) {
            onLoginSuccess(profile);
            return;
          }
        } catch (supaErr) {
          // Fallback to local demo user only if matching built-in demo credentials
          const isDemoAccount = DEFAULT_USERS.some(
            (u) => u.email.toLowerCase() === loginEmail.trim().toLowerCase() && u.password === loginPassword
          );
          if (!isDemoAccount) {
            throw supaErr;
          }
        }
      }
      const user = authenticateUser(loginEmail, loginPassword);
      onLoginSuccess(user);
    } catch (err) {
      setLoginError(err.message || 'Gagal masuk. Periksa kembali email dan kata sandi Anda.');
    } finally {
      setIsLoading(false);
    }
  };

  // Quick 1-Click Demo Login
  const handleQuickLogin = (demoUser) => {
    setLoginEmail(demoUser.email);
    setLoginPassword(demoUser.password);
    setLoginError('');
    setIsLoading(true);

    setTimeout(() => {
      try {
        const user = authenticateUser(demoUser.email, demoUser.password);
        onLoginSuccess({ ...user, isLocalDemo: true });
      } catch (err) {
        setLoginError(err.message);
      } finally {
        setIsLoading(false);
      }
    }, 250);
  };

  // Handle Registration submission
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegError('');

    if (regNik.length !== 16 || !/^\d+$/.test(regNik)) {
      setRegError('NIK harus berupa 16 digit angka sesuai KTP.');
      return;
    }

    if (regPassword.length < 6) {
      setRegError('Kata sandi minimal 6 karakter.');
      return;
    }

    try {
      if (isSupabaseConfigured()) {
        const res = await signUpWithEmailSupabase({
          email: regEmail.trim(),
          password: regPassword,
          fullName: regName.trim(),
          nik: regNik.trim(),
          phone: regPhone.trim(),
        });
        if (res?.session) {
          const profile = await fetchSupabaseCurrentUserProfile();
          setRegSuccess(true);
          setTimeout(() => {
            onLoginSuccess(profile);
          }, 900);
          return;
        }
        setRegSuccess(true);
        return;
      }

      const newUser = registerUser({
        name: regName.trim(),
        nik: regNik.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        password: regPassword
      });

      setRegSuccess(true);
      setTimeout(() => {
        onLoginSuccess(newUser);
      }, 900);
    } catch (err) {
      setRegError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex flex-col justify-center items-center p-4 sm:p-6 text-slate-900 font-sans">
      {/* Brand Header */}
      <div className="text-center mb-6 text-white max-w-md">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-600 text-white font-black text-2xl shadow-xl shadow-blue-500/30 mb-3 border border-blue-400/40">
          L!
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          SiLapor<span className="text-blue-400">Warga</span>
        </h1>
        <p className="text-xs sm:text-sm text-indigo-200 mt-1">
          Sistem Terpadu Pelaporan Masalah Warga, Disposisi Cepat Admin &amp; Monitoring Tindak Lanjut
        </p>
      </div>

      {/* Main Auth Card */}
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Tab switch header */}
        <div className="flex border-b border-slate-100 bg-slate-50/70 p-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('login');
              setLoginError('');
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'login'
                ? 'bg-white text-blue-700 shadow-sm border border-slate-200/80'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Masuk dengan Email
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('register');
              setRegError('');
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'register'
                ? 'bg-white text-blue-700 shadow-sm border border-slate-200/80'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Daftar Akun Warga
          </button>
        </div>

        {/* Tab 1: LOGIN FORM */}
        {activeTab === 'login' && (
          <div className="p-6 sm:p-7 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Selamat Datang Kembali</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Masukkan alamat email dan kata sandi Anda untuk mengakses portal.
              </p>
            </div>

            {loginError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {/* Email Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Alamat Email Terdaftar
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Kata Sandi
                  </label>
                  <span className="text-[11px] text-blue-600 hover:underline cursor-pointer">
                    Lupa sandi?
                  </span>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-500/25 transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <span>Memverifikasi Akun...</span>
                ) : (
                  <>
                    <span>Masuk ke Akun</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Google Login via Supabase OAuth */}
            <div className="space-y-2.5">
              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Atau
                </span>
                <div className="border-t border-slate-200 w-full" />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span>Masuk dengan Google (Supabase Auth)</span>
              </button>
            </div>

            {/* Quick 1-Click Demo Login Box */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Atau Masuk Cepat dengan Akun Demo:
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {DEFAULT_USERS.map((demo) => {
                  const roleLabel = 
                    demo.role === 'warga' ? 'Warga' :
                    demo.role === 'admin' ? 'Admin' : 'Petugas';
                  
                  const roleIcon = 
                    demo.role === 'warga' ? <Users className="w-3 h-3 text-blue-600" /> :
                    demo.role === 'admin' ? <Building2 className="w-3 h-3 text-indigo-600" /> :
                    <HardHat className="w-3 h-3 text-amber-600" />;

                  return (
                    <button
                      key={demo.id}
                      type="button"
                      onClick={() => handleQuickLogin(demo)}
                      className="p-2 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/60 text-left transition-all cursor-pointer flex flex-col justify-between"
                    >
                      <div className="flex items-center gap-1 font-bold text-xs text-slate-800">
                        {roleIcon}
                        <span>{roleLabel}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 mt-1 truncate">
                        {demo.email.split('@')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: REGISTER FORM (PRD 4.1 Requirement: NIK, Email, Phone) */}
        {activeTab === 'register' && (
          <div className="p-6 sm:p-7 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Registrasi Warga Baru</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daftarkan data valid sesuai KTP untuk meminimalisir pelaporan palsu.
              </p>
            </div>

            {regSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 animate-in fade-in">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Pendaftaran akun berhasil! Anda akan dialihkan otomatis...</span>
              </div>
            )}

            {regError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{regError}</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              {/* Nama Lengkap */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nama Lengkap (Sesuai KTP)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Contoh: Rahmat Hidayat"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* NIK (16 Digit) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Nomor Induk Kependudukan (NIK)
                  </label>
                  <span className="text-[10px] text-slate-400">16 Digit</span>
                </div>
                <div className="relative">
                  <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={16}
                    value={regNik}
                    onChange={(e) => setRegNik(e.target.value.replace(/\D/g, ''))}
                    placeholder="3201xxxxxxxxxxxx"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Alamat Email Aktif
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nomor Handphone / WhatsApp
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Daftarkan Akun Warga
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Security badge footer + Integrations config */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{supabaseEnabled ? 'Supabase Cloud Aktif' : 'Mode Demo Lokal'}</span>
          </div>
          {onOpenIntegrations && (
            <button
              type="button"
              onClick={onOpenIntegrations}
              className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Pengaturan Supabase &amp; AI</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
