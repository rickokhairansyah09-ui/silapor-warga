import React, { useState } from 'react';
import { X, Database, Sparkles, Cpu, CheckCircle2, AlertTriangle, Save, ExternalLink } from 'lucide-react';
import { getSupabaseConfig, saveSupabaseConfig, isSupabaseConfigured } from '../../utils/supabaseClient';
import { getGeminiApiKey, saveGeminiApiKey, isGeminiConfigured } from '../../utils/aiService';
import { getMLModelSummary } from '../../utils/mlModel';

export default function IntegrationsModal({ onClose, onSaved }) {
  const initialSupa = getSupabaseConfig();
  const [supaUrl, setSupaUrl] = useState(initialSupa.url);
  const [supaKey, setSupaKey] = useState(initialSupa.anonKey);
  const [geminiKey, setGeminiKey] = useState(getGeminiApiKey());
  const [savedBanner, setSavedBanner] = useState(false);

  const mlSummary = getMLModelSummary();

  const handleSave = (e) => {
    e.preventDefault();
    saveSupabaseConfig(supaUrl, supaKey);
    saveGeminiApiKey(geminiKey);
    setSavedBanner(true);
    if (onSaved) onSaved();
    setTimeout(() => {
      setSavedBanner(false);
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto border border-slate-200">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <span>Integrasi Ekosistem AI, Supabase &amp; Machine Learning</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Konfigurasi koneksi backend bersama Web–Mobile, Google Login, Gemini AI API, dan ringkasan model ML.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 sm:p-6 space-y-5">
          {savedBanner && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Konfigurasi berhasil disimpan! Aplikasi langsung menggunakan pengaturan baru.</span>
            </div>
          )}

          {/* Status Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className={`p-3 rounded-xl border text-xs ${isSupabaseConfigured() ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
              <div className="flex items-center justify-between font-bold">
                <span>Supabase + Google Auth</span>
                {isSupabaseConfigured() ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-amber-600" />}
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                {isSupabaseConfigured() ? 'Terhubung (Sync Web-Mobile Aktif)' : 'Mode Demo Lokal (Isi URL & Key di bawah)'}
              </p>
            </div>

            <div className={`p-3 rounded-xl border text-xs ${isGeminiConfigured() ? 'bg-indigo-50 border-indigo-200' : 'bg-amber-50 border-amber-200'}`}>
              <div className="flex items-center justify-between font-bold">
                <span>Gemini AI API</span>
                {isGeminiConfigured() ? <Sparkles className="w-4 h-4 text-indigo-600" /> : <AlertTriangle className="w-4 h-4 text-amber-600" />}
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                {isGeminiConfigured() ? 'Aktif (Gemini 2.5 Flash Live)' : 'Belum diisi (Isi API Key Google AI Studio)'}
              </p>
            </div>

            <div className="p-3 rounded-xl border bg-blue-50 border-blue-200 text-xs">
              <div className="flex items-center justify-between font-bold text-blue-900">
                <span>Model ML Terlatih</span>
                <Cpu className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-[11px] text-blue-800 mt-1">
                Aktif (Regresi R²={mlSummary.regression.metrics.r2_score} &amp; Naive Bayes)
              </p>
            </div>
          </div>

          {/* Supabase Config */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Database className="w-4 h-4 text-emerald-600" />
                1. Konfigurasi Supabase (Database Bersama &amp; Google Login)
              </h4>
              <a
                href="https://supabase.com/dashboard"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-blue-600 hover:underline flex items-center gap-1"
              >
                <span>Buka Dashboard</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Supabase Project URL</label>
              <input
                type="url"
                value={supaUrl}
                onChange={(e) => setSupaUrl(e.target.value)}
                placeholder="https://xxxxxxxxxxxx.supabase.co"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Supabase Anon Public Key</label>
              <input
                type="password"
                value={supaKey}
                onChange={(e) => setSupaKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Catatan: Jalankan file <code className="bg-slate-200 px-1 rounded">supabase/schema.sql</code> di SQL Editor Supabase dan aktifkan Google Provider di Authentication &rarr; Providers.
            </p>
          </div>

          {/* Gemini AI Config */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                2. Google Gemini AI API Key
              </h4>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-blue-600 hover:underline flex items-center gap-1"
              >
                <span>Dapatkan Key Gratis</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Gemini API Key</label>
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Dipakai untuk asisten perumusan keluhan warga dan ringkasan triase teknis di Dashboard Admin Dispatcher.
            </p>
          </div>

          {/* ML Summary Card */}
          <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/60 space-y-2 text-xs">
            <h4 className="font-bold text-blue-950 flex items-center gap-1.5 uppercase tracking-wider">
              <Cpu className="w-4 h-4 text-blue-600" />
              3. Ringkasan Model Machine Learning (Bawaan dari Training Python)
            </h4>
            <p className="text-blue-900">
              Dilatih dari <strong>{mlSummary.dataset.total_samples} data historis</strong> (split {mlSummary.dataset.split_ratio}):
            </p>
            <ul className="list-disc list-inside text-blue-900 space-y-1 text-[11px]">
              <li>
                <strong>{mlSummary.regression.algorithm}:</strong> MAE = <strong>{mlSummary.regression.metrics.mae_hours} jam</strong>, RMSE = <strong>{mlSummary.regression.metrics.rmse_hours} jam</strong>, R² = <strong>{mlSummary.regression.metrics.r2_score}</strong>
              </li>
              <li>
                <strong>{mlSummary.classification.algorithm}:</strong> Akurasi Data Uji = <strong>{(mlSummary.classification.metrics.accuracy * 100).toFixed(1)}%</strong> ({mlSummary.classification.vocabSize} kosakata terlatih)
              </li>
            </ul>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan Konfigurasi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
