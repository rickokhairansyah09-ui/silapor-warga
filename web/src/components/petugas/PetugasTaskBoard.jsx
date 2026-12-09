import React, { useState } from 'react';
import { DEPARTMENTS } from '../../data/mockData';
import { calculateSLA, formatDateTime } from '../../utils/storage';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../common/Badge';
import ResolveTaskModal from './ResolveTaskModal';
import TrackingTimeline from '../warga/TrackingTimeline';
import { 
  HardHat, 
  Clock, 
  MapPin, 
  Play, 
  CheckCircle2, 
  Eye, 
  Building, 
  AlertTriangle, 
  Calendar,
  Sparkles,
  ArrowRight
} from 'lucide-react';

export default function PetugasTaskBoard({ 
  reports, 
  currentOfficer, 
  onStartTask, 
  onResolveTask 
}) {
  const [selectedDeptId, setSelectedDeptId] = useState(currentOfficer.departmentId || 'dinas-pu');
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'in_progress' | 'completed'
  const [resolvingReport, setResolvingReport] = useState(null);
  const [viewingReport, setViewingReport] = useState(null);

  const selectedDept = DEPARTMENTS.find(d => d.id === selectedDeptId) || DEPARTMENTS[0];

  // Filter tasks assigned to this department
  const deptReports = reports.filter(r => r.disposition?.departmentId === selectedDeptId);

  const pendingTasks = deptReports.filter(r => r.status === 'didisposisi');
  const inProgressTasks = deptReports.filter(r => r.status === 'diproses');
  const completedTasks = deptReports.filter(r => r.status === 'selesai');

  const currentTabTasks = 
    activeTab === 'pending' ? pendingTasks :
    activeTab === 'in_progress' ? inProgressTasks : completedTasks;

  return (
    <div className="space-y-6">
      {/* Officer Header & Department Switcher */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-orange-700 text-white rounded-2xl p-5 sm:p-6 shadow-md border border-amber-600 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center shrink-0 border border-white/30 shadow-inner">
            <HardHat className="w-8 h-8 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-black/30 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Petugas Lapangan &amp; Eksekutor
              </span>
              <span className="text-xs text-amber-200">{currentOfficer.name}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold mt-1 tracking-tight">
              Papan Tugas Unit Pelaksana Teknis
            </h1>
            <p className="text-xs text-amber-100 mt-0.5">
              Unit Aktif: <strong>{selectedDept.name}</strong>
            </p>
          </div>
        </div>

        {/* Department Switcher Dropdown */}
        <div className="bg-white/10 backdrop-blur-xs p-2 rounded-xl border border-white/20 w-full md:w-auto">
          <label className="block text-[10px] uppercase font-bold text-amber-200 mb-1">
            Ganti Dinas Pengampu:
          </label>
          <select
            value={selectedDeptId}
            onChange={(e) => setSelectedDeptId(e.target.value)}
            className="w-full bg-white text-slate-800 text-xs font-bold px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
          >
            {DEPARTMENTS.map(dept => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Task Board Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'pending'
              ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>Tugas Baru Masuk</span>
          <span className={`text-[10px] px-2 py-0.2 rounded-full font-bold ${
            activeTab === 'pending' ? 'bg-white/30 text-white' : 'bg-amber-100 text-amber-800'
          }`}>
            {pendingTasks.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('in_progress')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'in_progress'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>Sedang Dikerjakan</span>
          <span className={`text-[10px] px-2 py-0.2 rounded-full font-bold ${
            activeTab === 'in_progress' ? 'bg-white/30 text-white' : 'bg-purple-100 text-purple-800'
          }`}>
            {inProgressTasks.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('completed')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'completed'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>Selesai Ditangani</span>
          <span className={`text-[10px] px-2 py-0.2 rounded-full font-bold ${
            activeTab === 'completed' ? 'bg-white/30 text-white' : 'bg-emerald-100 text-emerald-800'
          }`}>
            {completedTasks.length}
          </span>
        </button>
      </div>

      {/* Task List / Cards */}
      {currentTabTasks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <HardHat className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">Tidak Ada Tugas di Tab Ini</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            Semua tugas di unit <strong>{selectedDept.short}</strong> pada kategori status ini telah terpantau.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {currentTabTasks.map((report) => {
            const sla = calculateSLA(report);

            return (
              <div
                key={report.id}
                className="bg-white rounded-2xl border border-slate-200 hover:shadow-md transition-all p-5 flex flex-col justify-between"
              >
                <div>
                  {/* Top Bar */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {report.id}
                      </span>
                      <PriorityBadge priority={report.priority} />
                    </div>
                    <StatusBadge status={report.status} size="sm" />
                  </div>

                  {/* Title & Category */}
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 line-clamp-2">
                    {report.title}
                  </h3>
                  <div className="mt-1">
                    <CategoryBadge categoryId={report.category} />
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {report.description}
                  </p>

                  {/* Photo Before */}
                  {report.photos?.before && (
                    <div className="mt-3 relative h-32 rounded-xl overflow-hidden bg-slate-100">
                      <img
                        src={report.photos.before}
                        alt="Foto Sebelum"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2 left-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded">
                        FOTO MASALAH LAPANGAN
                      </span>
                    </div>
                  )}

                  {/* Location & SLA Details */}
                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2 font-medium">{report.location?.address}</span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        SLA:
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${sla.badgeClass || 'bg-slate-100 text-slate-700'}`}>
                        {sla.label}
                      </span>
                    </div>

                    {/* Dispatcher Notes */}
                    {report.disposition?.notes && (
                      <div className="text-[11px] bg-indigo-50/70 text-indigo-950 p-2 rounded-lg border border-indigo-100 mt-2">
                        <strong className="block text-[10px] text-indigo-700 uppercase">Instruksi Dispatcher:</strong>
                        {report.disposition.notes}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions Row */}
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewingReport(report)}
                    className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer"
                    title="Lihat Detail & Peta Lengkap"
                  >
                    <Eye className="w-4 h-4" />
                  </button>

                  {/* Action 1: If Didisposisi -> "Mulai Kerjakan" */}
                  {report.status === 'didisposisi' && (
                    <button
                      type="button"
                      onClick={() => onStartTask(report.id, currentOfficer.name)}
                      className="flex-1 py-2.5 px-3 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Mulai Kerjakan</span>
                    </button>
                  )}

                  {/* Action 2: If Diproses -> "Selesaikan & Unggah Bukti" */}
                  {report.status === 'diproses' && (
                    <button
                      type="button"
                      onClick={() => setResolvingReport(report)}
                      className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Selesaikan &amp; Unggah Bukti</span>
                    </button>
                  )}

                  {/* Action 3: If Selesai -> Status pill */}
                  {report.status === 'selesai' && (
                    <span className="flex-1 text-center py-2 text-xs font-bold text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Tuntas Dikerjakan
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Resolve Task Modal */}
      {resolvingReport && (
        <ResolveTaskModal
          report={resolvingReport}
          officer={currentOfficer}
          onClose={() => setResolvingReport(null)}
          onConfirmResolve={onResolveTask}
        />
      )}

      {/* View Detail Modal */}
      {viewingReport && (
        <TrackingTimeline
          report={viewingReport}
          onClose={() => setViewingReport(null)}
        />
      )}
    </div>
  );
}
