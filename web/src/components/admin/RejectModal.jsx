import React, { useState } from 'react';
import { AlertCircle, X, ShieldX, Check } from 'lucide-react';

const REASONS = [
  'Laporan Tidak Valid / Foto Tidak Sesuai Lokasi Asli',
  'Bukan Kewenangan Pemerintah Kota (Aset Pribadi/Swasta)',
  'Laporan Spam / Hoax / Mengandung Unsur Ujaran Kebencian',
  'Duplikasi Laporan (Sudah ditangani di tiket lain)',
  'Informasi Lokasi Tidak Lengkap / Tidak Dapat Ditemukan'
];

export default function RejectModal({ report, onClose, onConfirmReject }) {
  const [selectedReason, setSelectedReason] = useState(REASONS[0]);
  const [notes, setNotes] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirmReject(report.id, {
      reason: selectedReason,
      notes: notes.trim() || selectedReason,
      rejectedAt: new Date().toISOString(),
      rejectedBy: 'Hendra Wijaya (Admin Dispatcher)'
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-rose-600 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldX className="w-6 h-6 text-rose-200" />
            <div>
              <h3 className="font-bold text-base">Tolak Pengaduan</h3>
              <p className="text-xs text-rose-100 font-mono">{report.id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-rose-200 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-slate-600">
            Pemberitahuan resmi beserta alasan penolakan akan dikirimkan ke pelapor secara transparan.
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Pilih Alasan Penolakan:
            </label>
            <div className="space-y-2">
              {REASONS.map((reason) => (
                <label
                  key={reason}
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                    selectedReason === reason
                      ? 'border-rose-500 bg-rose-50 text-rose-950 font-semibold'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="reason"
                    checked={selectedReason === reason}
                    onChange={() => setSelectedReason(reason)}
                    className="mt-0.5 text-rose-600 focus:ring-rose-500"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Catatan Tambahan untuk Warga (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Berikan penjelasan atau saran kontak instansi terkait yang tepat..."
              className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batalkan
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-500/25 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Konfirmasi Tolak
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
