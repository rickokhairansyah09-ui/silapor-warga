import React, { useState } from 'react';
import { 
  Building2, 
  Users, 
  HardHat, 
  ShieldAlert, 
  Bell, 
  Smartphone, 
  Monitor, 
  Wifi, 
  WifiOff, 
  RotateCcw,
  Sparkles,
  CheckCircle,
  X,
  LogOut,
  UserCheck,
  Database
} from 'lucide-react';
import { isSupabaseConfigured } from '../../utils/supabaseClient';

export default function Navbar({
  currentUser,
  currentRole,
  onRoleChange,
  isMobileFrame,
  onToggleMobileFrame,
  isOfflineMode,
  onToggleOfflineMode,
  notifications,
  onResetData,
  onOpenReportById,
  onLogout,
  onOpenIntegrations
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const isStrictRbac = Boolean(currentUser?.isSupabaseUser);
  const supabaseLive = isSupabaseConfigured();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Logo & Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-md shadow-blue-500/20">
            L!
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-slate-900 tracking-tight text-base sm:text-lg">
                SiLapor<span className="text-blue-600">Warga</span>
              </span>
              <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.2 rounded border border-blue-200">
                MVP v1.0
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block">
              Sistem Pelaporan, Disposisi &amp; Monitoring Real-Time
            </p>
          </div>
        </div>

        {/* Persona / Role Switcher Tabs (Enforces strict RBAC for live Supabase accounts) */}
        {isStrictRbac ? (
          <div className="hidden lg:flex items-center gap-2 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 text-xs font-bold text-emerald-900">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <span>Hak Akses Aktif (RBAC): {currentRole.toUpperCase()}</span>
          </div>
        ) : (
          <div className="hidden lg:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => onRoleChange('warga')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                currentRole === 'warga'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-blue-600" />
              <span>Warga (Pelapor)</span>
            </button>

            <button
              type="button"
              onClick={() => onRoleChange('admin')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                currentRole === 'admin'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
              <span>Admin Dispatcher</span>
            </button>

            <button
              type="button"
              onClick={() => onRoleChange('petugas')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                currentRole === 'petugas'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <HardHat className="w-3.5 h-3.5 text-amber-600" />
              <span>Petugas Lapangan</span>
            </button>
          </div>
        )}

        {/* Right Controls: Device Mode, Offline Toggle, Notifications, User info, Logout */}
        <div className="flex items-center gap-2">
          {/* Mobile role select for small screens */}
          <div className="lg:hidden">
            <select
              value={currentRole}
              onChange={(e) => onRoleChange(e.target.value)}
              className="text-xs font-bold bg-slate-100 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800"
            >
              <option value="warga">👤 Warga</option>
              <option value="admin">🛡️ Admin Pusat</option>
              <option value="petugas">👷 Petugas Lapangan</option>
            </select>
          </div>

          {/* Smartphone Frame Toggle */}
          <button
            type="button"
            onClick={onToggleMobileFrame}
            className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
              isMobileFrame
                ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
            title={isMobileFrame ? 'Kembali ke Tampilan Desktop' : 'Pratinjau Mode Smartphone (PWA)'}
          >
            {isMobileFrame ? <Monitor className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
            <span className="hidden md:inline">{isMobileFrame ? 'Desktop' : 'PWA Mobile'}</span>
          </button>

          {/* Offline Mode Simulator Toggle */}
          <button
            type="button"
            onClick={onToggleOfflineMode}
            className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
              isOfflineMode
                ? 'bg-amber-100 border-amber-300 text-amber-800 animate-pulse'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
            title="Simulasi Internet Putus / Offline-First"
          >
            {isOfflineMode ? <WifiOff className="w-4 h-4 text-amber-600" /> : <Wifi className="w-4 h-4 text-emerald-600" />}
            <span className="hidden md:inline">{isOfflineMode ? 'Offline' : 'Online'}</span>
          </button>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 relative transition-colors cursor-pointer"
              title="Notifikasi Sistem"
            >
              <Bell className="w-4 h-4" />
              {notifications && notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden animate-in fade-in">
                <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <Bell className="w-4 h-4 text-indigo-400" />
                    <span>Notifikasi Real-Time</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      Belum ada notifikasi baru.
                    </div>
                  ) : (
                    notifications.map((notif, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          if (notif.reportId && onOpenReportById) {
                            onOpenReportById(notif.reportId);
                          }
                          setShowNotifications(false);
                        }}
                        className="p-3 text-xs hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{notif.title}</span>
                          <span className="text-[10px] text-slate-400">{notif.time}</span>
                        </div>
                        <p className="text-slate-600 text-[11px] mt-0.5 leading-relaxed">
                          {notif.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Integrations Config (Supabase, Gemini AI, ML) */}
          {onOpenIntegrations && (
            <button
              type="button"
              onClick={onOpenIntegrations}
              className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                supabaseLive
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title="Pengaturan Supabase, Google Auth, Gemini AI & ML"
            >
              <Database className="w-4 h-4" />
              <span className="hidden xl:inline">{supabaseLive ? 'Cloud Aktif' : 'Integrasi AI'}</span>
            </button>
          )}

          {/* Reset Demo Data Button */}
          <button
            type="button"
            onClick={onResetData}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-400 transition-colors cursor-pointer"
            title="Reset Data Semula (Data Default Demo)"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* User Profile & Logout */}
          {currentUser && (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-8 h-8 rounded-full object-cover border border-slate-300 hidden sm:block"
              />
              <div className="text-left hidden xl:block">
                <span className="text-xs font-bold text-slate-900 block truncate max-w-[110px]">
                  {currentUser.name}
                </span>
                <span className="text-[10px] text-slate-400 block truncate max-w-[110px]">
                  {currentUser.email}
                </span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                title="Keluar dari Akun (Logout)"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
