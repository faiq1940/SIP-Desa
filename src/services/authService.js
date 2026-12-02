import { DEMO_ACCOUNTS } from '../data/seedData';
import {
  ApiError,
  USE_MOCK_API,
  apiRequest,
  ensureSanctumCsrfCookie,
  getStoredToken,
  setStoredToken,
} from './apiClient';

const USER_STORAGE_KEY = 'sipdesa_auth_user';
const REGISTERED_USERS_KEY = 'sipdesa_registered_users';

function delay(ms = 240) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getAllMockUsers() {
  try {
    const raw = localStorage.getItem(REGISTERED_USERS_KEY);
    const registered = raw ? JSON.parse(raw) : [];
    return [...DEMO_ACCOUNTS, ...registered];
  } catch {
    return DEMO_ACCOUNTS;
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistUserSession(user, token = null) {
  try {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota issues
  }
  setStoredToken(token);
}

function toInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'WG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function maskNik(nik = '') {
  const digits = nik.replace(/\D/g, '');
  if (digits.length < 8) return nik || '3374 •••• •••• 0000';
  return `${digits.slice(0, 4)} •••• •••• ${digits.slice(-4)}`;
}

export async function loginWithCredentials({ identifier, password, remember = true }) {
  if (!USE_MOCK_API) {
    await ensureSanctumCsrfCookie();
    const res = await apiRequest('/api/login', {
      method: 'POST',
      body: { identifier, password, remember },
    });
    const user = res.user || res.data?.user;
    const token = res.token || res.access_token || res.data?.token || null;
    persistUserSession(user, token);
    return user;
  }

  await delay(280);
  const cleanId = (identifier || '').trim().toLowerCase();
  const cleanPass = (password || '').trim();

  if (!cleanId || !cleanPass) {
    throw new ApiError('NIK / Email dan kata sandi wajib diisi.', 422);
  }

  const users = getAllMockUsers();
  const found = users.find(
    (u) =>
      (u.email.toLowerCase() === cleanId || u.nik === cleanId) &&
      u.password === cleanPass,
  );

  if (!found) {
    throw new ApiError(
      'Kredensial tidak valid. Gunakan akun demo atau periksa NIK/Email dan kata sandi Anda.',
      401,
    );
  }

  const safeUser = {
    id: found.id,
    role: found.role,
    roleLabel: found.roleLabel,
    name: found.name,
    initials: found.initials,
    email: found.email,
    nik: found.nik,
    maskedNik: found.maskedNik,
    alamat: found.alamat,
    isDemo: true,
  };

  persistUserSession(safeUser, `mock-sanctum-token-${found.role}`);
  return safeUser;
}

export async function loginDemoRole(role) {
  if (!USE_MOCK_API) {
    const demo = DEMO_ACCOUNTS.find((u) => u.role === role);
    if (!demo) throw new ApiError('Peran demo tidak ditemukan.', 404);
    return loginWithCredentials({
      identifier: demo.email,
      password: demo.password,
      remember: true,
    });
  }

  await delay(180);
  const found = DEMO_ACCOUNTS.find((u) => u.role === role);
  if (!found) {
    throw new ApiError('Peran tidak dikenali.', 404);
  }

  const safeUser = {
    id: found.id,
    role: found.role,
    roleLabel: found.roleLabel,
    name: found.name,
    initials: found.initials,
    email: found.email,
    nik: found.nik,
    maskedNik: found.maskedNik,
    alamat: found.alamat,
    isDemo: true,
  };

  persistUserSession(safeUser, `mock-sanctum-token-${found.role}`);
  return safeUser;
}

export async function registerCitizen({
  nik,
  name,
  email,
  alamat,
  password,
  passwordConfirmation,
}) {
  if (!USE_MOCK_API) {
    await ensureSanctumCsrfCookie();
    const res = await apiRequest('/api/register', {
      method: 'POST',
      body: {
        nik,
        name,
        email,
        alamat,
        password,
        password_confirmation: passwordConfirmation,
      },
    });
    const user = res.user || res.data?.user;
    const token = res.token || res.access_token || null;
    persistUserSession(user, token);
    return user;
  }

  await delay(300);
  const cleanNik = (nik || '').replace(/\D/g, '');
  if (cleanNik.length !== 16) {
    throw new ApiError('NIK harus terdiri dari 16 digit angka.', 422);
  }
  if (!name?.trim() || !email?.trim() || !alamat?.trim()) {
    throw new ApiError('Nama lengkap, email, dan alamat wajib diisi.', 422);
  }
  if (!password || password.length < 6) {
    throw new ApiError('Kata sandi minimal 6 karakter.', 422);
  }
  if (password !== passwordConfirmation) {
    throw new ApiError('Konfirmasi kata sandi tidak cocok.', 422);
  }

  const users = getAllMockUsers();
  const exists = users.some(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase() || u.nik === cleanNik,
  );
  if (exists) {
    throw new ApiError('NIK atau email sudah terdaftar di sistem.', 422);
  }

  const newUser = {
    id: Date.now(),
    role: 'warga',
    roleLabel: 'Warga',
    name: name.trim(),
    initials: toInitials(name),
    email: email.trim().toLowerCase(),
    nik: cleanNik,
    maskedNik: maskNik(cleanNik),
    alamat: alamat.trim(),
    password,
    isDemo: true,
  };

  try {
    const raw = localStorage.getItem(REGISTERED_USERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify([...list, newUser]));
  } catch {
    // Ignore storage issues
  }

  const { password: _removed, ...safeUser } = newUser;
  persistUserSession(safeUser, `mock-sanctum-token-warga-${newUser.id}`);
  return safeUser;
}

export async function logoutSession() {
  if (!USE_MOCK_API && getStoredToken()) {
    try {
      await apiRequest('/api/logout', { method: 'POST' });
    } catch {
      // Clear local session even if backend token already expired
    }
  }
  persistUserSession(null, null);
}
