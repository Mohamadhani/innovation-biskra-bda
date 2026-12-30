'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, saveAuth } from '@/lib/api';

interface AuthResponse {
  token: string;
  userId: number;
  fullName: string;
  email: string;
  role: 'USER' | 'ADMIN';
  status: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    status: 'DOCTORANT',
    facultyId: 1,
    specialty: '',
    levelOrGrade: '',
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const path = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { email: form.email, password: form.password }
          : { ...form, facultyId: Number(form.facultyId) };

      const res = await apiFetch<AuthResponse>(path, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      saveAuth(res.token, {
        userId: res.userId,
        fullName: res.fullName,
        email: res.email,
        role: res.role,
        status: res.status,
      });
      router.push(res.role === 'ADMIN' ? '/admin' : '/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur d’authentification');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <div className="bg-academic-navy text-white p-10 flex flex-col justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/logo-biskra.jpg"
            alt="Logo Université de Biskra"
            className="w-14 h-14 rounded-full object-contain bg-white p-0.5 shadow-sm shrink-0"
          />
          <div>
            <p className="font-display font-bold">Université Mohamed Khider</p>
            <p className="text-xs text-blue-200">Biskra • Algérie</p>
          </div>
        </div>
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-academic-teal/20 text-teal-200 text-xs font-medium mb-4">
            Portail Officiel de Valorisation
          </span>
          <h1 className="font-display font-bold text-3xl leading-tight">
            Université de Biskra – Plateforme d&apos;Innovation
          </h1>
          <p className="text-blue-100 text-sm mt-3 max-w-md">
            Espace unifié dédié aux étudiants, doctorants et chercheurs pour déclarer leurs projets, brevets et startups.
          </p>
        </div>
        <div className="flex justify-between text-xs text-blue-200 border-t border-white/15 pt-4">
          <span>Vice-Rectorat Recherche &amp; Valorisation</span>
          <span>2026/2027</span>
        </div>
      </div>

      <div className="flex items-center justify-center p-8 bg-canvas-bg">
        <div className="w-full max-w-lg bg-white border border-surface-line rounded-xl p-6">
          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`py-2 text-sm font-medium rounded-md ${mode === 'login' ? 'bg-white shadow-sm text-academic-navy' : 'text-text-muted'}`}
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`py-2 text-sm font-medium rounded-md ${mode === 'register' ? 'bg-white shadow-sm text-academic-navy' : 'text-text-muted'}`}
            >
              Créer un compte
            </button>
          </div>

          {error && (
            <div className="mb-4 px-3 py-2 rounded-lg bg-error-bg text-error-fg text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {mode === 'register' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <input required placeholder="Nom" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-surface-line" />
                  <input required placeholder="Prénom" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-surface-line" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-surface-line">
                    <option value="ETUDIANT">Étudiant</option>
                    <option value="DOCTORANT">Doctorant</option>
                    <option value="CHERCHEUR">Chercheur</option>
                  </select>
                  <select value={form.facultyId} onChange={(e) => setForm({ ...form, facultyId: Number(e.target.value) })} className="px-3 py-2 text-sm rounded-lg border border-surface-line">
                    <option value={1}>Sciences &amp; Tech</option>
                    <option value={2}>Sc. Exactes &amp; SNV</option>
                    <option value={3}>Sc. Économiques</option>
                    <option value={4}>Droit &amp; Sc. Po</option>
                    <option value={5}>Lettres &amp; Langues</option>
                    <option value={6}>Sc. Humaines</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input required placeholder="Spécialité" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-surface-line" />
                  <input required placeholder="Niveau / Grade" value={form.levelOrGrade} onChange={(e) => setForm({ ...form, levelOrGrade: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-surface-line" />
                </div>
                <input placeholder="Téléphone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-surface-line" />
              </>
            )}

            <input required type="email" placeholder="Email universitaire" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-surface-line" />
            <input required type="password" placeholder="Mot de passe (min 8 caractères)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-surface-line" />

            <button
              disabled={loading}
              type="submit"
              className="mt-2 py-2.5 rounded-lg bg-academic-navy text-white text-sm font-medium hover:opacity-95 disabled:opacity-60"
            >
              {loading ? 'Traitement...' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
