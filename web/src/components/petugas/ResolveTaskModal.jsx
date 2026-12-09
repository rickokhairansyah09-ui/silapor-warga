import React, { useState } from 'react';
import { Camera, Upload, CheckCircle2, AlertTriangle, X, Image as ImageIcon, Sparkles } from 'lucide-react';

const RESOLUTION_SAMPLE_PHOTOS = [
  { label: 'Jalan Sudah Diaspal Rapi', url: 'https://images.unsplash.com/photo-1584463699042-30d879201509?w=800&auto=format&fit=crop&q=80' },
  { label: 'Sampah Bersih Diangkut', url: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800&auto=format&fit=crop&q=80' },
  { label: 'Lampu PJU Menyala Terang', url: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&auto=format&fit=crop&q=80' },
  { label: 'Drainase Lancar Dibersihkan', url: 'https://images.unsplash.com/photo-1584972191378-d70853fc47cc?w=800&auto=format&fit=crop&q=80' },
];

export default function ResolveTaskModal({ report, officer, onClose, onConfirmResolve }) {
  const [proofPhoto, setProofPhoto] = useState(RESOLUTION_SAMPLE_PHOTOS[0].url);
  const [notes, setNotes] = useState('Pekerjaan perbaikan fisik di lapangan telah tuntas diselesaikan oleh regu teknis.');
  const [officerName, setOfficerName] = useState(officer.name || 'Agus Pratama & Tim Reaksi Cepat');
  const [validationError, setValidationError] = useState('');

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setProofPhoto(event.target.result);
      setValidationError('');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // STRICT VALIDATION (Acceptance Criteria #3)
    if (!proofPhoto) {
      setValidationError('Peringatan PRD: Tiket laporan TIDAK DAPAT ditandai sebagai Selesai tanpa melampirkan minimal 1 bukti foto penyelesaian (Foto Sesudah)!');
      return;
    }

    if (!notes.trim()) {
      setValidationError('Harap isi catatan penyelesaian pengerjaan.');
      return;
    }

    onConfirmResolve(report.id, {
      officerName: officerName.trim(),
      completedAt: new Date().toISOString(),
      notes: notes.trim(),
      proofPhoto
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150 border border-slate-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-700 to-teal-800 text-white p-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs bg-emerald-900/80 px-2 py-0.5 rounded font-bold">
                {report.id}
              </span>
              <span className="text-xs text-emerald-200 font-semibold uppercase tracking-wider">
                Laporan Penyelesaian Tugas Lapangan
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-1">
              Selesaikan Tiket Pekerjaan
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Validation Notice / Rule Highlight */}
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Kriteria Penerimaan Sistem (PRD 4.3 &amp; 7):</span>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Petugas wajib melampirkan minimal 1 (satu) foto bukti "Sesudah" perbaikan dan deskripsi hasil pengerjaan sebelum tiket dapat ditutup secara sah.
              </p>
            </div>
          </div>

          {validationError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-bold flex items-center gap-2 animate-shake">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Side by side: Before Photo vs After Photo Upload */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              1. Unggah Foto Bukti "Sesudah" Perbaikan (Wajib)
            </label>
            <div className="grid grid-cols-2 gap-3">
              {/* Original Before Photo for reference */}
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative aspect-video">
                <img
                  src={report.photos?.before}
                  alt="Kondisi Sebelum"
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                  SEBELUM
                </span>
              </div>

              {/* After Photo Preview */}
              <div className="rounded-xl overflow-hidden border-2 border-emerald-500 bg-slate-100 relative aspect-video flex items-center justify-center">
                {proofPhoto ? (
                  <>
                    <img
                      src={proofPhoto}
                      alt="Kondisi Sesudah"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 right-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      SESUDAH
                    </span>
                  </>
                ) : (
                  <div className="text-center p-2 text-slate-400">
                    <ImageIcon className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                    <span className="text-[11px] text-rose-600 font-bold block">
                      Foto bukti wajib diunggah
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Upload Buttons */}
            <div className="mt-3 flex items-center gap-2">
              <input
                type="file"
                accept="image/*"
                id="after-photo-input"
                onChange={handleFileUpload}
                className="hidden"
              />
              <label
                htmlFor="after-photo-input"
                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" />
                Ambil Foto Kamera Lapangan
              </label>
              <label
                htmlFor="after-photo-input"
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 cursor-pointer flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                Pilih File Galeri
              </label>
            </div>

            {/* Quick Presets for Demo */}
            <div className="mt-2.5 pt-2 border-t border-slate-100">
              <span className="text-[10px] text-slate-500 block mb-1">
                Contoh Cepat Hasil Perbaikan:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {RESOLUTION_SAMPLE_PHOTOS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setProofPhoto(sample.url);
                      setValidationError('');
                    }}
                    className={`text-[10px] p-1.5 rounded border text-left truncate transition-all cursor-pointer ${
                      proofPhoto === sample.url
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-bold'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Officer Name & Team */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Nama Petugas / Regu Lapangan
            </label>
            <input
              type="text"
              required
              value={officerName}
              onChange={(e) => setOfficerName(e.target.value)}
              className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Completion Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Catatan &amp; Rincian Pekerjaan Selesai
            </label>
            <textarea
              rows={3}
              required
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setValidationError('');
              }}
              placeholder="Jelaskan tindakan teknis yang telah diambil (contoh: pembersihan saluran, penambalan aspal, pemasangan bohlam baru)..."
              className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            />
          </div>

          {/* Submit Actions */}
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Kembali
            </button>
            <button
              type="submit"
              className="flex-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-500/25 flex items-center justify-center gap-1.5 active:scale-98 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Tutup Tiket Sebagai "Selesai Ditangani"
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
