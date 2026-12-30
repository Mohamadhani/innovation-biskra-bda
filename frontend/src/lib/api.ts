export const TOKEN_KEY = 'innovation_biskra_jwt';
export const USER_KEY = 'innovation_biskra_user';

export interface StoredUser {
  userId: number;
  fullName: string;
  email: string;
  role: 'USER' | 'ADMIN';
  status: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): StoredUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredUser;
  } catch {
    return null;
  }
}

export function saveAuth(token: string, user: StoredUser) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, { ...init, headers });
  if (!res.ok) {
    let msg =
      res.status === 401
        ? 'Session expirée ou non authentifiée. Veuillez vous connecter.'
        : res.status === 403
          ? 'Accès restreint : vous ne disposez pas des permissions nécessaires.'
          : `Erreur HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) msg = data.error;
    } catch {
      // ignore non-JSON body
    }
    throw new ApiError(msg, res.status);
  }
  return res.json() as Promise<T>;
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case 'VALIDE':
    case 'DELIVRE':
      return 'bg-success-bg text-success-fg';
    case 'REJETE':
      return 'bg-error-bg text-error-fg';
    case 'EN_EVALUATION':
    case 'EN_PREPARATION':
      return 'bg-warning-bg text-warning-fg';
    case 'SOUMIS':
    case 'DEPOSE':
      return 'bg-info-bg text-info-fg';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}
