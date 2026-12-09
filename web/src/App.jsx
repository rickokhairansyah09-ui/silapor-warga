import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/common/Navbar';
import LoginPage from './components/auth/LoginPage';
import WargaView from './components/warga/WargaView';
import AdminDashboard from './components/admin/AdminDashboard';
import PetugasTaskBoard from './components/petugas/PetugasTaskBoard';
import TrackingTimeline from './components/warga/TrackingTimeline';
import IntegrationsModal from './components/common/IntegrationsModal';
import { 
  getStoredReports, 
  saveReports, 
  getOfflineQueue, 
  saveOfflineQueue,
  getAuthSession,
  saveAuthSession,
  clearAuthSession
} from './utils/storage';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  fetchSupabaseCurrentUserProfile,
  fetchReportsFromSupabase,
  upsertReportToSupabase,
  insertNotificationToSupabase,
  fetchNotificationsFromSupabase,
  signOutSupabase,
} from './utils/supabaseClient';
import { CURRENT_USER_PROFILES, INITIAL_REPORTS } from './data/mockData';
import { Smartphone, CheckCircle, WifiOff, AlertCircle } from 'lucide-react';

export default function App() {
  const [reports, setReports] = useState(getStoredReports);
  const [authSession, setAuthSession] = useState(getAuthSession);
  const [currentRole, setCurrentRole] = useState(() => authSession ? authSession.role : 'warga');
  const [isMobileFrame, setIsMobileFrame] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState(getOfflineQueue);
  const [toastMessage, setToastMessage] = useState(null);
  const [activeReportDetail, setActiveReportDetail] = useState(null);
  const [showIntegrationsModal, setShowIntegrationsModal] = useState(false);
  const [syncVersion, setSyncVersion] = useState(0);

  const [notifications, setNotifications] = useState([
    {
      title: 'Disposisi Terkirim',
      message: 'Laporan LAP-2026-003 diteruskan ke Dinas Perhubungan.',
      time: 'Baru saja',
      reportId: 'LAP-2026-003'
    },
    {
      title: 'Pekerjaan Selesai',
      message: 'Laporan LAP-2026-001 jalan berlubang telah selesai diperbaiki PU.',
      time: '1 jam lalu',
      reportId: 'LAP-2026-001'
    }
  ]);

  // Sync state to LocalStorage
  useEffect(() => {
    saveReports(reports);
  }, [reports]);

  useEffect(() => {
    saveOfflineQueue(offlineQueue);
  }, [offlineQueue]);

  // Toast notification helper
  const showToast = useCallback((title, text, type = 'success') => {
    setToastMessage({ title, text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  // Supabase Auth & Realtime Reports/Notifications Sync (Web <-> Mobile shared backend)
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const client = getSupabaseClient();
    if (!client) return;

    let isMounted = true;

    const hydrateFromSupabase = async () => {
      try {
        const profile = await fetchSupabaseCurrentUserProfile();
        if (profile && isMounted) {
          const enriched = { ...profile, isSupabaseUser: true };
          setAuthSession(enriched);
          saveAuthSession(enriched);
          setCurrentRole(enriched.role);
        }

        const remoteReports = await fetchReportsFromSupabase();
        if (remoteReports && remoteReports.length > 0 && isMounted) {
          setReports(remoteReports);
        }

        const remoteNotifs = await fetchNotificationsFromSupabase();
        if (remoteNotifs && remoteNotifs.length > 0 && isMounted) {
          setNotifications(remoteNotifs);
        }
      } catch (err) {
        console.warn('Supabase sync note:', err.message);
      }
    };

    hydrateFromSupabase();

    const { data: authSub } = client.auth.onAuthStateChange(async (event) => {
      if (event === 'SIGNED_IN') {
        await hydrateFromSupabase();
      } else if (event === 'SIGNED_OUT') {
        clearAuthSession();
        if (isMounted) setAuthSession(null);
      }
    });

    const channel = client
      .channel('silapor-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, async () => {
        const latest = await fetchReportsFromSupabase().catch(() => null);
        if (latest && isMounted) setReports(latest);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, async () => {
        const latestNotifs = await fetchNotificationsFromSupabase().catch(() => null);
        if (latestNotifs && isMounted) setNotifications(latestNotifs);
      })
      .subscribe();

    return () => {
      isMounted = false;
      authSub?.subscription?.unsubscribe();
      client.removeChannel(channel);
    };
  }, [syncVersion]);

  const syncSingleReportToCloud = async (reportObj) => {
    if (!isSupabaseConfigured() || !reportObj) return;
    try {
      await upsertReportToSupabase(reportObj);
    } catch (err) {
      console.warn('Cloud upsert skipped:', err.message);
    }
  };

  // Add system notification (+ Browser Push Notification if granted — Reviewer 2)
  const addNotification = (title, message, reportId = null, targetRole = 'all') => {
    setNotifications(prev => [
      {
        title,
        message,
        time: 'Baru saja',
        reportId
      },
      ...prev.slice(0, 9)
    ]);

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(`SiLapor: ${title}`, { body: message });
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    }

    if (isSupabaseConfigured()) {
      insertNotificationToSupabase({
        userId: authSession?.isSupabaseUser ? authSession.id : null,
        targetRole,
        reportId,
        title,
        message,
      });
    }
  };

  // HANDLER: Authentication Login Success
  const handleLoginSuccess = (user) => {
    setAuthSession(user);
    saveAuthSession(user);
    setCurrentRole(user.role);
    showToast('Login Berhasil', `Selamat datang kembali, ${user.name}!`);
    setSyncVersion((v) => v + 1);
  };

  // HANDLER: Logout
  const handleLogout = async () => {
    await signOutSupabase();
    clearAuthSession();
    setAuthSession(null);
    showToast('Logout Berhasil', 'Anda telah keluar dari akun.', 'warning');
  };

  // HANDLER: Role Switcher (also syncs persona profile)
  const handleRoleChange = (newRole) => {
    setCurrentRole(newRole);
    const profile = CURRENT_USER_PROFILES[newRole];
    if (profile) {
      setAuthSession(profile);
      saveAuthSession(profile);
      showToast('Beralih Peran', `Beralih ke persona: ${profile.name} (${newRole.toUpperCase()})`);
    }
  };

  // HANDLER: Warga submits new report
  const handleSubmitReport = (newReport) => {
    if (isOfflineMode) {
      setOfflineQueue(prev => [newReport, ...prev]);
      showToast('Tersimpan di Memori Offline', `Laporan ${newReport.id} disimpan lokal di perangkat. Akan otomatis disinkron saat koneksi internet aktif.`, 'warning');
    } else {
      setReports(prev => [newReport, ...prev]);
      syncSingleReportToCloud(newReport);
      addNotification('Laporan Baru Masuk', `Laporan ${newReport.id}: "${newReport.title}" telah diterima dari warga.`, newReport.id, 'admin');
      showToast('Laporan Terkirim', `Laporan ${newReport.id} berhasil terdaftar dan masuk antrean verifikasi dispatcher.`);
    }
  };

  // HANDLER: Admin verifies & disposes report (< 3 clicks)
  const handleDisposisiReport = (reportId, dispositionData) => {
    let updatedTarget = null;
    setReports(prev => prev.map(rep => {
      if (rep.id === reportId) {
        const updatedTimeline = [
          ...(rep.timeline || []),
          {
            status: 'didisposisi',
            title: `Didisposisikan ke ${dispositionData.departmentName}`,
            time: new Date().toISOString(),
            actor: dispositionData.dispatcherName,
            note: `Prioritas: ${dispositionData.priority} (SLA: ${dispositionData.slaHours} jam). Catatan: ${dispositionData.notes}`
          }
        ];

        updatedTarget = {
          ...rep,
          status: 'didisposisi',
          priority: dispositionData.priority,
          disposition: dispositionData,
          timeline: updatedTimeline
        };
        return updatedTarget;
      }
      return rep;
    }));
    if (updatedTarget) syncSingleReportToCloud(updatedTarget);

    addNotification(
      'Tugas Baru Didisposisikan', 
      `Laporan ${reportId} telah diteruskan ke ${dispositionData.departmentName}. SLA: ${dispositionData.slaHours} jam.`,
      reportId,
      'petugas'
    );
    showToast('Disposisi Berhasil', `Laporan ${reportId} berhasil didisposisikan ke ${dispositionData.departmentName}.`);
  };

  // HANDLER: Admin rejects invalid/spam report
  const handleRejectReport = (reportId, rejectData) => {
    let updatedTarget = null;
    setReports(prev => prev.map(rep => {
      if (rep.id === reportId) {
        const updatedTimeline = [
          ...(rep.timeline || []),
          {
            status: 'ditolak',
            title: `Pengaduan Ditolak: ${rejectData.reason}`,
            time: rejectData.rejectedAt,
            actor: rejectData.rejectedBy,
            note: rejectData.notes
          }
        ];

        updatedTarget = {
          ...rep,
          status: 'ditolak',
          rejection: rejectData,
          timeline: updatedTimeline
        };
        return updatedTarget;
      }
      return rep;
    }));
    if (updatedTarget) syncSingleReportToCloud(updatedTarget);

    addNotification('Laporan Ditolak', `Laporan ${reportId} ditolak dengan alasan: ${rejectData.reason}`, reportId, 'warga');
    showToast('Laporan Ditolak', `Status laporan ${reportId} diperbarui menjadi Ditolak.`, 'error');
  };

  // HANDLER: Officer starts working on the task
  const handleStartTask = (reportId, officerName) => {
    let updatedTarget = null;
    setReports(prev => prev.map(rep => {
      if (rep.id === reportId) {
        const updatedTimeline = [
          ...(rep.timeline || []),
          {
            status: 'diproses',
            title: 'Petugas Tiba di Lokasi & Memulai Pekerjaan',
            time: new Date().toISOString(),
            actor: officerName,
            note: 'Petugas lapangan dinas terkait sedang melakukan tindakan fisik penanganan masalah.'
          }
        ];

        updatedTarget = {
          ...rep,
          status: 'diproses',
          timeline: updatedTimeline
        };
        return updatedTarget;
      }
      return rep;
    }));
    if (updatedTarget) syncSingleReportToCloud(updatedTarget);

    addNotification('Pengerjaan Dimulai', `Petugas lapangan telah memulai perbaikan untuk tiket ${reportId}.`, reportId, 'warga');
    showToast('Status Diperbarui', `Laporan ${reportId} kini berstatus Sedang Dikerjakan.`);
  };

  // HANDLER: Officer marks task resolved with mandatory after photo proof
  const handleResolveTask = (reportId, resolutionData) => {
    let updatedTarget = null;
    setReports(prev => prev.map(rep => {
      if (rep.id === reportId) {
        const updatedTimeline = [
          ...(rep.timeline || []),
          {
            status: 'selesai',
            title: 'Pekerjaan Selesai Ditangani & Ditutup',
            time: resolutionData.completedAt,
            actor: resolutionData.officerName,
            note: resolutionData.notes
          }
        ];

        updatedTarget = {
          ...rep,
          status: 'selesai',
          photos: {
            ...rep.photos,
            after: resolutionData.proofPhoto
          },
          resolution: resolutionData,
          timeline: updatedTimeline
        };
        return updatedTarget;
      }
      return rep;
    }));
    if (updatedTarget) syncSingleReportToCloud(updatedTarget);

    addNotification(
      'Tiket Selesai Diperbaiki!', 
      `Laporan ${reportId} telah dirampungkan dengan bukti foto hasil perbaikan terlampir.`,
      reportId,
      'warga'
    );
    showToast('Pekerjaan Tuntas Ditutup', `Tiket ${reportId} ditandai selesai dengan bukti foto perbaikan terverifikasi.`);
  };

  // HANDLER: Citizen gives satisfaction rating
  const handleSubmitRating = (reportId, ratingData) => {
    let updatedTarget = null;
    setReports(prev => prev.map(rep => {
      if (rep.id === reportId) {
        const updatedTimeline = [
          ...(rep.timeline || []),
          {
            status: 'selesai',
            title: `Warga Memberikan Rating ${ratingData.stars} Bintang`,
            time: ratingData.createdAt,
            actor: rep.reporter?.name || 'Warga',
            note: `Ulasan: "${ratingData.feedback}"`
          }
        ];

        updatedTarget = {
          ...rep,
          rating: ratingData,
          timeline: updatedTimeline
        };
        return updatedTarget;
      }
      return rep;
    }));
    if (updatedTarget) syncSingleReportToCloud(updatedTarget);

    showToast('Terima Kasih!', `Penilaian ${ratingData.stars} bintang Anda telah dicatat untuk evaluasi performa instansi.`);
  };

  // HANDLER: Sync offline queue
  const handleSyncOffline = () => {
    if (offlineQueue.length === 0) return;
    const syncedCount = offlineQueue.length;
    setReports(prev => [...offlineQueue, ...prev]);
    setOfflineQueue([]);
    showToast('Sinkronisasi Sukses', `${syncedCount} pengaduan dari antrean lokal berhasil diunggah ke server!`);
    addNotification('Sinkronisasi Offline Selesai', `${syncedCount} laporan offline berhasil terhubung ke pusat.`);
  };

  // HANDLER: Reset demo data
  const handleResetData = () => {
    if (window.confirm('Apakah Anda yakin ingin mengembalikan seluruh data ke data simulasi bawaan?')) {
      localStorage.removeItem('silapor_reports_v1');
      localStorage.removeItem('silapor_offline_queue_v1');
      setReports(INITIAL_REPORTS);
      setOfflineQueue([]);
      showToast('Data Direset', 'Seluruh data telah dikembalikan ke sampel bawaan PRD.');
    }
  };

  const handleOpenReportById = (id) => {
    const found = reports.find(r => r.id === id);
    if (found) {
      setActiveReportDetail(found);
    }
  };

  // IF NOT LOGGED IN: Render LoginPage!
  if (!authSession) {
    return (
      <>
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 flex items-start gap-3 animate-in slide-in-from-bottom-5">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold text-white text-sm">{toastMessage.title}</p>
              <p className="text-slate-300 mt-0.5 leading-relaxed">{toastMessage.text}</p>
            </div>
          </div>
        )}
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          onOpenIntegrations={() => setShowIntegrationsModal(true)}
        />
        {showIntegrationsModal && (
          <IntegrationsModal
            onClose={() => setShowIntegrationsModal(false)}
            onSaved={() => setSyncVersion((v) => v + 1)}
          />
        )}
      </>
    );
  }

  const currentUser = authSession;

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900 flex flex-col font-sans">
      {/* Toast Alert Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 flex items-start gap-3 animate-in slide-in-from-bottom-5">
          {toastMessage.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          ) : toastMessage.type === 'warning' ? (
            <WifiOff className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div className="text-xs">
            <p className="font-bold text-white text-sm">{toastMessage.title}</p>
            <p className="text-slate-300 mt-0.5 leading-relaxed">{toastMessage.text}</p>
          </div>
        </div>
      )}

      {/* Main Top Navigation */}
      <Navbar
        currentUser={currentUser}
        currentRole={currentRole}
        onRoleChange={handleRoleChange}
        isMobileFrame={isMobileFrame}
        onToggleMobileFrame={() => setIsMobileFrame(!isMobileFrame)}
        isOfflineMode={isOfflineMode}
        onToggleOfflineMode={() => setIsOfflineMode(!isOfflineMode)}
        notifications={notifications}
        onResetData={handleResetData}
        onOpenReportById={handleOpenReportById}
        onLogout={handleLogout}
        onOpenIntegrations={() => setShowIntegrationsModal(true)}
      />

      {/* Main Body Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {/* If Mobile Mockup Frame is active */}
        {isMobileFrame ? (
          <div className="flex flex-col items-center justify-center my-4">
            <div className="text-center mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center justify-center gap-1.5">
                <Smartphone className="w-4 h-4 text-blue-600" />
                Pratinjau Layar Smartphone PWA (Progressive Web App)
              </span>
              <p className="text-[11px] text-slate-400">
                Simulasi tampilan pada smartphone warga &amp; petugas lapangan di lokasi.
              </p>
            </div>

            {/* Smartphone Case Frame */}
            <div className="w-[390px] h-[820px] bg-slate-900 rounded-[50px] p-3.5 shadow-2xl border-4 border-slate-800 relative flex flex-col overflow-hidden">
              {/* Speaker notch */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-full z-30 flex items-center justify-center">
                <div className="w-3 h-3 rounded-full bg-slate-900 mr-2" />
                <div className="w-8 h-1 bg-slate-800 rounded-full" />
              </div>

              {/* Mobile Screen Container */}
              <div className="flex-1 bg-slate-50 rounded-[38px] overflow-y-auto pt-6 pb-4 px-3 relative z-10">
                {currentRole === 'warga' && (
                  <WargaView
                    reports={reports}
                    currentUser={currentUser}
                    onSubmitReport={handleSubmitReport}
                    onSubmitRating={handleSubmitRating}
                    isOfflineMode={isOfflineMode}
                    offlineQueue={offlineQueue}
                    onSyncOffline={handleSyncOffline}
                    onOpenIntegrations={() => setShowIntegrationsModal(true)}
                  />
                )}

                {currentRole === 'admin' && (
                  <AdminDashboard
                    reports={reports}
                    onDisposisiReport={handleDisposisiReport}
                    onRejectReport={handleRejectReport}
                    onOpenReportDetail={setActiveReportDetail}
                  />
                )}

                {currentRole === 'petugas' && (
                  <PetugasTaskBoard
                    reports={reports}
                    currentOfficer={currentUser}
                    onStartTask={handleStartTask}
                    onResolveTask={handleResolveTask}
                  />
                )}
              </div>

              {/* Bottom gesture bar */}
              <div className="w-32 h-1 bg-slate-600 rounded-full mx-auto mt-2" />
            </div>
          </div>
        ) : (
          /* Normal Responsive Desktop/Tablet Layout */
          <div>
            {currentRole === 'warga' && (
              <WargaView
                reports={reports}
                currentUser={currentUser}
                onSubmitReport={handleSubmitReport}
                onSubmitRating={handleSubmitRating}
                isOfflineMode={isOfflineMode}
                offlineQueue={offlineQueue}
                onSyncOffline={handleSyncOffline}
                onOpenIntegrations={() => setShowIntegrationsModal(true)}
              />
            )}

            {currentRole === 'admin' && (
              <AdminDashboard
                reports={reports}
                onDisposisiReport={handleDisposisiReport}
                onRejectReport={handleRejectReport}
                onOpenReportDetail={setActiveReportDetail}
              />
            )}

            {currentRole === 'petugas' && (
              <PetugasTaskBoard
                reports={reports}
                currentOfficer={currentUser}
                onStartTask={handleStartTask}
                onResolveTask={handleResolveTask}
              />
            )}
          </div>
        )}
      </main>

      {/* Modal for opening report from notification */}
      {activeReportDetail && (
        <TrackingTimeline
          report={activeReportDetail}
          onClose={() => setActiveReportDetail(null)}
          onOpenRating={() => {}}
        />
      )}

      {/* Integrations Modal (Supabase, Google Auth, Gemini AI, ML) */}
      {showIntegrationsModal && (
        <IntegrationsModal
          onClose={() => setShowIntegrationsModal(false)}
          onSaved={() => setSyncVersion((v) => v + 1)}
        />
      )}

      {/* Global Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            &copy; 2026 <strong>SiLaporWarga</strong> &bull; Prototipe MVP Sistem Pengaduan, Disposisi &amp; Monitoring Pelayanan Publik.
          </p>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Standar SLA Aktif</span>
            <span>&bull;</span>
            <span>Geotagging Presisi</span>
            <span>&bull;</span>
            <span>Validasi Bukti Foto</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
