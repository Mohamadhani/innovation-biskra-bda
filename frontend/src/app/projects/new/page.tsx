'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

export default function NewProjectPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    title: '',
    type: 'PROJET_INNOVANT_LABEL',
    domain: 'Agronomie Saharienne',
    launchDate: '2026-10-15',
    keywordsText: 'IoT, Biskra, Innovation',
    description: '',
    objectives: '',
    trlLevel: 3,
    techStackText: 'ESP32, Next.js, Spring Boot',
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ projectId: string }>('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          type: form.type,
          domain: form.domain,
          launchDate: form.launchDate,
          keywords: form.keywordsText.split(',').map((s) => s.trim()).filter(Boolean),
          description: form.description,
          objectives: form.objectives,
          trlLevel: Number(form.trlLevel),
          techStack: form.techStackText.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      router.push(`/projects/${res.projectId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la création');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-4xl flex flex-col gap-5">
        <div>
          <h1 className="font-display font-bold text-2xl">Déclarer un projet / invention</h1>
          <p className="text-sm text-text-muted">Enregistrement structuré (PostgreSQL) et fiche technique flexible (MongoDB).</p>
        </div>

        {error && <div className="px-4 py-2 rounded-lg bg-error-bg text-error-fg text-sm">{error}</div>}

        <form onSubmit={submit} className="bg-white border border-surface-line rounded-xl p-6 flex flex-col gap-4">
          <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
            Intitulé du projet / de l&apos;invention
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Type de projet
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line">
                <option value="INVENTION">Invention</option>
                <option value="PROTOTYPE">Prototype</option>
                <option value="BREVET">Brevet</option>
                <option value="PROJET_INNOVANT_LABEL">Projet innovant (Label)</option>
                <option value="STARTUP">Startup</option>
              </select>
            </label>
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Domaine
              <select value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line">
                <option>Agronomie Saharienne</option>
                <option>Énergie &amp; Eau</option>
                <option>IA &amp; Systèmes</option>
                <option>Matériaux &amp; Génie</option>
                <option>Santé Numérique</option>
                <option>FinTech &amp; Économie</option>
              </select>
            </label>
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Date de lancement
              <input required type="date" value={form.launchDate} onChange={(e) => setForm({ ...form, launchDate: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="md:col-span-2 text-xs font-medium text-text-muted flex flex-col gap-1">
              Mots-clés (séparés par des virgules)
              <input value={form.keywordsText} onChange={(e) => setForm({ ...form, keywordsText: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
            </label>
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Niveau TRL (1–9, MongoDB)
              <input type="number" min={1} max={9} value={form.trlLevel} onChange={(e) => setForm({ ...form, trlLevel: Number(e.target.value) })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
            </label>
          </div>

          <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
            Stack / Technologies utilisées (MongoDB)
            <input value={form.techStackText} onChange={(e) => setForm({ ...form, techStackText: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Description détaillée
              <textarea required rows={4} minLength={10} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
            </label>
            <label className="text-xs font-medium text-text-muted flex flex-col gap-1">
              Objectifs &amp; Impact attendu
              <textarea required rows={4} minLength={10} value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} className="px-3 py-2 text-sm text-text-main rounded-lg border border-surface-line" />
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button disabled={loading} type="submit" className="px-5 py-2.5 rounded-lg bg-academic-navy text-white text-sm font-medium hover:opacity-95 disabled:opacity-60">
              {loading ? 'Enregistrement...' : 'Soumettre pour validation'}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
