import React, { useState } from 'react';
import { STATUS_LIST, DEPARTMENTS, CATEGORIES } from '../../data/mockData';
import { calculateSLA, formatDateTime } from '../../utils/storage';
import { getMLModelSummary, predictResolutionHours } from '../../utils/mlModel';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../common/Badge';
import DispositionModal from './DispositionModal';
import RejectModal from './RejectModal';
import TrackingTimeline from '../warga/TrackingTimeline';
import { 
  ShieldAlert, 
  Clock, 
  Send, 
  XCircle, 
  CheckCircle2, 
  AlertTriangle, 
  Filter, 
  Search, 
  Building, 
  Eye, 
  ArrowUpRight, 
  Layers, 
  Sparkles,
  Flame,
  FileCheck2,
  Download,
  Cpu
} from 'lucide-react';

export default function AdminDashboard({ 
  reports, 
  onDisposisiReport, 
  onRejectReport,
  onOpenReportDetail 
}) {
  const [selectedReportForDisposisi, setSelectedReportForDisposisi] = useState(null);
  const [selectedReportForReject, setSelectedReportForReject] = useState(null);
  const [viewingReport, setViewingReport] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [slaFilter, setSlaFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Counts
  const totalReports = reports.length;
  const pendingCount = reports.filter(r => r.status === 'menunggu').length;
  const dispatchedCount = reports.filter(r => r.status === 'didisposisi').length;
  const inProgressCount = reports.filter(r => r.status === 'diproses').length;
  const completedCount = reports.filter(r => r.status === 'selesai').length;
  const rejectedCount = reports.filter(r => r.status === 'ditolak').length;

  // SLA calculations
  const overdueReports = reports.filter(r => calculateSLA(r).status === 'breached');
  const warningReports = reports.filter(r => calculateSLA(r).status === 'warning');
  const mlSummary = getMLModelSummary();
  const avgPredictedSla = reports.length
    ? Math.round(
        reports.reduce(
          (acc, r) =>
            acc +
            (r.mlPrediction?.roundedHours ||
              predictResolutionHours({
                category: r.category,
                priority: r.priority,
                workload: inProgressCount + dispatchedCount,
              }).roundedHours),
          0
        ) / reports.length
      )
    : 0;

  // Filtered list
  const filteredReports = reports.filter(r => {
    const matchesSearch = 
      r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.location.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.reporter?.name.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchesDept = deptFilter === 'all' || r.disposition?.departmentId === deptFilter;
    
    const sla = calculateSLA(r).status;
    const matchesSla = 
      slaFilter === 'all' || 
      (slaFilter === 'breached' && sla === 'breached') ||
      (slaFilter === 'warning' && sla === 'warning');

    return matchesSearch && matchesStatus && matchesDept && matchesSla;
  });

  const handleExportCSV = () => {
    const csvHeader = "ID,Tanggal,Kategori,Judul,Pelapor,Status,Dinas,Prioritas\n";
    const csvRows = reports.map(r => 
      `"${r.id}","${r.createdAt}","${r.category}","${r.title.replace(/"/g, '""')}","${r.reporter?.name}","${r.status}","${r.disposition?.departmentName || '-'}","${r.priority}"`
    ).join("\n");
    
    const blob = new Blob([csvHeader + csvRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Rekap_Pengaduan_Masyarakat_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-md border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              Command Center Pelayanan Publik
            </span>
            <span className="text-xs text-slate-400">Pusat Kendali Pengaduan</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold mt-1 tracking-tight">
            Dashboard Dispatcher &amp; Pemantauan SLA
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Triase laporan warga masuk, disposisi cepat ke dinas terkait dalam &lt; 3 klik, dan monitor kepatuhan SLA.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 flex items-center gap-2 transition-all cursor-pointer shadow-xs"
        >
          <Download className="w-4 h-4 text-indigo-400" />
          <span>Ekspor Rekap Laporan (.CSV)</span>
        </button>
      </div>

      {/* SLA Alert Banners */}
      {overdueReports.length > 0 && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 flex items-center justify-between gap-3 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-xs sm:text-sm">
                Peringatan: {overdueReports.length} Laporan Melewati Batas Waktu SLA!
              </p>
              <p className="text-[11px] text-rose-700">
                Laporan ini membutuhkan eskalasi darurat ke kepala dinas terkait untuk penanganan segera.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSlaFilter('breached')}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shrink-0 cursor-pointer"
          >
            Lihat Tiket Kritis
          </button>
        </div>
      )}

      {warningReports.length > 0 && slaFilter !== 'breached' && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2 text-xs">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>{warningReports.length} laporan</strong> mendekati batas SLA (&lt; 12 jam tersisa). Harap dorong petugas lapangan.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSlaFilter('warning')}
            className="text-xs text-amber-800 font-bold underline cursor-pointer"
          >
            Tampilkan
          </button>
        </div>
      )}

      {/* Statistics Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div 
          onClick={() => setStatusFilter('all')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'all' ? 'bg-indigo-50 border-indigo-500 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="text-[11px] font-semibold text-slate-500 block">Total Laporan</span>
          <span className="text-2xl font-black text-slate-900">{totalReports}</span>
        </div>

        <div 
          onClick={() => setStatusFilter('menunggu')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'menunggu' ? 'bg-amber-50 border-amber-500 shadow-xs ring-2 ring-amber-400/20' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-amber-700">Perlu Verifikasi</span>
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
          </div>
          <span className="text-2xl font-black text-amber-600">{pendingCount}</span>
        </div>

        <div 
          onClick={() => setStatusFilter('didisposisi')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'didisposisi' ? 'bg-blue-50 border-blue-500 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="text-[11px] font-semibold text-blue-700 block">Didisposisikan</span>
          <span className="text-2xl font-black text-blue-600">{dispatchedCount}</span>
        </div>

        <div 
          onClick={() => setStatusFilter('diproses')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'diproses' ? 'bg-purple-50 border-purple-500 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="text-[11px] font-semibold text-purple-700 block">Sedang Diproses</span>
          <span className="text-2xl font-black text-purple-600">{inProgressCount}</span>
        </div>

        <div 
          onClick={() => setStatusFilter('selesai')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'selesai' ? 'bg-emerald-50 border-emerald-500 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="text-[11px] font-semibold text-emerald-700 block">Selesai Tuntas</span>
          <span className="text-2xl font-black text-emerald-600">{completedCount}</span>
        </div>

        <div 
          onClick={() => setStatusFilter('ditolak')}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'ditolak' ? 'bg-rose-50 border-rose-500 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="text-[11px] font-semibold text-rose-700 block">Ditolak / Invalid</span>
          <span className="text-2xl font-black text-rose-600">{rejectedCount}</span>
        </div>
      </div>

      {/* Machine Learning Analytics & Model Evaluation Card */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white rounded-2xl p-4 sm:p-5 border border-blue-900 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-300 uppercase tracking-wider">
              <Cpu className="w-4 h-4 text-emerald-400" />
              <span>Evaluasi Model Machine Learning (Sains Data Aktif)</span>
            </div>
            <p className="text-xs text-slate-300">
              Dilatih dari <strong>{mlSummary.dataset.total_samples} data historis</strong> ({mlSummary.dataset.split_ratio} train-test) menggunakan <strong>{mlSummary.regression.algorithm}</strong> &amp; <strong>{mlSummary.classification.algorithm}</strong>.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center shrink-0">
            <div className="bg-white/10 rounded-xl px-3 py-2 border border-white/10">
              <span className="text-[10px] text-blue-200 block">Akurasi Regresi (R²)</span>
              <span className="text-sm font-black text-emerald-300">{mlSummary.regression.metrics.r2_score}</span>
            </div>
            <div className="bg-white/10 rounded-xl px-3 py-2 border border-white/10">
              <span className="text-[10px] text-blue-200 block">Error (MAE / RMSE)</span>
              <span className="text-sm font-black text-white">{mlSummary.regression.metrics.mae_hours}j / {mlSummary.regression.metrics.rmse_hours}j</span>
            </div>
            <div className="bg-white/10 rounded-xl px-3 py-2 border border-white/10">
              <span className="text-[10px] text-blue-200 block">Naive Bayes Acc.</span>
              <span className="text-sm font-black text-amber-300">{(mlSummary.classification.metrics.accuracy * 100).toFixed(0)}%</span>
            </div>
            <div className="bg-white/10 rounded-xl px-3 py-2 border border-white/10">
              <span className="text-[10px] text-blue-200 block">Rata-Rata ETA Tiket</span>
              <span className="text-sm font-black text-blue-200">~{avgPredictedSla} jam</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID tiket, kata kunci, nama pelapor..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Semua Status</option>
            <option value="menunggu">Menunggu Verifikasi ({pendingCount})</option>
            <option value="didisposisi">Didisposisikan</option>
            <option value="diproses">Sedang Dikerjakan</option>
            <option value="selesai">Selesai</option>
            <option value="ditolak">Ditolak</option>
          </select>

          {/* Department filter */}
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Semua Dinas Terkait</option>
            {DEPARTMENTS.map(d => (
              <option key={d.id} value={d.id}>{d.short}</option>
            ))}
          </select>

          {/* SLA filter */}
          <select
            value={slaFilter}
            onChange={(e) => setSlaFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Semua Indikator SLA</option>
            <option value="breached">🔴 Melewati Batas SLA</option>
            <option value="warning">🟡 Mendekati Batas SLA</option>
          </select>

          {(statusFilter !== 'all' || deptFilter !== 'all' || slaFilter !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setDeptFilter('all');
                setSlaFilter('all');
                setSearchQuery('');
              }}
              className="px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-xl font-bold transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Table for Verification & Disposisi */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Daftar Antrean &amp; Disposisi ({filteredReports.length} Laporan)
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Kriteria: Verifikasi &amp; Disposisi Cepat &lt; 3 Klik
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/75 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">ID &amp; Tanggal</th>
                <th className="py-3 px-4">Pelapor</th>
                <th className="py-3 px-4">Judul &amp; Kategori</th>
                <th className="py-3 px-4">Lokasi</th>
                <th className="py-3 px-4">Status &amp; SLA</th>
                <th className="py-3 px-4">Instansi Tujuan</th>
                <th className="py-3 px-4 text-center">Aksi Cepat Disposisi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Tidak ada laporan yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredReports.map((report) => {
                  const sla = calculateSLA(report);
                  const isPending = report.status === 'menunggu';

                  return (
                    <tr 
                      key={report.id} 
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isPending ? 'bg-amber-50/30 font-medium' : ''
                      }`}
                    >
                      {/* ID & Date */}
                      <td className="py-3 px-4 align-top">
                        <span className="font-mono font-bold text-slate-900 block">
                          {report.id}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                          {formatDateTime(report.createdAt)}
                        </span>
                        <PriorityBadge priority={report.priority} />
                      </td>

                      {/* Reporter */}
                      <td className="py-3 px-4 align-top">
                        <span className="font-semibold text-slate-800 block">
                          {report.reporter?.name}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {report.isAnonymous ? 'Identitas Terlindungi' : report.reporter?.phone}
                        </span>
                      </td>

                      {/* Title & Category */}
                      <td className="py-3 px-4 align-top max-w-xs">
                        <CategoryBadge categoryId={report.category} />
                        <p className="font-bold text-slate-900 mt-1 line-clamp-2">
                          {report.title}
                        </p>
                      </td>

                      {/* Location */}
                      <td className="py-3 px-4 align-top max-w-[180px]">
                        <span className="text-slate-600 line-clamp-2">
                          {report.location?.address}
                        </span>
                        <span className="text-[10px] text-emerald-700 block mt-0.5">
                          ✓ {report.location?.accuracy}
                        </span>
                      </td>

                      {/* Status & SLA */}
                      <td className="py-3 px-4 align-top">
                        <StatusBadge status={report.status} size="sm" />
                        {report.disposition && (
                          <div className="mt-1">
                            <span className={`inline-block text-[10px] px-2 py-0.5 rounded border ${sla.badgeClass || 'bg-slate-100 text-slate-700'}`}>
                              {sla.label}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Target Department */}
                      <td className="py-3 px-4 align-top">
                        {report.disposition ? (
                          <span className="font-semibold text-slate-800 block">
                            {report.disposition.departmentName.split('(')[1]?.replace(')', '') || report.disposition.departmentName}
                          </span>
                        ) : (
                          <span className="text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded text-[10px] font-bold">
                            Belum Disposisi
                          </span>
                        )}
                      </td>

                      {/* Quick Actions (< 3 Clicks) */}
                      <td className="py-3 px-4 align-top text-center">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          {isPending ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setSelectedReportForDisposisi(report)}
                                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                                title="Klik 1: Buka Disposisi, Pilih Dinas, Kirim!"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Disposisi Cepat</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedReportForReject(report)}
                                className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-bold border border-rose-200 transition-all cursor-pointer"
                                title="Tolak Laporan Invalid / Spam"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setViewingReport(report)}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Lihat Detail</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      {selectedReportForDisposisi && (
        <DispositionModal
          report={selectedReportForDisposisi}
          allReports={reports}
          onClose={() => setSelectedReportForDisposisi(null)}
          onConfirmDisposition={onDisposisiReport}
        />
      )}

      {selectedReportForReject && (
        <RejectModal
          report={selectedReportForReject}
          onClose={() => setSelectedReportForReject(null)}
          onConfirmReject={onRejectReport}
        />
      )}

      {viewingReport && (
        <TrackingTimeline
          report={viewingReport}
          onClose={() => setViewingReport(null)}
        />
      )}
    </div>
  );
}
