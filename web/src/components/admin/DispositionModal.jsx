import React, { useState, useMemo } from 'react';
import { DEPARTMENTS } from '../../data/mockData';
import { predictResolutionHours } from '../../utils/mlModel';
import { generateAdminTriageWithGemini, isGeminiConfigured } from '../../utils/aiService';
import { Building2, Clock, Send, X, Cpu, Sparkles, Loader2 } from 'lucide-react';

export default function DispositionModal({ report, allReports = [], onClose, onConfirmDisposition }) {
  // Pre-select department matching category
  const defaultDept = DEPARTMENTS.find(d => d.category === report.category) || DEPARTMENTS[0];
  const [selectedDeptId, setSelectedDeptId] = useState(defaultDept.id);
  const [priority, setPriority] = useState(report.priority || 'Tinggi');

  const activeWorkload = useMemo(
    () =>
      allReports.filter(
        (r) =>
          (r.status === 'didisposisi' || r.status === 'diproses') &&
          r.disposition?.departmentId === selectedDeptId
      ).length,
    [allReports, selectedDeptId]
  );

  const mlPrediction = useMemo(
    () =>
      predictResolutionHours({
        category: report.category,
        priority,
        workload: activeWorkload || 4,
        distanceKm: 4.0,
        createdAt: report.createdAt,
      }),
    [report.category, report.createdAt, priority, activeWorkload]
  );

  const [slaHours, setSlaHours] = useState(() => Math.max(12, Math.min(72, Math.round(mlPrediction.roundedHours / 6) * 6 || 24)));
  const [instructions, setInstructions] = useState(`Harap segera lakukan inspeksi dan perbaikan terkait ${report.title.toLowerCase()}.`);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiBrief, setAiBrief] = useState(null);
  const [aiError, setAiError] = useState('');

  const handleGeminiTriage = async () => {
    setAiError('');
    if (!isGeminiConfigured()) {
      setAiError('Gemini API Key belum diatur (klik tombol Integrasi & AI di navbar).');
      return;
    }
    setAiLoading(true);
    try {
      const brief = await generateAdminTriageWithGemini(report, mlPrediction);
      setAiBrief(brief);
      if (brief.recommendedDepartmentId && DEPARTMENTS.some((d) => d.id === brief.recommendedDepartmentId)) {
        setSelectedDeptId(brief.recommendedDepartmentId);
      }
      if (brief.recommendedPriority) {
        setPriority(brief.recommendedPriority);
      }
      if (Array.isArray(brief.fieldChecklist) && brief.fieldChecklist.length > 0) {
        setInstructions(`${brief.executiveSummary} Langkah: ${brief.fieldChecklist.join('; ')}.`);
      }
    } catch (err) {
      setAiError(err.message || 'Gagal memuat analisis Gemini AI.');
    } finally {
      setAiLoading(false);
    }
  };

  const handlePriorityChange = (p) => {
    setPriority(p);
    if (p === 'Darurat') setSlaHours(12);
    else if (p === 'Tinggi') setSlaHours(24);
    else if (p === 'Sedang') setSlaHours(48);
    else setSlaHours(72);
  };

  const handleQuickSubmit = (e) => {
    e.preventDefault();
    const dept = DEPARTMENTS.find(d => d.id === selectedDeptId);
    
    // Calculate SLA deadline from now
    const deadline = new Date();
    deadline.setHours(deadline.getHours() + Number(slaHours));

    onConfirmDisposition(report.id, {
      departmentId: dept.id,
      departmentName: dept.name,
      dispatcherName: 'Hendra Wijaya (Admin Dispatcher Pusat)',
      dispatchedAt: new Date().toISOString(),
      slaHours: Number(slaHours),
      slaDeadline: deadline.toISOString(),
      priority,
      notes: instructions.trim()
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] bg-blue-600 px-2 py-0.5 rounded font-bold">
                {report.id}
              </span>
              <span className="text-xs text-indigo-300 font-semibold uppercase tracking-wider">
                Triase & Disposisi Cepat
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-1 line-clamp-1">
              {report.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleQuickSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* ML Regression Recommendation & Gemini AI Triage */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-indigo-200 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-indigo-950 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-blue-600" />
                Estimasi ML Regresi: {mlPrediction.displayText}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSlaHours(Math.max(12, Math.min(72, mlPrediction.roundedHours)))}
                  className="px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                >
                  Pakai SLA ML ({mlPrediction.roundedHours}j)
                </button>
                <button
                  type="button"
                  onClick={handleGeminiTriage}
                  disabled={aiLoading}
                  className="px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  {aiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-amber-300" />}
                  <span>Ringkasan Gemini AI</span>
                </button>
              </div>
            </div>
            {aiError && <p className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded border border-amber-200">{aiError}</p>}
            {aiBrief && (
              <div className="p-2.5 bg-white rounded-lg border border-indigo-200 text-[11px] space-y-1">
                <p className="font-bold text-indigo-900">{aiBrief.source}</p>
                <p className="text-slate-700">{aiBrief.executiveSummary}</p>
              </div>
            )}
          </div>

          {/* Target Department Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-indigo-600" />
              1. Pilih Instansi / Dinas Berwenang
            </label>
            <div className="space-y-2">
              {DEPARTMENTS.map((dept) => {
                const isSelected = selectedDeptId === dept.id;
                return (
                  <label
                    key={dept.id}
                    className={`flex items-center justify-between p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/80 font-bold text-indigo-950 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="dept"
                        checked={isSelected}
                        onChange={() => setSelectedDeptId(dept.id)}
                        className="text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>{dept.name}</span>
                    </div>
                    {isSelected && (
                      <span className="text-[10px] bg-indigo-600 text-white px-2 py-0.5 rounded-full font-medium">
                        Rekomendasi Otomatis
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>

          {/* Priority & SLA Hours */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Tingkat Prioritas
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {['Rendah', 'Sedang', 'Tinggi', 'Darurat'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePriorityChange(p)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all border ${
                      priority === p
                        ? p === 'Darurat'
                          ? 'bg-red-600 text-white border-red-600'
                          : p === 'Tinggi'
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-600" />
                Target Batas SLA
              </label>
              <select
                value={slaHours}
                onChange={(e) => setSlaHours(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value={12}>12 Jam (Darurat)</option>
                <option value={24}>24 Jam (1 Hari)</option>
                <option value={36}>36 Jam (1.5 Hari)</option>
                <option value={48}>48 Jam (2 Hari)</option>
                <option value={72}>72 Jam (3 Hari)</option>
              </select>
              <span className="text-[10px] text-slate-500 mt-1 block">
                Sistem menghitung countdown SLA otomatis.
              </span>
            </div>
          </div>

          {/* Disposition Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Instruksi Kerja untuk Petugas Lapangan
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          {/* Action Buttons (< 3 Clicks Requirement) */}
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-500/25 flex items-center justify-center gap-1.5 active:scale-98 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Kirim Disposisi Sekarang (&lt; 3 Klik)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
