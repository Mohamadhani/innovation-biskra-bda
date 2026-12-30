'use client';

import { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

interface Profile {
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  status: string;
  faculty_name: string;
  specialty: string;
  level_or_grade: string;
  laboratory_id: number | null;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Profile>('/api/auth/me')
      .then(setProfile)
      .catch((e) => setErr(e.message));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setMsg(null);
    setErr(null);
    try {
      const updated = await apiFetch<Profile>('/api/auth/me', {
        method: 'PUT',
        body: JSON.stringify({
          firstName: profile.first_name,
          lastName: profile.last_name,
          phone: profile.phone,
          specialty: profile.specialty,
          levelOrGrade: profile.level_or_grade,
          laboratoryId: profile.laboratory_id,
        }),
      });
      setProfile(updated);
      setMsg('Profil mis à jour avec succès.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Erreur mise à jour');
    }
  }

  return (
    <AppShell>
      <div className="max-w-3xl flex flex-col gap-5">
        <div>
          <h1 className="font-display font-bold text-2xl">Mon Profil</h1>
          <p className="text-sm text-text-muted">Informations personnelles et rattachement académique.</p>
        </div>

        {err && <div className="px-4 py-2 rounded-lg bg-error-bg text-error-fg text-sm">{err}</div>}
        {msg && <div className="px-4 py-2 rounded-lg bg-success-bg text-success-fg text-sm">{msg}</div>}

        {profile && (
          <form onSubmit={save} className="bg-white border border-surface-line rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Nom
              <input value={profile.last_name} onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
            </label>
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Prénom
              <input value={profile.first_name} onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
            </label>
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Email (lecture seule)
              <input disabled value={profile.email} className="px-3 py-2 text-sm bg-slate-50 rounded-lg border border-surface-line" />
            </label>
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Téléphone
              <input value={profile.phone ?? ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
            </label>
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Spécialité
              <input value={profile.specialty} onChange={(e) => setProfile({ ...profile, specialty: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
            </label>
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Niveau / Grade
              <input value={profile.level_or_grade} onChange={(e) => setProfile({ ...profile, level_or_grade: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
            </label>
            <div className="md:col-span-2 flex justify-end pt-2">
              <button type="submit" className="px-5 py-2.5 rounded-lg bg-academic-navy text-white text-sm font-medium hover:opacity-95">
                Enregistrer les modifications
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}
