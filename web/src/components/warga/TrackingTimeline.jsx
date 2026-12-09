import React from 'react';
import { STATUS_LIST } from '../../data/mockData';
import { formatDateTime, calculateSLA } from '../../utils/storage';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../common/Badge';
import InteractiveMap from '../common/InteractiveMap';
import BeforeAfterViewer from '../common/BeforeAfterViewer';
import { 
  CheckCircle2, 
  Clock, 
  MapPin, 
  User, 
  Building, 
  Star, 
  ArrowRight, 
  X, 
  ShieldCheck, 
  Calendar,
  AlertTriangle,
  Award
} from 'lucide-react';

export default function TrackingTimeline({ report, onClose, onOpenRating }) {
  if (!report) return null;

  const currentStatusObj = STATUS_LIST.find(s => s.id === report.status) || STATUS_LIST[0];
  const currentStep = currentStatusObj.step;
  const slaInfo = calculateSLA(report);

  const mainSteps = [
    { id: 'menunggu', label: 'Diterima', step: 1, desc: 'Laporan masuk ke sistem' },
    { id: 'diverifikasi', label: 'Diverifikasi', step: 2, desc: 'Divalidasi admin pusat' },
    { id: 'didisposisi', label: 'Disposisi', step: 3, desc: 'Diteruskan ke dinas' },
    { id: 'diproses', label: 'Diproses', step: 4, desc: 'Pengerjaan lapangan' },
    { id: 'selesai', label: 'Selesai', step: 5, desc: 'Tuntas & bukti foto' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto border border-slate-200">
        {/* Modal Header */}
        <div className="sticky top-0 z-20 bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs bg-blue-600 px-2.5 py-1 rounded-md font-bold tracking-wider">
              {report.id}
            </span>
            <span className="text-xs text-slate-400">|</span>
            <CategoryBadge categoryId={report.category} />
            <PriorityBadge priority={report.priority} />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Title & Description */}
          <div>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                {report.title}
              </h2>
              <StatusBadge status={report.status} />
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
              {report.description}
            </p>
          </div>

          {/* Stepper Progress Bar (5 Steps) */}
          {report.status !== 'ditolak' && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-3">
                Progres Tahapan Penanganan
              </span>
              <div className="relative">
                {/* Connecting track */}
                <div className="absolute top-4 left-6 right-6 h-1 bg-slate-200 -z-0">
                  <div
                    className="h-full bg-blue-600 transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, ((currentStep - 1) / 4) * 100))}%` }}
                  />
                </div>

                <div className="grid grid-cols-5 relative z-10">
                  {mainSteps.map((s) => {
                    const isDone = currentStep >= s.step;
                    const isCurrent = currentStep === s.step;
                    return (
                      <div key={s.id} className="flex flex-col items-center text-center">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all shadow-xs ${
                            isDone
                              ? 'bg-blue-600 text-white'
                              : 'bg-white text-slate-400 border-2 border-slate-300'
                          } ${isCurrent ? 'ring-4 ring-blue-500/30 scale-110' : ''}`}
                        >
                          {isDone ? <CheckCircle2 className="w-4 h-4" /> : s.step}
                        </div>
                        <span className={`text-[11px] font-bold mt-2 ${isCurrent ? 'text-blue-700' : isDone ? 'text-slate-800' : 'text-slate-400'}`}>
                          {s.label}
                        </span>
                        <span className="text-[9px] text-slate-400 hidden sm:block">
                          {s.desc}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ML Prediction & Photo Timestamp Info */}
          {(report.mlPrediction || report.photoCapturedAt) && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950">
              {report.mlPrediction && (
                <span>
                  <strong>Estimasi ML Regresi:</strong> {report.mlPrediction.displayText} (R²={report.mlPrediction.r2Score})
                </span>
              )}
              {report.photoCapturedAt && (
                <span className="text-[11px] text-blue-800 font-mono">
                  Foto Diambil: {formatDateTime(report.photoCapturedAt)}
                </span>
              )}
            </div>
          )}

          {/* SLA Indicator Card (if disposed) */}
          {report.disposition && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2.5">
                <Building className="w-4 h-4 text-blue-600 shrink-0" />
                <div className="text-xs">
                  <span className="text-slate-500">Unit Penanggung Jawab:</span>
                  <p className="font-bold text-slate-900">{report.disposition.departmentName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Clock className="w-4 h-4 text-slate-500" />
                <div>
                  <span className="text-slate-500">Target SLA:</span>
                  <span className={`ml-1 font-semibold px-2 py-0.5 rounded text-[11px] border ${slaInfo.badgeClass || 'bg-slate-100 text-slate-700'}`}>
                    {slaInfo.label}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Before & After Photo Viewer */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Bukti Visual Kondisi Lapangan
            </h3>
            <BeforeAfterViewer
              beforeUrl={report.photos?.before}
              afterUrl={report.photos?.after || report.resolution?.proofPhoto}
              title={`Foto Bukti ${report.status === 'selesai' ? 'Sebelum & Sesudah Perbaikan' : 'Laporan Awal'}`}
            />
          </div>

          {/* Resolution & Rating Box (if Selesai) */}
          {report.status === 'selesai' && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                  <Award className="w-4 h-4 text-emerald-600" />
                  <span>Catatan Penyelesaian oleh Petugas Lapangan</span>
                </div>
                <span className="text-[11px] text-emerald-700 font-medium">
                  {formatDateTime(report.resolution?.completedAt)}
                </span>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed bg-white/70 p-3 rounded-lg border border-emerald-100">
                "{report.resolution?.notes || 'Perbaikan fasilitas telah diselesaikan dengan baik sesuai standar teknis.'}"
              </p>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-emerald-700">
                  Petugas: <strong>{report.resolution?.officerName || 'Tim Reaksi Cepat'}</strong>
                </span>

                {/* Rating Display or Action */}
                {report.rating ? (
                  <div className="flex items-center gap-1.5 bg-amber-100/80 px-2.5 py-1 rounded-lg border border-amber-300">
                    <div className="flex text-amber-500">
                      {[...Array(report.rating.stars)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span className="text-[11px] font-bold text-amber-900">
                      {report.rating.stars}.0 / 5.0
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenRating(report)}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 fill-white" />
                    Beri Penilaian Warga
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Location & Map */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Lokasi Kejadian & Koordinat
            </h3>
            <div className="text-xs text-slate-700 mb-2 flex items-center gap-1.5 font-medium">
              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>{report.location?.address}</span>
            </div>
            <InteractiveMap
              lat={report.location?.lat || -6.2088}
              lng={report.location?.lng || 106.8456}
              accuracy={report.location?.accuracy}
              isPicker={false}
              height="180px"
            />
          </div>

          {/* Complete Status History Log (Timestamped) */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
              Riwayat Waktu & Jejak Audit (Audit Trail)
            </h3>
            <div className="border-l-2 border-blue-200 ml-3 space-y-4 pl-4">
              {report.timeline?.map((item, idx) => (
                <div key={idx} className="relative">
                  {/* Dot */}
                  <div className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-blue-600 ring-4 ring-white border border-blue-600" />
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                    <span className="text-xs font-bold text-slate-900">
                      {item.title}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {formatDateTime(item.time)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Oleh: <strong className="text-slate-800">{item.actor}</strong>
                  </div>
                  {item.note && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg mt-1 border border-slate-200/80">
                      {item.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-[11px] text-slate-500">
            Pelapor: <strong>{report.reporter?.name}</strong> {report.isAnonymous && '(Identitas Terlindungi)'}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
