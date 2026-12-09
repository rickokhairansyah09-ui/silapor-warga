import trainedArtifact from '../data/trained_models.json';

const PRIORITY_MAP = {
  Rendah: 1,
  Sedang: 2,
  Tinggi: 3,
  Darurat: 4,
};

const STOPWORDS = new Set([
  'di', 'dan', 'yang', 'ke', 'dari', 'pada', 'untuk', 'dengan',
  'ini', 'itu', 'atau', 'karena', 'sehingga', 'saat', 'ada', 'sudah',
]);

export function tokenizeText(text = '') {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

export function getMLModelSummary() {
  return {
    dataset: trainedArtifact.dataset_info,
    regression: {
      algorithm: trainedArtifact.regression_model.algorithm,
      metrics: trainedArtifact.regression_model.metrics,
      coefficients: trainedArtifact.regression_model.coefficients,
    },
    classification: {
      algorithm: trainedArtifact.classification_model.algorithm,
      metrics: trainedArtifact.classification_model.metrics,
      vocabSize: trainedArtifact.classification_model.model_params.vocab_size,
    },
  };
}

/**
 * Predict resolution duration (hours) using trained Multiple Linear Regression weights.
 */
export function predictResolutionHours({
  category = 'infrastruktur',
  priority = 'Sedang',
  workload = 5,
  distanceKm = 3.5,
  createdAt = new Date().toISOString(),
}) {
  const c = trainedArtifact.regression_model.coefficients;
  const prioNum = PRIORITY_MAP[priority] ?? 2;
  const dt = new Date(createdAt);
  const day = Number.isNaN(dt.getTime()) ? 1 : dt.getDay();
  const isWeekend = day === 0 || day === 6 ? 1 : 0;

  let raw =
    c.intercept +
    (category === 'infrastruktur' ? c.cat_infrastruktur : 0) +
    (category === 'sampah' ? c.cat_sampah : 0) +
    (category === 'penerangan' ? c.cat_penerangan : 0) +
    (category === 'drainase' ? c.cat_drainase : 0) +
    c.priority_num * prioNum +
    c.workload * Math.max(0, Number(workload) || 0) +
    c.distance_km * Math.max(0.2, Number(distanceKm) || 3.5) +
    c.is_weekend * isWeekend;

  const estimatedHours = Math.round(Math.max(2, raw) * 10) / 10;
  const roundedHours = Math.round(estimatedHours);

  let displayText = `~${roundedHours} jam`;
  if (roundedHours >= 24) {
    const days = Math.floor(roundedHours / 24);
    const rem = roundedHours % 24;
    displayText = rem > 0 ? `~${days} hari ${rem} jam (${roundedHours} jam)` : `~${days} hari (${roundedHours} jam)`;
  }

  return {
    algorithm: 'Multiple Linear Regression (OLS)',
    estimatedHours,
    roundedHours,
    displayText,
    r2Score: trainedArtifact.regression_model.metrics.r2_score,
    maeHours: trainedArtifact.regression_model.metrics.mae_hours,
    featuresUsed: {
      category,
      priorityNum: prioNum,
      workload,
      distanceKm,
      isWeekend: Boolean(isWeekend),
    },
  };
}

/**
 * Classify complaint category using trained Multinomial Naive Bayes model.
 */
export function classifyComplaintText(title = '', description = '') {
  const model = trainedArtifact.classification_model.model_params;
  const tokens = tokenizeText(`${title} ${description}`);

  if (tokens.length === 0) {
    return null;
  }

  const scores = {};
  for (const cls of model.classes) {
    let score = model.log_priors[cls];
    const table = model.log_likelihoods[cls] || {};
    const fallback = model.default_log_prob[cls];
    for (const tok of tokens) {
      score += table[tok] !== undefined ? table[tok] : fallback;
    }
    scores[cls] = score;
  }

  const bestCategory = Object.keys(scores).reduce((a, b) => (scores[a] > scores[b] ? a : b));
  const maxScore = Math.max(...Object.values(scores));
  const exps = {};
  let sumExp = 0;
  for (const cls of model.classes) {
    exps[cls] = Math.exp(scores[cls] - maxScore);
    sumExp += exps[cls];
  }

  const probabilities = {};
  for (const cls of model.classes) {
    probabilities[cls] = Math.round((exps[cls] / sumExp) * 1000) / 10;
  }

  const emergencyKeywords = ['darurat', 'roboh', 'listrik', 'korslet', 'banjir', 'kecelakaan', 'ambles', 'terkelupas', 'bahaya'];
  const lower = `${title} ${description}`.toLowerCase();
  const hasEmergency = emergencyKeywords.some((k) => lower.includes(k));

  return {
    algorithm: 'Multinomial Naive Bayes',
    predictedCategory: bestCategory,
    confidencePercent: probabilities[bestCategory],
    probabilities,
    suggestedPriority: hasEmergency ? 'Tinggi' : 'Sedang',
    matchedTokens: tokens.slice(0, 8),
  };
}

/**
 * Haversine distance in meters between two GPS coordinates.
 */
export function calculateDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Detect duplicate reports near the same GPS coordinates (< 200m) + text similarity (Reviewer 3).
 */
export function findDuplicateReports({ lat, lng, title = '', description = '', category = '' }, existingReports = []) {
  const inputTokens = new Set(tokenizeText(`${title} ${description}`));
  const matches = [];

  for (const rep of existingReports) {
    if (!rep?.location || rep.status === 'ditolak' || rep.status === 'selesai') continue;
    const dist = calculateDistanceMeters(lat, lng, rep.location.lat, rep.location.lng);
    if (dist > 250) continue;

    const repTokens = new Set(tokenizeText(`${rep.title} ${rep.description}`));
    let intersection = 0;
    for (const t of inputTokens) {
      if (repTokens.has(t)) intersection++;
    }
    const union = new Set([...inputTokens, ...repTokens]).size || 1;
    const jaccard = intersection / union;
    const sameCategory = rep.category === category;

    if (dist <= 150 && (sameCategory || jaccard >= 0.2)) {
      matches.push({
        report: rep,
        distanceMeters: Math.round(dist),
        similarityPercent: Math.min(99, Math.round((jaccard * 0.65 + (sameCategory ? 0.35 : 0)) * 100)),
      });
    }
  }

  return matches.sort((a, b) => a.distanceMeters - b.distanceMeters);
}

/**
 * Anti-spam & Rate Limiting filter (especially for anonymous mode — Reviewer 3).
 */
export function validateAntiSpam({ title = '', description = '', isAnonymous = false, userId }, existingReports = []) {
  const cleanTitle = title.trim();
  const cleanDesc = description.trim();

  if (cleanTitle.length < 8) {
    return { allowed: false, reason: 'Judul laporan terlalu singkat (minimal 8 karakter jelas).' };
  }
  if (cleanDesc.length < 15) {
    return { allowed: false, reason: 'Deskripsi laporan minimal 15 karakter agar petugas memahami masalahnya.' };
  }

  // Repeated character spam check (e.g. "aaaaaa" or "testtesttest")
  if (/(.)\1{5,}/i.test(cleanTitle) || /(.)\1{6,}/i.test(cleanDesc)) {
    return { allowed: false, reason: 'Terdeteksi pola karakter berulang (indikasi spam). Harap isi laporan dengan kalimat wajar.' };
  }

  const spamWords = ['asdf', 'qwerty', 'testing123', 'spam', 'judi', 'slot gacor', 'pinjol'];
  const combined = `${cleanTitle} ${cleanDesc}`.toLowerCase();
  if (spamWords.some((w) => combined.includes(w))) {
    return { allowed: false, reason: 'Laporan ditolak oleh filter anti-spam otomatis karena mengandung kata tidak relevan.' };
  }

  // Rate limit check: max 3 reports in the last 15 minutes from same account
  if (userId) {
    const fifteenMinAgo = Date.now() - 15 * 60 * 1000;
    const recentCount = existingReports.filter((r) => {
      const repTime = new Date(r.createdAt).getTime();
      return (r.userId === userId || r.reporter?.userId === userId) && repTime >= fifteenMinAgo;
    }).length;
    const maxLimit = isAnonymous ? 2 : 3;
    if (recentCount >= maxLimit) {
      return {
        allowed: false,
        reason: `Batas pengiriman tercapai (${maxLimit} laporan per 15 menit${isAnonymous ? ' untuk mode anonim' : ''}) guna mencegah spam.`,
      };
    }
  }

  return { allowed: true };
}
