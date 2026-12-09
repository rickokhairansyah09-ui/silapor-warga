import React, { useState } from 'react';
import { Sparkles, Eye, ArrowLeftRight, CheckCircle2 } from 'lucide-react';

export default function BeforeAfterViewer({ beforeUrl, afterUrl, title = 'Perbandingan Kondisi Lapangan' }) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [mode, setMode] = useState('slider'); // 'slider' | 'side-by-side'

  if (!beforeUrl && !afterUrl) {
    return null;
  }

  if (beforeUrl && !afterUrl) {
    return (
      <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
        <div className="relative aspect-video w-full overflow-hidden">
          <img src={beforeUrl} alt="Foto Sebelum Perbaikan" className="w-full h-full object-cover" />
          <span className="absolute top-2 left-2 bg-red-600/90 text-white text-xs font-bold px-2.5 py-1 rounded-md shadow-sm">
            FOTO SEBELUM
          </span>
        </div>
        <div className="p-3 bg-white text-xs text-slate-500 flex items-center justify-between border-t border-slate-200">
          <span>Foto bukti pengaduan warga</span>
          <span className="italic text-amber-600 font-medium">Menunggu pengerjaan & foto bukti sesudah</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shadow-sm">
      {/* Header bar */}
      <div className="px-3 py-2 bg-slate-800 text-white flex items-center justify-between text-xs border-b border-slate-700">
        <div className="flex items-center gap-1.5 font-medium">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>{title}</span>
        </div>
        <div className="flex items-center gap-1 bg-slate-700 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setMode('slider')}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-all ${
              mode === 'slider' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
            }`}
          >
            Slider Interaktif
          </button>
          <button
            type="button"
            onClick={() => setMode('side-by-side')}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-all ${
              mode === 'side-by-side' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
            }`}
          >
            Berdampingan
          </button>
        </div>
      </div>

      {mode === 'slider' ? (
        <div className="relative aspect-video w-full overflow-hidden select-none group">
          {/* After image (background) */}
          <img
            src={afterUrl}
            alt="Foto Sesudah Perbaikan"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <span className="absolute top-3 right-3 bg-emerald-600/90 backdrop-blur-xs text-white text-xs font-bold px-2.5 py-1 rounded-md shadow-md z-10 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            SESUDAH
          </span>

          {/* Before image (clipped) */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ width: `${sliderPosition}%` }}
          >
            <img
              src={beforeUrl}
              alt="Foto Sebelum Perbaikan"
              className="absolute inset-0 w-full h-full object-cover max-w-none"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <span className="absolute top-3 left-3 bg-red-600/90 backdrop-blur-xs text-white text-xs font-bold px-2.5 py-1 rounded-md shadow-md z-10">
              SEBELUM
            </span>
          </div>

          {/* Divider line & handle */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-2xl cursor-ew-resize z-20 flex items-center justify-center"
            style={{ left: `${sliderPosition}%` }}
          >
            <div className="w-7 h-7 bg-white text-slate-800 rounded-full shadow-lg flex items-center justify-center -ml-0 border border-slate-300">
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Range input for smooth drag */}
          <input
            type="range"
            min="0"
            max="100"
            value={sliderPosition}
            onChange={(e) => setSliderPosition(Number(e.target.value))}
            className="absolute inset-0 opacity-0 cursor-ew-resize w-full h-full z-30"
            title="Geser slider untuk melihat perbandingan"
          />

          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-xs text-white/90 text-[11px] px-3 py-1 rounded-full pointer-events-none z-10">
            Geser ke kiri / kanan untuk membandingkan
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-900">
          <div className="relative aspect-video rounded-lg overflow-hidden">
            <img src={beforeUrl} alt="Sebelum" className="w-full h-full object-cover" />
            <span className="absolute top-2 left-2 bg-red-600/90 text-white text-[11px] font-bold px-2 py-0.5 rounded">
              SEBELUM
            </span>
          </div>
          <div className="relative aspect-video rounded-lg overflow-hidden">
            <img src={afterUrl} alt="Sesudah" className="w-full h-full object-cover" />
            <span className="absolute top-2 right-2 bg-emerald-600/90 text-white text-[11px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              SESUDAH
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
