'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import { ApiError, apiFetch, getStoredUser, getToken, statusBadgeClass } from '@/lib/api';
import { Download, Lock, ArrowLeft, LogIn } from 'lucide-react';

interface AdminProject {
  project_id: string;
  title: string;
  porteur_nom: string;
  faculty_short_name: string;
  type: string;
  domain: string;
  launch_date: string;
  status: string;
}

interface ValidationRow {
  id: number;
  project_id: string;
  admin_name: string;
  decision: string;
  motif: string | null;
  decided_at: string;
}

export default function AdminPage() {
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [validations, setValidations] = useState<ValidationRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [accessDenied, setAccessDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectMotif, setRejectMotif] = useState('');

  async function loadAll() {
    setError(null);
    const user = getStoredUser();
    if (!user || user.role !== 'ADMIN') {
      setAccessDenied(true);
      return;
    }

    try {
      const qs = new URLSearchParams();
      if (statusFilter) qs.set('status', statusFilter);
      if (search) qs.set('search', search);
      const [p, v] = await Promise.all([
        apiFetch<AdminProject[]>(`/api/projects?${qs.toString()}`),
        apiFetch<ValidationRow[]>('/api/admin/validations'),
      ]);
      setAccessDenied(false);
      setProjects(p);
      setValidations(v);
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        setAccessDenied(true);
      } else {
        setError(e instanceof Error ? e.message : 'Erreur de chargement.');
      }
    }
  }

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  async function decide(projectId: string, decision: 'VALIDE' | 'REJETE', motif?: string) {
    try {
      await apiFetch(`/api/projects/${projectId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, motif }),
      });
      setRejectTarget(null);
      setRejectMotif('');
      loadAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur décision');
    }
  }

  async function exportCsv() {
    const token = getToken();
    const res = await fetch('/api/admin/export/csv', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      setError('Export CSV refusé (rôle ADMIN requis).');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'projets_innovation_biskra.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  if (accessDenied) {
    return (
      <AppShell>
        <div className="bg-white border border-surface-line rounded-xl p-10 max-w-xl mx-auto mt-8 text-center flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-warning-bg text-warning-fg flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-text-main">
              Espace réservé aux administrateurs
            </h1>
            <p className="text-sm text-text-muted mt-2">
              Cette section est dédiée à l&apos;instruction des dossiers, la validation des projets et l&apos;export CSV. Veuillez utiliser un compte administrateur pour y accéder.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 mt-1">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-academic-navy text-white text-sm font-medium hover:opacity-95"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour au tableau de bord
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-surface-line text-sm font-medium text-text-main hover:bg-slate-50"
            >
              <LogIn className="w-4 h-4" />
              Changer de compte
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-2xl">Espace Administrateur – Validation des déclarations</h1>
            <p className="text-sm text-text-muted">Instruction, validation/rejet avec motif obligatoire et export CSV.</p>
          </div>
          <button onClick={exportCsv} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-academic-teal text-white text-sm font-medium">
            <Download className="w-4 h-4" />
            Exporter CSV
          </button>
        </header>

        {error && <div className="px-4 py-3 rounded-lg bg-error-bg text-error-fg text-sm">{error}</div>}

        <div className="bg-white border border-surface-line rounded-xl p-4 flex flex-wrap gap-3">
          <input
            placeholder="Rechercher ID ou intitulé..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-surface-line flex-1 min-w-[200px]"
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-surface-line">
            <option value="">Tous les statuts</option>
            <option value="SOUMIS">Soumis</option>
            <option value="EN_EVALUATION">En évaluation</option>
            <option value="VALIDE">Validé</option>
            <option value="REJETE">Rejeté</option>
          </select>
          <button onClick={loadAll} className="px-4 py-2 rounded-lg bg-academic-navy text-white text-sm font-medium">
            Filtrer
          </button>
        </div>

        <section className="bg-white border border-surface-line rounded-xl p-5 overflow-x-auto">
          <h2 className="font-semibold text-base mb-3">Déclarations ({projects.length})</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-text-muted border-b border-surface-line">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Intitulé</th>
                <th className="py-2 pr-3">Porteur</th>
                <th className="py-2 pr-3">Faculté</th>
                <th className="py-2 pr-3">Statut</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.project_id} className="border-b border-surface-line last:border-0">
                  <td className="py-2.5 pr-3 font-mono text-xs">{p.project_id}</td>
                  <td className="py-2.5 pr-3 max-w-xs truncate">{p.title}</td>
                  <td className="py-2.5 pr-3">{p.porteur_nom}</td>
                  <td className="py-2.5 pr-3">{p.faculty_short_name}</td>
                  <td className="py-2.5 pr-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(p.status)}`}>{p.status}</span>
                  </td>
                  <td className="py-2.5 flex gap-2">
                    <Link href={`/projects/${p.project_id}`} className="px-2.5 py-1 text-xs rounded border border-surface-line">Voir</Link>
                    {(p.status === 'SOUMIS' || p.status === 'EN_EVALUATION') && (
                      <>
                      <button onClick={() => decide(p.project_id, 'VALIDE', 'Avis favorable')} className="px-2.5 py-1 text-xs rounded bg-success-bg text-success-fg font-medium">Valider</button>
                      <button onClick={() => setRejectTarget(p.project_id)} className="px-2.5 py-1 text-xs rounded bg-error-bg text-error-fg font-medium">Rejeter</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-white border border-surface-line rounded-xl p-5 overflow-x-auto">
          <h2 className="font-semibold text-base mb-3">Historique des décisions</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-text-muted border-b border-surface-line">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Administrateur</th>
                <th className="py-2 pr-3">Projet</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2">Motif</th>
              </tr>
            </thead>
            <tbody>
              {validations.map((v) => (
                <tr key={v.id} className="border-b border-surface-line last:border-0">
                  <td className="py-2 pr-3 text-xs">{new Date(v.decided_at).toLocaleString('fr-FR')}</td>
                  <td className="py-2 pr-3">{v.admin_name}</td>
                  <td className="py-2 pr-3 font-mono text-xs">{v.project_id}</td>
                  <td className="py-2 pr-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(v.decision)}`}>{v.decision}</span>
                  </td>
                  <td className="py-2 text-xs text-text-muted">{v.motif ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {rejectTarget && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl p-6 max-w-md w-full flex flex-col gap-4">
              <h3 className="font-display font-bold text-lg">Rejeter {rejectTarget}</h3>
              <textarea
                required
                rows={4}
                placeholder="Motif du rejet (obligatoire, min 5 caractères)..."
                value={rejectMotif}
                onChange={(e) => setRejectMotif(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-surface-line"
              />
              <div className="flex justify-end gap-2">
                <button onClick={() => setRejectTarget(null)} className="px-4 py-2 text-sm rounded-lg border border-surface-line">Annuler</button>
                <button
                  disabled={rejectMotif.trim().length < 5}
                  onClick={() => decide(rejectTarget, 'REJETE', rejectMotif)}
                  className="px-4 py-2 text-sm rounded-lg bg-red-700 text-white font-medium disabled:opacity-50"
                >
                  Confirmer le rejet
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
