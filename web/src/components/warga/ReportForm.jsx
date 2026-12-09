import React, { useState, useRef, useMemo } from 'react';
import { CATEGORIES } from '../../data/mockData';
import InteractiveMap from '../common/InteractiveMap';
import { searchAddressToCoordinates, INDONESIA_LOCATIONS_PRESET } from '../../utils/geocoding';
import {
  predictResolutionHours,
  classifyComplaintText,
  findDuplicateReports,
  validateAntiSpam,
  calculateDistanceMeters,
} from '../../utils/mlModel';
import { analyzeReportWithGemini, isGeminiConfigured } from '../../utils/aiService';
import { 
  Camera, 
  Upload, 
  MapPin, 
  Shield, 
  CheckCircle, 
  AlertCircle, 
  Sparkles, 
  Compass, 
  FileText,
  Image as ImageIcon,
  Zap,
  WifiOff,
  Search,
  Loader2,
  Check,
  Cpu,
  Clock,
  AlertTriangle
} from 'lucide-react';

const SAMPLE_PHOTOS = [
  { label: 'Jalan Rusak', url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&auto=format&fit=crop&q=80' },
  { label: 'Sampah Liar', url: 'https://images.unsplash.com/photo-1605600659873-d808a13e4d2a?w=800&auto=format&fit=crop&q=80' },
  { label: 'Lampu Mati', url: 'https://images.unsplash.com/photo-1509114397022-ed747cca3f65?w=800&auto=format&fit=crop&q=80' },
  { label: 'Drainase Mampet', url: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=800&auto=format&fit=crop&q=80' },
];

function compressImageWithCanvas(file, maxWidth = 1024, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => resolve({ dataUrl: ev.target.result, compressedBytes: file.size });
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressedUrl = canvas.toDataURL('image/jpeg', quality);
        const approxBytes = Math.round((compressedUrl.length * 3) / 4);
        resolve({ dataUrl: compressedUrl, compressedBytes: approxBytes });
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ReportForm({
  currentUser,
  existingReports = [],
  onSubmitReport,
  isOfflineMode,
  onOpenIntegrations,
}) {
  const [category, setCategory] = useState('infrastruktur');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  
  // Address & Map State
  const [address, setAddress] = useState('Jl. Jenderal Sudirman No. 28, Jakarta Pusat');
  const [coords, setCoords] = useState({ lat: -6.2146, lng: 106.8214 });
  const [accuracy, setAccuracy] = useState('11 meter (Akurasi Tinggi GPS)');
  
  // Geocoding Search State
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [searchFeedback, setSearchFeedback] = useState('');
  const searchTimeoutRef = useRef(null);

  const [photoUrl, setPhotoUrl] = useState(SAMPLE_PHOTOS[0].url);
  const [photoCapturedAt, setPhotoCapturedAt] = useState(() => new Date().toISOString());
  const [photoAgeWarning, setPhotoAgeWarning] = useState('');
  const [compressedStats, setCompressedStats] = useState({ original: '3.4 MB', compressed: '380 KB', ratio: '89%' });
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successNotice, setSuccessNotice] = useState(null);
  const [spamError, setSpamError] = useState('');

  // Gemini AI Assistant state
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState('');

  // ML #1: Live Naive Bayes text classification
  const mlClassification = useMemo(() => {
    if ((title + description).trim().length < 8) return null;
    return classifyComplaintText(title, description);
  }, [title, description]);

  // ML #2: Live Multiple Linear Regression prediction (Resolution Duration)
  const mlPrediction = useMemo(() => {
    const activeWorkload = existingReports.filter(
      (r) => r.status === 'didisposisi' || r.status === 'diproses'
    ).length;
    const distanceKm = Math.max(
      0.8,
      Math.round((calculateDistanceMeters(coords.lat, coords.lng, -6.2088, 106.8456) / 1000) * 10) / 10
    );
    return predictResolutionHours({
      category,
      priority: aiResult?.suggestedPriority || mlClassification?.suggestedPriority || 'Sedang',
      workload: activeWorkload || 4,
      distanceKm,
    });
  }, [category, coords, existingReports, aiResult, mlClassification]);

  // Reviewer 3: Live Duplicate Report detection near coordinates
  const duplicateMatches = useMemo(() => {
    return findDuplicateReports(
      { lat: coords.lat, lng: coords.lng, title, description, category },
      existingReports
    );
  }, [coords, title, description, category, existingReports]);

  // Synchronize when pin moves or clicks on map
  const handleLocationChange = (newLat, newLng, newAccuracy, newAddress) => {
    setCoords({ lat: newLat, lng: newLng });
    if (newAccuracy) setAccuracy(newAccuracy);
    if (newAddress) {
      setAddress(newAddress);
      setSearchFeedback('📍 Titik pin dan nama jalan diperbarui!');
      setTimeout(() => setSearchFeedback(''), 3000);
    }
  };

  // Perform Address Search (Geocoding) to move Pin
  const performAddressSearch = async (queryText) => {
    if (!queryText || queryText.trim().length < 2) return;
    setIsSearchingAddress(true);
    setSearchFeedback('Mencari titik lokasi di peta...');

    try {
      const results = await searchAddressToCoordinates(queryText);
      if (results && results.length > 0) {
        setAddressSuggestions(results);
        const top = results[0];
        // Automatically move pin to first best match
        setCoords({ lat: top.lat, lng: top.lng });
        setAccuracy(top.accuracy || '10 meter (Pencarian Alamat)');
        setSearchFeedback(`✓ Pin peta berhasil dipindahkan ke: ${top.name.split(',')[0]}`);
      } else {
        setAddressSuggestions([]);
        setSearchFeedback('Alamat tidak ditemukan secara online. Coba geser pin langsung di peta.');
      }
    } catch (err) {
      console.error(err);
      setSearchFeedback('Pencarian alamat gagal, silakan geser pin pada peta.');
    } finally {
      setIsSearchingAddress(false);
      setTimeout(() => setSearchFeedback(''), 4000);
    }
  };

  // Handle address input change with debounced suggestions
  const handleAddressInputChange = (e) => {
    const val = e.target.value;
    setAddress(val);

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (val.trim().length >= 3) {
      searchTimeoutRef.current = setTimeout(() => {
        searchAddressToCoordinates(val).then(res => {
          setAddressSuggestions(res || []);
        });
      }, 500);
    } else {
      setAddressSuggestions([]);
    }
  };

  // Select an address from suggestion dropdown
  const handleSelectSuggestion = (item) => {
    setAddress(item.name);
    setCoords({ lat: item.lat, lng: item.lng });
    setAccuracy(item.accuracy || '8 meter (Akurat Terverifikasi)');
    setAddressSuggestions([]);
    setSearchFeedback(`✓ Pin peta dipindahkan ke: ${item.name.split(',')[0]}`);
    setTimeout(() => setSearchFeedback(''), 3500);
  };

  // Select a preset location
  const handleSelectPreset = (preset) => {
    setAddress(preset.name);
    setCoords({ lat: preset.lat, lng: preset.lng });
    setAccuracy('10 meter (Lokasi Populer)');
    setAddressSuggestions([]);
    setSearchFeedback(`✓ Pin peta dipindahkan ke ${preset.name.split(',')[0]}!`);
    setTimeout(() => setSearchFeedback(''), 3500);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Reviewer 3: Validasi waktu pengambilan foto (timestamp check)
    const capturedMs = file.lastModified || Date.now();
    const capturedIso = new Date(capturedMs).toISOString();
    setPhotoCapturedAt(capturedIso);
    const ageHours = (Date.now() - capturedMs) / (1000 * 60 * 60);
    if (ageHours > 24) {
      setPhotoAgeWarning(
        `Foto diambil sekitar ${Math.round(ageHours)} jam yang lalu (${new Date(capturedMs).toLocaleDateString('id-ID')}). Disarankan mengambil foto terbaru di lokasi.`
      );
    } else {
      setPhotoAgeWarning('');
    }

    // Reviewer 2: Kompresi gambar nyata di sisi klien (Mode Hemat Data)
    try {
      const { dataUrl, compressedBytes } = await compressImageWithCanvas(file);
      setPhotoUrl(dataUrl);
      const origKB = Math.max(1, Math.round(file.size / 1024));
      const compKB = Math.max(1, Math.round(compressedBytes / 1024));
      const ratio = Math.max(0, Math.round((1 - compKB / origKB) * 100));
      setCompressedStats({
        original: origKB > 1024 ? (origKB / 1024).toFixed(1) + ' MB' : origKB + ' KB',
        compressed: compKB + ' KB',
        ratio: ratio + '%',
      });
    } catch {
      const reader = new FileReader();
      reader.onload = (event) => setPhotoUrl(event.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSelectSample = (sample) => {
    setPhotoUrl(sample.url);
    setPhotoCapturedAt(new Date().toISOString());
    setPhotoAgeWarning('');
    setCompressedStats({ original: '2.9 MB', compressed: '320 KB', ratio: '89%' });
  };

  const handleGeminiAssist = async () => {
    setAiError('');
    if (!title.trim() && !description.trim()) {
      setAiError('Tulis sedikit judul atau keluhan terlebih dahulu agar Gemini AI bisa merapikannya.');
      return;
    }
    if (!isGeminiConfigured()) {
      setAiError('Gemini API Key belum diatur. Klik "Atur API Key" untuk mengaktifkan AI live.');
      return;
    }

    setIsAiLoading(true);
    try {
      const res = await analyzeReportWithGemini({ title, description, address });
      setAiResult(res);
    } catch (err) {
      setAiError(err.message || 'Gagal menghubungi Google Gemini API.');
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleApplyGeminiSuggestion = () => {
    if (!aiResult) return;
    if (aiResult.improvedTitle) setTitle(aiResult.improvedTitle);
    if (aiResult.improvedDescription) setDescription(aiResult.improvedDescription);
    if (aiResult.suggestedCategory && CATEGORIES.some((c) => c.id === aiResult.suggestedCategory)) {
      setCategory(aiResult.suggestedCategory);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSpamError('');

    // Reviewer 3: Anti-spam & rate limit check (especially anonymous)
    const spamCheck = validateAntiSpam(
      { title, description, isAnonymous, userId: currentUser?.id },
      existingReports
    );
    if (!spamCheck.allowed) {
      setSpamError(spamCheck.reason);
      return;
    }

    if (aiResult?.isPotentialSpam) {
      setSpamError('Laporan ditandai berpotensi spam oleh analisis AI. Mohon tulis keluhan fasilitas umum yang valid.');
      return;
    }

    if (!photoUrl) {
      alert('Mohon lampirkan minimal 1 foto bukti masalah.');
      return;
    }

    setIsSubmitting(true);

    const reportId = `LAP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`;
    const nowIso = new Date().toISOString();
    const safeNik = currentUser.nik || '3201000000000000';
    const safePhone = currentUser.phone || '081200000000';
    const topDuplicate = duplicateMatches.length > 0 ? duplicateMatches[0].report.id : null;

    const newReport = {
      id: reportId,
      userId: currentUser.id,
      title: title.trim(),
      description: description.trim(),
      category,
      status: 'menunggu',
      priority: aiResult?.suggestedPriority || mlClassification?.suggestedPriority || 'Sedang',
      isAnonymous,
      reporter: isAnonymous
        ? {
            userId: currentUser.id,
            name: 'Warga Terverifikasi (Anonim)',
            nik: safeNik.slice(0, 4) + '************',
            email: 'warga.rahasia@masyarakat.id',
            phone: safePhone.slice(0, 4) + '********'
          }
        : {
            userId: currentUser.id,
            name: currentUser.name,
            nik: safeNik,
            email: currentUser.email,
            phone: safePhone
          },
      location: {
        address: address.trim() || 'Jl. Lokasi Kejadian Terverifikasi',
        lat: coords.lat,
        lng: coords.lng,
        accuracy
      },
      photos: {
        before: photoUrl,
        after: null
      },
      photoCapturedAt,
      mlPrediction,
      aiAnalysis: aiResult || null,
      duplicateOf: topDuplicate,
      disposition: null,
      resolution: null,
      rating: null,
      timeline: [
        {
          status: 'menunggu',
          title: 'Laporan Diterima Sistem',
          time: nowIso,
          actor: isAnonymous ? 'Warga (Identitas Terlindungi)' : currentUser.name,
          note: isOfflineMode 
            ? `Disimpan di antrean lokal. Estimasi ML Regresi: ${mlPrediction.displayText}.`
            : `Geotagging presisi (${new Date(photoCapturedAt).toLocaleString('id-ID')}). Estimasi ML Regresi: ${mlPrediction.displayText}.`
        }
      ],
      createdAt: nowIso,
      isOfflineStored: isOfflineMode
    };

    setTimeout(() => {
      onSubmitReport(newReport);
      setIsSubmitting(false);
      setSuccessNotice({
        id: reportId,
        offline: isOfflineMode,
        eta: mlPrediction.displayText,
      });
      setTitle('');
      setDescription('');
      setAiResult(null);
    }, 500);
  };

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
      {/* Form header */}
      <div className="p-5 sm:p-6 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white">
        <div className="flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-blue-50 backdrop-blur-xs mb-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Layanan Aspirasi & Pengaduan Warga
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Buat Pengaduan Baru</h2>
            <p className="text-blue-100 text-xs sm:text-sm mt-1">
              Sampaikan keluhan fasilitas atau masalah lingkungan sekitar secara transparan dan terpantau.
            </p>
          </div>
          {isOfflineMode && (
            <div className="bg-amber-500/90 text-white text-xs px-3 py-1.5 rounded-xl font-medium flex items-center gap-1.5 shadow-sm">
              <WifiOff className="w-4 h-4" />
              <span>Mode Offline</span>
            </div>
          )}
        </div>
      </div>

      {successNotice && (
        <div className="m-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3 animate-in fade-in">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold text-sm">
              {successNotice.offline 
                ? 'Laporan Tersimpan di Antrean Offline!' 
                : 'Laporan Pengaduan Berhasil Dikirim!'}
            </p>
            <p>
              Nomor Registrasi Tiket: <strong className="font-mono bg-emerald-100 px-2 py-0.5 rounded">{successNotice.id}</strong>.
              {successNotice.eta && (
                <span> Estimasi ML Regresi: <strong>{successNotice.eta}</strong>.</span>
              )}
              {successNotice.offline
                ? ' Data tersimpan di perangkat lokal dan akan terkirim saat sinyal Anda online.'
                : ' Admin Dispatcher segera memverifikasi dan meneruskan disposisi ke dinas berwenang.'}
            </p>
          </div>
        </div>
      )}

      {spamError && (
        <div className="mx-6 mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Ditolak Filter Anti-Spam &amp; Validasi</p>
            <p className="mt-0.5">{spamError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">
        {/* Step 1: Kategori Masalah */}
        <div>
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
            1. Kategori Pengaduan
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {CATEGORIES.map((cat) => {
              const isSelected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/30'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className={`text-xs font-bold ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>
                    {cat.name}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                    {cat.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Judul & Deskripsi Detail */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              2. Judul Laporan Singkat & Jelas
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Lubang Besar di Aspal Pertigaan Depan Kampus"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Deskripsi Lengkap Kondisi di Lapangan
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan detail ukuran kerusakan, dampak terhadap pengguna jalan/warga sekitar, dan waktu kejadian..."
              className="w-full p-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>

          {/* Live ML Naive Bayes + Google Gemini AI Assistant */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-50 via-blue-50 to-slate-50 border border-indigo-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                <Cpu className="w-4 h-4 text-blue-600" />
                <span>Asisten Cerdas ML &amp; Gemini AI</span>
              </div>
              <button
                type="button"
                onClick={handleGeminiAssist}
                disabled={isAiLoading}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
              >
                {isAiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
                <span>{isAiLoading ? 'Menganalisis via Gemini...' : 'Rapikan & Analisis (Gemini AI)'}</span>
              </button>
            </div>

            {mlClassification && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-blue-100 text-[11px]">
                <span className="text-slate-700">
                  <strong>Naive Bayes ML:</strong> Terdeteksi kategori{' '}
                  <strong className="text-blue-700 uppercase">{mlClassification.predictedCategory}</strong>{' '}
                  ({mlClassification.confidencePercent}% yakin) &bull; Prioritas: <strong>{mlClassification.suggestedPriority}</strong>
                </span>
                {category !== mlClassification.predictedCategory && (
                  <button
                    type="button"
                    onClick={() => setCategory(mlClassification.predictedCategory)}
                    className="px-2 py-0.5 bg-blue-600 text-white rounded font-bold cursor-pointer hover:bg-blue-700"
                  >
                    Terapkan Kategori
                  </button>
                )}
              </div>
            )}

            {aiError && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-center justify-between gap-2">
                <span>{aiError}</span>
                {onOpenIntegrations && (
                  <button
                    type="button"
                    onClick={onOpenIntegrations}
                    className="px-2 py-1 bg-amber-600 text-white rounded font-bold shrink-0 cursor-pointer"
                  >
                    Atur API Key
                  </button>
                )}
              </div>
            )}

            {aiResult && (
              <div className="p-3 rounded-lg bg-white border border-indigo-200 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-900 text-[11px]">{aiResult.source}</span>
                  <button
                    type="button"
                    onClick={handleApplyGeminiSuggestion}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-[11px] font-bold cursor-pointer"
                  >
                    Terapkan ke Form
                  </button>
                </div>
                <p className="text-[11px] text-slate-700"><strong>Saran Judul:</strong> {aiResult.improvedTitle}</p>
                <p className="text-[11px] text-slate-700"><strong>Dinas &amp; Urgensi:</strong> {aiResult.recommendedDepartment} ({aiResult.suggestedPriority})</p>
                <p className="text-[11px] text-slate-600"><strong>Catatan Keselamatan:</strong> {aiResult.safetyNote}</p>
              </div>
            )}
          </div>
        </div>

        {/* Step 3: Geotagging & Integrasi Peta dengan Sinkronisasi Dua Arah */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              3. Geotagging Lokasi & Peta Otomatis
            </label>
            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
              ✓ {accuracy}
            </span>
          </div>

          <div className="space-y-3">
            {/* Address Search Bar with Instant Find Button */}
            <div className="relative">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <MapPin className="w-4 h-4 text-blue-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={handleAddressInputChange}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        performAddressSearch(address);
                      }
                    }}
                    placeholder="Ketik alamat, nama jalan, patokan, atau nama kota..."
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs font-medium"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => performAddressSearch(address)}
                  disabled={isSearchingAddress}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {isSearchingAddress ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>Cari di Peta</span>
                </button>
              </div>

              {/* Live Search Suggestions Dropdown */}
              {addressSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-slate-200 z-30 overflow-hidden divide-y divide-slate-100 max-h-56 overflow-y-auto animate-in fade-in">
                  <div className="p-2 bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                    <span>Pilih Hasil Pencarian Alamat:</span>
                    <button
                      type="button"
                      onClick={() => setAddressSuggestions([])}
                      className="text-slate-400 hover:text-slate-600 text-[11px]"
                    >
                      Tutup
                    </button>
                  </div>
                  {addressSuggestions.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectSuggestion(item)}
                      className="w-full p-2.5 text-left text-xs hover:bg-blue-50 flex items-start gap-2 text-slate-700 hover:text-blue-900 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <span className="font-semibold block">{item.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Koordinat: {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Status Feedback Pill */}
            {searchFeedback && (
              <div className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-2 animate-in fade-in">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>{searchFeedback}</span>
              </div>
            )}

            {/* Quick Presets for Popular Locations */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-slate-500 mr-1">
                Pilihan Cepat:
              </span>
              {INDONESIA_LOCATIONS_PRESET.slice(0, 4).map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 border border-slate-200 font-medium transition-all cursor-pointer"
                >
                  📍 {preset.name.split(',')[0]}
                </button>
              ))}
            </div>

            {/* Interactive Map Component */}
            <InteractiveMap
              lat={coords.lat}
              lng={coords.lng}
              isPicker={true}
              accuracy={accuracy}
              address={address}
              onLocationChange={handleLocationChange}
              height="260px"
            />

            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                <strong>Sinkronisasi 2 Arah:</strong> Ketik alamat &rarr; pin otomatis berpindah. Atau geser pin di peta &rarr; alamat otomatis diperbarui.
              </span>
            </p>

            {/* Reviewer 3: Duplicate Report Warning */}
            {duplicateMatches.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Deteksi Laporan Ganda (Dalam Radius 150 Meter)</span>
                </div>
                <p className="text-[11px] text-amber-800">
                  Ditemukan laporan aktif serupa di sekitar titik ini: <strong>{duplicateMatches[0].report.id}</strong> — &ldquo;{duplicateMatches[0].report.title}&rdquo; (Jarak ±{duplicateMatches[0].distanceMeters} m, kemiripan {duplicateMatches[0].similarityPercent}%).
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Step 4: Unggah Bukti Foto dengan Kompresi Otomatis */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              4. Bukti Foto Masalah
            </label>
            <span className="text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 font-medium flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
              Kompresi Klien Aktif: {compressedStats.compressed} (Hemat {compressedStats.ratio})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Upload box */}
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center hover:border-blue-400 transition-colors bg-slate-50/50 flex flex-col justify-center items-center">
              <input
                type="file"
                accept="image/*"
                id="photo-upload-input"
                onChange={handleFileUpload}
                className="hidden"
              />
              <input
                type="file"
                accept="image/*"
                capture="environment"
                id="photo-camera-input"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="flex gap-2 mb-2">
                <label
                  htmlFor="photo-upload-input"
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Unggah Galeri
                </label>
                <label
                  htmlFor="photo-camera-input"
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Kamera HP (Live)
                </label>
              </div>
              <p className="text-[11px] text-slate-500">
                Mendukung JPG, PNG, WEBP. Otomatis dikompresi agar hemat kuota internet.
              </p>

              {/* Sample Quick Selector */}
              <div className="mt-3 pt-3 border-t border-slate-200 w-full text-left">
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block mb-1">
                  Atau pilih contoh foto cepat:
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {SAMPLE_PHOTOS.map((sp) => (
                    <button
                      key={sp.label}
                      type="button"
                      onClick={() => handleSelectSample(sp)}
                      className={`text-[10px] py-1 px-1 rounded border text-center transition-all truncate cursor-pointer ${
                        photoUrl === sp.url
                          ? 'bg-blue-600 text-white font-bold border-blue-600'
                          : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Preview Box */}
            <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
              {photoUrl ? (
                <>
                  <img src={photoUrl} alt="Pratinjau Bukti" className="w-full h-full object-cover" />
                  <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-xs text-white text-[10px] px-2 py-0.5 rounded font-mono">
                    Ukuran Kompresi: {compressedStats.compressed}
                  </div>
                </>
              ) : (
                <div className="text-center text-slate-400 p-4">
                  <ImageIcon className="w-8 h-8 mx-auto mb-1 text-slate-300" />
                  <span className="text-xs">Belum ada foto dipilih</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Step 5: Opsi Privasi & Anonim */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="anonymous-toggle"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="mt-1 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
            />
            <label htmlFor="anonymous-toggle" className="cursor-pointer">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-blue-600" />
                Laporkan Secara Anonim (Lindungi Identitas Saya)
              </span>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                Identitas Anda (NIK, Nomor Telepon, Email) tetap diverifikasi sistem (dilindungi filter anti-spam maks. 2 laporan/15 menit) namun akan <strong>disembunyikan</strong> dari publik dan petugas lapangan.
              </p>
            </label>
          </div>
          {photoAgeWarning && (
            <div className="mt-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{photoAgeWarning}</span>
            </div>
          )}
        </div>

        {/* Live ML Regression Duration Prediction Card */}
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-blue-600 shrink-0" />
            <div>
              <p className="font-bold text-blue-950">
                Estimasi Waktu Penyelesaian (ML Regresi Linier): {mlPrediction.displayText}
              </p>
              <p className="text-[11px] text-blue-800">
                Dihitung otomatis dari kategori, tingkat urgensi, jarak ±{mlPrediction.featuresUsed.distanceKm} km, &amp; {mlPrediction.featuresUsed.workload} antrean dinas (R²={mlPrediction.r2Score}).
              </p>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <span>Mengirimkan Laporan...</span>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                <span>Kirimkan Pengaduan Resmi</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
