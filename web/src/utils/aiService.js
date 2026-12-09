/**
 * Google Gemini AI API Integration for SiLapor Warga
 * Uses Gemini REST API (`gemini-2.5-flash` / `gemini-2.0-flash`) with optional runtime key config.
 */

const GEMINI_KEY_STORAGE = 'silapor_gemini_api_key';

export function getGeminiApiKey() {
  const envKey = import.meta.env?.VITE_GEMINI_API_KEY || '';
  if (envKey && !envKey.includes('YOUR_')) return envKey.trim();
  try {
    return (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function saveGeminiApiKey(key) {
  try {
    if (key && key.trim()) {
      localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch (e) {
    console.error('Failed to save Gemini key', e);
  }
}

export function isGeminiConfigured() {
  return getGeminiApiKey().length > 10;
}

async function callGeminiJSON(prompt) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API HTTP ${response.status}: ${errText.slice(0, 160)}`);
  }

  const payload = await response.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Respons Gemini API kosong.');
  }

  return JSON.parse(rawText);
}

/**
 * Citizen Report Smart Assistant via Gemini AI API
 */
export async function analyzeReportWithGemini({ title, description, address }) {
  const prompt = `Kamu adalah asisten AI pelaporan pelayanan publik "SiLapor Warga".
Analisis keluhan warga berikut dan kembalikan JSON valid dengan field persis:
{
  "improvedTitle": "judul ringkas formal maksimal 12 kata bahasa Indonesia",
  "improvedDescription": "deskripsi jelas terstruktur maksimal 2 kalimat bahasa Indonesia",
  "suggestedCategory": "pilih tepat satu: infrastruktur | sampah | penerangan | drainase | keamanan",
  "suggestedPriority": "pilih tepat satu: Rendah | Sedang | Tinggi | Darurat",
  "recommendedDepartment": "nama dinas terkait di Indonesia (misal Dinas PUPR / DLHK / Dishub / Dinas SDA)",
  "safetyNote": "1 kalimat ringkas catatan risiko keselamatan warga",
  "isPotentialSpam": false
}

Input Warga:
- Judul: ${title || '(kosong)'}
- Deskripsi: ${description || '(kosong)'}
- Lokasi: ${address || '(kosong)'}`;

  const data = await callGeminiJSON(prompt);
  return {
    ...data,
    source: 'Google Gemini 2.5 Flash API (Live)',
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Admin Dispatcher AI Triage Brief via Gemini AI API
 */
export async function generateAdminTriageWithGemini(report, mlPrediction) {
  const prompt = `Kamu adalah asisten AI untuk Admin Dispatcher Pemerintah Daerah pada aplikasi SiLapor Warga.
Buat ringkasan triase teknis berdasarkan laporan warga berikut dan kembalikan JSON valid:
{
  "executiveSummary": "ringkasan 1-2 kalimat inti masalah untuk kepala dinas",
  "recommendedDepartmentId": "pilih tepat satu: dinas-pu | dinas-lh | dinas-perhubungan | dinas-sda | satpol-pp",
  "recommendedPriority": "pilih tepat satu: Rendah | Sedang | Tinggi | Darurat",
  "fieldChecklist": ["langkah kerja 1", "langkah kerja 2", "langkah kerja 3"],
  "citizenCommunicationTip": "1 kalimat pesan singkat transparan untuk disampaikan ke warga"
}

Data Laporan:
- ID: ${report.id}
- Judul: ${report.title}
- Kategori: ${report.category}
- Deskripsi: ${report.description}
- Alamat: ${report.location?.address}
- Estimasi Regresi ML: ${mlPrediction?.displayText || 'belum dihitung'}`;

  const data = await callGeminiJSON(prompt);
  return {
    ...data,
    source: 'Google Gemini 2.5 Flash API (Live)',
    generatedAt: new Date().toISOString(),
  };
}
