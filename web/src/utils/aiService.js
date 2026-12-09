/**
 * Google Gemini AI API Integration for SiLapor Warga (Low-Latency Optimized)
 * - Discovers and caches the fastest available Gemini Flash model in localStorage
 * - Uses concise prompt & maxOutputTokens for 1-2s responses
 */

const GEMINI_KEY_STORAGE = 'silapor_gemini_api_key';
const GEMINI_MODEL_CACHE_KEY = 'silapor_gemini_cached_model_v2';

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
    localStorage.removeItem(GEMINI_MODEL_CACHE_KEY);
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

function getCachedModel() {
  try {
    return localStorage.getItem(GEMINI_MODEL_CACHE_KEY) || '';
  } catch {
    return '';
  }
}

function setCachedModel(modelName) {
  try {
    if (modelName) localStorage.setItem(GEMINI_MODEL_CACHE_KEY, modelName);
  } catch {
    // ignore storage errors
  }
}

async function discoverFastestFlashModels(apiKey) {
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
          !m.name.includes('robotics') &&
          !m.name.includes('thinking')
      )
      .map((m) => m.name.replace(/^models\//, ''));

    // Prioritize fastest flash-lite models first, then flash models, then others
    const flashLite = models.filter((n) => n.includes('flash-lite')).reverse();
    const flashOther = models.filter((n) => n.includes('flash') && !n.includes('flash-lite')).reverse();
    const other = models.filter((n) => !n.includes('flash')).reverse();
    return [...flashLite, ...flashOther, ...other];
  } catch {
    return [];
  }
}

async function generateWithModel(apiKey, modelName, prompt, disableThinking = true) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const generationConfig = {
    temperature: 0.2,
    maxOutputTokens: 320,
    responseMimeType: 'application/json',
  };
  if (disableThinking) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    // If model rejects thinkingConfig, retry once without it
    if (disableThinking && response.status === 400 && errText.toLowerCase().includes('thinking')) {
      return generateWithModel(apiKey, modelName, prompt, false);
    }
    const err = new Error(`Gemini API HTTP ${response.status}: ${errText.slice(0, 180)}`);
    err.status = response.status;
    throw err;
  }

  const payload = await response.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Respons Gemini API kosong.');
  }

  const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  return { data: JSON.parse(cleaned), modelName };
}

async function callGeminiJSON(prompt) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const cached = getCachedModel();
  if (cached) {
    try {
      return await generateWithModel(apiKey, cached, prompt, true);
    } catch (err) {
      if (err.status !== 404 && err.status !== 400) throw err;
      setCachedModel('');
    }
  }

  // Fast 1-step discovery of available flash-lite / flash models for this API key
  const discovered = await discoverFastestFlashModels(apiKey);
  const candidates = [
    ...discovered,
    'gemini-flash-latest',
    'gemini-2.5-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-3-flash-preview',
  ];

  const tried = new Set();
  let lastError = null;

  for (const model of candidates) {
    if (!model || tried.has(model)) continue;
    tried.add(model);
    try {
      const result = await generateWithModel(apiKey, model, prompt, true);
      setCachedModel(model);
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
  const prompt = `Asisten SiLapor Warga. Kembalikan JSON ringkas:
{"improvedTitle":"judul formal maks 10 kata","improvedDescription":"maks 2 kalimat jelas","suggestedCategory":"infrastruktur|sampah|penerangan|drainase|keamanan","suggestedPriority":"Rendah|Sedang|Tinggi|Darurat","recommendedDepartment":"nama dinas RI","safetyNote":"1 kalimat risiko","isPotentialSpam":false}
Input: Judul="${title || ''}", Deskripsi="${description || ''}", Lokasi="${address || ''}"`;

  const { data, modelName } = await callGeminiJSON(prompt);
  return {
    ...data,
    source: `Google Gemini API (${modelName} • Fast)`,
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Admin Dispatcher AI Triage Brief via Gemini AI API
 */
export async function generateAdminTriageWithGemini(report, mlPrediction) {
  const prompt = `Asisten Admin Dispatcher SiLapor. Kembalikan JSON ringkas:
{"executiveSummary":"1-2 kalimat inti","recommendedDepartmentId":"dinas-pu|dinas-lh|dinas-perhubungan|dinas-sda|satpol-pp","recommendedPriority":"Rendah|Sedang|Tinggi|Darurat","fieldChecklist":["langkah 1","langkah 2","langkah 3"],"citizenCommunicationTip":"1 kalimat pesan ke warga"}
Laporan ${report.id}: "${report.title}" (${report.category}), "${report.description}", Lokasi: "${report.location?.address || ''}", ETA ML: "${mlPrediction?.displayText || ''}"`;

  const { data, modelName } = await callGeminiJSON(prompt);
  return {
    ...data,
    source: `Google Gemini API (${modelName} • Fast)`,
    generatedAt: new Date().toISOString(),
  };
}
