const AUTH_STORAGE_KEY = 'smart_healthcare_auth';

export function saveAuth(authData) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authData));
}

export function getAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAuth() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

export function getDefaultRouteForRole(role) {
  switch (role) {
    case 'NURSE':
      return '/nurse/register';
    case 'DOCTOR':
      return '/doctor/queue';
    case 'ADMIN':
      return '/admin/users';
    default:
      return '/login';
  }
}
