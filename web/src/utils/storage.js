import { INITIAL_REPORTS, DEFAULT_USERS } from '../data/mockData';

const STORAGE_KEY = 'silapor_reports_v1';
const OFFLINE_QUEUE_KEY = 'silapor_offline_queue_v1';
const USERS_STORAGE_KEY = 'silapor_registered_users_v1';
const AUTH_SESSION_KEY = 'silapor_auth_session_v1';

export function getStoredUsers() {
  try {
    const data = localStorage.getItem(USERS_STORAGE_KEY);
    if (!data) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    }
    return JSON.parse(data);
  } catch (e) {
    console.error('Failed to read users', e);
    return DEFAULT_USERS;
  }
}

export function registerUser(newUserData) {
  try {
    const users = getStoredUsers();
    // Check if email already exists
    if (users.some(u => u.email.toLowerCase() === newUserData.email.toLowerCase())) {
      throw new Error('Email sudah terdaftar. Silakan gunakan email lain atau login.');
    }
    // Check if NIK exists
    if (newUserData.nik && users.some(u => u.nik === newUserData.nik)) {
      throw new Error('NIK sudah terdaftar dalam sistem.');
    }

    const createdUser = {
      id: `user-${Date.now()}`,
      role: 'warga',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
      ...newUserData
    };

    const updatedUsers = [...users, createdUser];
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(updatedUsers));
    return createdUser;
  } catch (err) {
    throw err;
  }
}

export function authenticateUser(email, password) {
  const users = getStoredUsers();
  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find(u => u.email.toLowerCase() === normalizedEmail);

  if (!user) {
    throw new Error('Akun dengan email ini tidak ditemukan.');
  }

  if (user.password && user.password !== password) {
    throw new Error('Kata sandi yang Anda masukkan salah.');
  }

  return user;
}

export function getAuthSession() {
  try {
    const data = localStorage.getItem(AUTH_SESSION_KEY);
    if (data) {
      return JSON.parse(data);
    }
    // Return null so user sees the login page (or can use quick demo login)
    return null;
  } catch {
    return null;
  }
}

export function saveAuthSession(user) {
  try {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
  } catch (e) {
    console.error('Failed to save session', e);
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(AUTH_SESSION_KEY);
  } catch (e) {
    console.error('Failed to clear session', e);
  }
}

export function getStoredReports() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_REPORTS));
      return INITIAL_REPORTS;
    }
    return JSON.parse(data);
  } catch (e) {
    console.error('Failed to read from localStorage', e);
    return INITIAL_REPORTS;
  }
}

export function saveReports(reports) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
  } catch (e) {
    console.error('Failed to save to localStorage', e);
  }
}

export function getOfflineQueue() {
  try {
    const data = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(queue) {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch (e) {
    console.error('Failed to save offline queue', e);
  }
}

export function calculateSLA(report) {
  if (!report.disposition || !report.disposition.slaDeadline) {
    return { status: 'none', label: 'Belum Ditentukan', color: 'slate', hoursLeft: null };
  }

  if (report.status === 'selesai') {
    return { status: 'completed', label: 'Selesai Sesuai SLA', color: 'emerald', hoursLeft: 0 };
  }

  const now = new Date('2026-10-14T13:20:00'); // Fixed demo anchor
  const deadline = new Date(report.disposition.slaDeadline);
  const diffHours = (deadline - now) / (1000 * 60 * 60);

  if (diffHours < 0) {
    const overdueHours = Math.abs(Math.round(diffHours));
    return {
      status: 'breached',
      label: `Lewat Batas SLA (${overdueHours}j)`,
      color: 'rose',
      hoursLeft: diffHours,
      badgeClass: 'bg-rose-100 text-rose-700 border-rose-300 animate-pulse'
    };
  } else if (diffHours <= 12) {
    return {
      status: 'warning',
      label: `Mendekati Batas SLA (${Math.round(diffHours)}j tersisa)`,
      color: 'amber',
      hoursLeft: diffHours,
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300'
    };
  } else {
    return {
      status: 'safe',
      label: `Dalam SLA (${Math.round(diffHours)}j tersisa)`,
      color: 'emerald',
      hoursLeft: diffHours,
      badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-300'
    };
  }
}

export function formatDateTime(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }) + ' WIB';
}
