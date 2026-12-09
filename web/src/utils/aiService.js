/**
 * Google Gemini AI API Integration for SiLapor Warga
 * Dynamically resolves an active Gemini Flash model for the user's API key
 * so model deprecations (e.g. gemini-2.5-flash) never break live inference.
 */

const GEMINI_KEY_STORAGE = 'silapor_gemini_api_key';
let cachedWorkingModel = null;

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
  cachedWorkingModel = null;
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

async function discoverAvailableFlashModels(apiKey) {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return [];
    const data = await res.json();
    const models = (data.models || [])
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          typeof m.name === 'string' &&
          m.name.includes('gemini') &&
          !m.name.includes('embedding') &&
          !m.name.includes('image') &&
          !m.name.includes('tts') &&
          !m.name.includes('robotics')
      )
      .map((m) => m.name.replace(/^models\//, ''));

    // Prefer flash models first, newest versions first
    const flashModels = models.filter((n) => n.includes('flash')).reverse();
    const otherModels = models.filter((n) => !n.includes('flash')).reverse();
    return [...flashModels, ...otherModels];
  } catch {
    return [];
  }
}

async function generateWithModel(apiKey, modelName, prompt) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`;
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
    const err = new Error(`Gemini API HTTP ${response.status}: ${errText.slice(0, 180)}`);
    err.status = response.status;
    throw err;
  }

  const payload = await response.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Respons Gemini API kosong.');
  }

  // Strip optional markdown code fences if returned
  const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  return { data: JSON.parse(cleaned), modelName };
}

async function callGeminiJSON(prompt) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const candidates = [];
  if (cachedWorkingModel) candidates.push(cachedWorkingModel);
  candidates.push('gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-3-flash-preview', 'gemini-3.5-flash-lite');

  const tried = new Set();
  let lastError = null;

  for (const model of candidates) {
    if (tried.has(model)) continue;
    tried.add(model);
    try {
      const result = await generateWithModel(apiKey, model, prompt);
      cachedWorkingModel = model;
      return result;
    } catch (err) {
      lastError = err;
      if (err.status !== 404 && err.status !== 400) {
        throw err;
      }
    }
  }

  // Dynamic fallback: query available models for this exact API key
  const discovered = await discoverAvailableFlashModels(apiKey);
  for (const model of discovered) {
    if (tried.has(model)) continue;
    tried.add(model);
    try {
      const result = await generateWithModel(apiKey, model, prompt);
      cachedWorkingModel = model;
      return result;
    } catch (err) {
      lastError = err;
      if (err.status !== 404 && err.status !== 400) {
        throw err;
      }
    }
  }

  throw lastError || new Error('Tidak ditemukan model Gemini yang aktif untuk API key ini.');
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

  const { data, modelName } = await callGeminiJSON(prompt);
  return {
    ...data,
    source: `Google Gemini API (${modelName} • Live)`,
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

  const { data, modelName } = await callGeminiJSON(prompt);
  return {
    ...data,
    source: `Google Gemini API (${modelName} • Live)`,
    generatedAt: new Date().toISOString(),
  };
}
