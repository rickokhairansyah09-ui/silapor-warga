import React, { useState } from 'react';
import { Star, X, Check, HeartHandshake } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function RatingModal({ report, onClose, onSubmitRating }) {
  const [stars, setStars] = useState(5);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [feedback, setFeedback] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch {}

    onSubmitRating(report.id, {
      stars,
      feedback: feedback.trim() || 'Pelayanan sangat memuaskan dan cepat tanggap.',
      createdAt: new Date().toISOString()
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white text-center relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white p-1 rounded-full hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
            <HeartHandshake className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-xl font-bold">Beri Penilaian Layanan</h3>
          <p className="text-blue-100 text-xs mt-1">
            Laporan <span className="font-mono font-semibold">{report.id}</span> telah selesai ditangani. Seberapa puas Anda dengan hasil perbaikan?
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Star selector */}
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((starVal) => {
                const isFilled = (hoveredStar || stars) >= starVal;
                return (
                  <button
                    key={starVal}
                    type="button"
                    onMouseEnter={() => setHoveredStar(starVal)}
                    onMouseLeave={() => setHoveredStar(0)}
                    onClick={() => setStars(starVal)}
                    className="p-1 text-slate-300 hover:scale-115 transition-transform cursor-pointer"
                  >
                    <Star
                      className={`w-9 h-9 ${
                        isFilled
                          ? 'text-amber-400 fill-amber-400 drop-shadow-xs'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-semibold text-slate-600">
              {stars === 5 && '🌟 Sangat Puas & Cepat Tanggap'}
              {stars === 4 && '👍 Puas dengan Hasil Perbaikan'}
              {stars === 3 && '😐 Cukup Memuaskan'}
              {stars === 2 && '👎 Kurang Memuaskan'}
              {stars === 1 && '⚠️ Sangat Mengecewakan'}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ulasan / Pesan untuk Tim Petugas (Opsional)
            </label>
            <textarea
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Contoh: Petugas sangat ramah, pengerjaan rapi dan cepat selesai. Terima kasih banyak!"
              className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Nanti Saja
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-500/25 transition-all flex items-center justify-center gap-1.5 active:scale-98"
            >
              <Check className="w-4 h-4" />
              Kirim Penilaian
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
