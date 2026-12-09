import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL_KEY = 'silapor_supabase_url';
const SUPABASE_ANON_KEY_STORAGE = 'silapor_supabase_anon_key';

function normalizeSupabaseUrl(rawUrl = '') {
  return rawUrl.trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

export function getSupabaseConfig() {
  const envUrl = import.meta.env?.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env?.VITE_SUPABASE_ANON_KEY || '';
  if (envUrl && envKey && !envUrl.includes('YOUR_') && !envKey.includes('YOUR_')) {
    return { url: normalizeSupabaseUrl(envUrl), anonKey: envKey.trim(), source: 'env' };
  }
  try {
    const savedUrl = (localStorage.getItem(SUPABASE_URL_KEY) || '').trim();
    const savedKey = (localStorage.getItem(SUPABASE_ANON_KEY_STORAGE) || '').trim();
    if (savedUrl && savedKey) {
      return { url: normalizeSupabaseUrl(savedUrl), anonKey: savedKey, source: 'local' };
    }
  } catch {
    // ignore storage read error
  }
  return { url: '', anonKey: '', source: 'none' };
}

export function saveSupabaseConfig(url, anonKey) {
  try {
    if (url?.trim() && anonKey?.trim()) {
      localStorage.setItem(SUPABASE_URL_KEY, url.trim());
      localStorage.setItem(SUPABASE_ANON_KEY_STORAGE, anonKey.trim());
    } else {
      localStorage.removeItem(SUPABASE_URL_KEY);
      localStorage.removeItem(SUPABASE_ANON_KEY_STORAGE);
    }
    cachedClient = null;
  } catch (e) {
    console.error('Failed to save Supabase config', e);
  }
}

let cachedClient = null;

export function getSupabaseClient() {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return null;
  if (!cachedClient) {
    cachedClient = createClient(url, anonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}

export function isSupabaseConfigured() {
  const { url, anonKey } = getSupabaseConfig();
  return Boolean(url && anonKey);
}

/**
 * Trigger Google OAuth Login via Supabase Auth
 */
export async function signInWithGoogleSupabase() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Masukkan Supabase URL & Anon Key di menu Pengaturan Integrasi.');
  }
  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });
  if (error) throw error;
  return data;
}

/**
 * Email + Password Sign In via Supabase Auth
 */
export async function signInWithEmailSupabase(email, password) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

/**
 * Register New Account via Supabase Auth
 */
export async function signUpWithEmailSupabase({ email, password, fullName, nik, phone }) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        nik,
        phone,
        role: 'warga',
      },
    },
  });
  if (error) throw error;
  if (data.user) {
    await client.from('profiles').upsert({
      id: data.user.id,
      email,
      full_name: fullName,
      nik: nik || '',
      phone: phone || '',
      role: 'warga',
    });
  }
  return data;
}

/**
 * Fetch current authenticated user + profile (with RBAC role) from Supabase
 */
export async function fetchSupabaseCurrentUserProfile() {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data: { session } } = await client.auth.getSession();
  if (!session?.user) return null;

  const authUser = session.user;
  const { data: profile } = await client
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  return {
    id: authUser.id,
    email: authUser.email,
    name: profile?.full_name || authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Warga',
    role: profile?.role || authUser.user_metadata?.role || 'warga',
    nik: profile?.nik || '',
    phone: profile?.phone || '',
    departmentId: profile?.department_id || '',
    departmentName: profile?.department_name || '',
    avatar: profile?.avatar_url || authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
    authProvider: authUser.app_metadata?.provider || 'email',
  };
}

export async function signOutSupabase() {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

/**
 * Map DB row <-> App Report object
 */
export function dbRowToReport(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    category: row.category,
    status: row.status,
    priority: row.priority,
    isAnonymous: row.is_anonymous,
    reporter: row.reporter || {},
    location: row.location || {},
    photos: row.photos || {},
    photoCapturedAt: row.photo_captured_at,
    disposition: row.disposition || undefined,
    resolution: row.resolution || undefined,
    rejection: row.rejection || undefined,
    rating: row.rating || undefined,
    timeline: row.timeline || [],
    mlPrediction: row.ml_prediction || undefined,
    aiAnalysis: row.ai_analysis || undefined,
    duplicateOf: row.duplicate_of || undefined,
    createdAt: row.created_at,
  };
}

export function reportToDbRow(report, authUserId) {
  return {
    id: report.id,
    user_id: authUserId || report.userId || null,
    title: report.title,
    description: report.description,
    category: report.category,
    status: report.status,
    priority: report.priority,
    is_anonymous: Boolean(report.isAnonymous),
    reporter: report.reporter || {},
    location: report.location || {},
    photos: report.photos || {},
    photo_captured_at: report.photoCapturedAt || null,
    disposition: report.disposition || null,
    resolution: report.resolution || null,
    rejection: report.rejection || null,
    rating: report.rating || null,
    timeline: report.timeline || [],
    ml_prediction: report.mlPrediction || null,
    ai_analysis: report.aiAnalysis || null,
    duplicate_of: report.duplicateOf || null,
    created_at: report.createdAt || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export async function fetchReportsFromSupabase() {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(dbRowToReport);
}

export async function upsertReportToSupabase(report) {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data: { session } } = await client.auth.getSession();
  const payload = reportToDbRow(report, session?.user?.id);
  const { data, error } = await client
    .from('reports')
    .upsert(payload)
    .select()
    .single();
  if (error) throw error;
  return dbRowToReport(data);
}

export async function insertNotificationToSupabase({ userId, targetRole = 'all', reportId, title, message }) {
  const client = getSupabaseClient();
  if (!client) return null;
  const { error } = await client.from('notifications').insert({
    user_id: userId || null,
    target_role: targetRole,
    report_id: reportId,
    title,
    message,
  });
  if (error) console.warn('Notification insert skipped:', error.message);
}

export async function fetchNotificationsFromSupabase() {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(15);
  if (error) return null;
  return (data || []).map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    reportId: n.report_id,
    time: new Date(n.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
  }));
}
