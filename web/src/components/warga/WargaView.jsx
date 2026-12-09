import React, { useState } from 'react';
import ReportForm from './ReportForm';
import ReportCard from './ReportCard';
import TrackingTimeline from './TrackingTimeline';
import RatingModal from './RatingModal';
import { 
  PlusCircle, 
  FileText, 
  Globe, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  WifiOff,
  RefreshCw
} from 'lucide-react';

export default function WargaView({ 
  reports, 
  currentUser, 
  onSubmitReport, 
  onSubmitRating, 
  isOfflineMode,
  offlineQueue,
  onSyncOffline,
  onOpenIntegrations
}) {
  const [activeTab, setActiveTab] = useState('lapor'); // 'lapor' | 'riwayat' | 'publik'
  const [selectedReport, setSelectedReport] = useState(null);
  const [ratingReport, setRatingReport] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');

  // Filter reports belonging to the current logged-in citizen
  const myReports = reports.filter(r => 
    (currentUser.id && r.userId === currentUser.id) ||
    (currentUser.email && r.reporter?.email === currentUser.email) ||
    (currentUser.nik && r.reporter?.nik === currentUser.nik) ||
    (r.isAnonymous && r.reporter?.userId === currentUser.id)
  );

  const filteredPublicReports = reports.filter(r => {
    const matchesSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategoryFilter === 'all' || r.category === selectedCategoryFilter;
    return matchesSearch && matchesCat;
  });

  const resolvedCount = myReports.filter(r => r.status === 'selesai').length;
  const inProgressCount = myReports.filter(r => ['diverifikasi', 'didisposisi', 'diproses'].includes(r.status)).length;

  return (
    <div className="space-y-6">
      {/* Top Banner & Profile Info */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            className="w-14 h-14 rounded-2xl object-cover border-2 border-blue-500 shadow-sm"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">{currentUser.name}</h1>
              <span className="text-[11px] bg-blue-100 text-blue-700 font-semibold px-2 py-0.5 rounded-full border border-blue-200">
                Warga Terverifikasi
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              NIK: <span className="font-mono">{currentUser.nik}</span> &bull; {currentUser.phone}
            </p>
          </div>
        </div>

        {/* Quick metrics */}
        <div className="grid grid-cols-3 gap-3 w-full md:w-auto">
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-center">
            <span className="text-lg font-bold text-slate-900">{myReports.length}</span>
            <span className="text-[10px] text-slate-500 block">Total Laporan</span>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-xl px-4 py-2 text-center">
            <span className="text-lg font-bold text-purple-700">{inProgressCount}</span>
            <span className="text-[10px] text-purple-600 block">Diproses</span>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2 text-center">
            <span className="text-lg font-bold text-emerald-700">{resolvedCount}</span>
            <span className="text-[10px] text-emerald-600 block">Selesai</span>
          </div>
        </div>
      </div>

      {/* Offline Queue Notice */}
      {offlineQueue && offlineQueue.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <WifiOff className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-bold">
                Terdapat {offlineQueue.length} laporan dalam antrean offline perangkat Anda.
              </p>
              <p className="text-amber-700 text-[11px]">
                Data tersimpan di memori lokal saat koneksi lambat/terputus.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSyncOffline}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sinkronkan Sekarang
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('lapor')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'lapor'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          <span>Buat Pengaduan</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('riwayat')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer relative ${
            activeTab === 'riwayat'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Riwayat Laporan Saya</span>
          {myReports.length > 0 && (
            <span className="text-[10px] bg-white/30 text-current px-1.5 py-0.2 rounded-full font-bold ml-1">
              {myReports.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('publik')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'publik'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>Laporan Publik Sekitar</span>
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'lapor' && (
        <ReportForm
          currentUser={currentUser}
          existingReports={reports}
          onSubmitReport={(newRep) => {
            onSubmitReport(newRep);
            setActiveTab('riwayat');
          }}
          isOfflineMode={isOfflineMode}
          onOpenIntegrations={onOpenIntegrations}
        />
      )}

      {activeTab === 'riwayat' && (
        <div>
          {myReports.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-700">Belum Ada Riwayat Laporan</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
                Anda belum pernah mengirim pengaduan. Laporkan masalah di lingkungan Anda untuk segera kami tindak lanjuti.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('lapor')}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-blue-700 transition-colors"
              >
                Kirim Pengaduan Pertama
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myReports.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  onClick={() => setSelectedReport(report)}
                  onOpenRating={(rep) => setRatingReport(rep)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'publik' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari ID tiket, kata kunci, masalah..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Semua Kategori Masalah</option>
                <option value="infrastruktur">Jalan & Infrastruktur</option>
                <option value="sampah">Sampah & Kebersihan</option>
                <option value="penerangan">Penerangan & Kelistrikan</option>
                <option value="drainase">Drainase & Banjir</option>
                <option value="keamanan">Keamanan & Ketertiban</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPublicReports.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                onClick={() => setSelectedReport(report)}
                onOpenRating={(rep) => setRatingReport(rep)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Modal Tracking Detail */}
      {selectedReport && (
        <TrackingTimeline
          report={selectedReport}
          onClose={() => setSelectedReport(null)}
          onOpenRating={(rep) => {
            setSelectedReport(null);
            setRatingReport(rep);
          }}
        />
      )}

      {/* Modal Rating */}
      {ratingReport && (
        <RatingModal
          report={ratingReport}
          onClose={() => setRatingReport(null)}
          onSubmitRating={onSubmitRating}
        />
      )}
    </div>
  );
}
