'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Lock, ArrowLeft, PlusSquare, FolderOpen } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { ApiError, apiFetch, statusBadgeClass } from '@/lib/api';

interface ProjectDetails {
  project_id: string;
  title: string;
  description: string;
  objectives: string;
  domain: string;
  type: string;
  status: string;
  progress_percent: number;
  rejection_reason: string | null;
  faculty_name: string;
  porteur_nom: string;
  mongo_synced: boolean;
  members: Array<{ id: number; full_name: string; email: string; role: string }>;
  patents: Array<{ id: number; title: string; filing_number: string | null; status: string; organization: string }>;
  startupsLabels: Array<{ id: number; name: string; sector: string; legal_status: string | null; label_name: string | null; support_structure: string }>;
  technicalSpecs: { trlLevel: number; techStack: string[] } | null;
  progressReports: Array<{ id: string; authorEmail: string; reportDate: string; progressPercent: number; summary: string }>;
}

export default function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [tab, setTab] = useState<'overview' | 'patents' | 'startup' | 'reports'>('overview');
  const [project, setProject] = useState<ProjectDetails | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reportText, setReportText] = useState('');
  const [reportProgress, setReportProgress] = useState(50);

  function load() {
    setError(null);
    setAccessDenied(false);
    apiFetch<ProjectDetails>(`/api/projects/${projectId}`)
      .then((d) => {
        setProject(d);
        setReportProgress(d.progress_percent);
      })
      .catch((e) => {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          setAccessDenied(true);
        } else {
          setError(e instanceof Error ? e.message : 'Erreur lors du chargement du projet.');
        }
      });
  }

  useEffect(() => {
    load();
  }, [projectId]);

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch(`/api/projects/${projectId}/progress`, {
        method: 'POST',
        body: JSON.stringify({
          progressPercent: Number(reportProgress),
          summary: reportText,
        }),
      });
      setReportText('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur rapport');
    }
  }

  if (accessDenied) {
    return (
      <AppShell>
        <div className="bg-white border border-surface-line rounded-xl p-10 max-w-xl mx-auto mt-8 text-center flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-info-bg text-info-fg flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-text-main">
              Projet confidentiel
            </h1>
            <p className="text-sm text-text-muted mt-2">
              La fiche <span className="font-mono font-medium text-text-main">{projectId}</span> est réservée à son porteur, aux membres de l&apos;équipe et à l&apos;administration.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 mt-1">
            <Link
              href="/projects/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-academic-navy text-white text-sm font-medium hover:opacity-95"
            >
              <PlusSquare className="w-4 h-4" />
              Déclarer un projet
            </Link>
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-surface-line text-sm font-medium text-text-main hover:bg-slate-50"
            >
              <FolderOpen className="w-4 h-4" />
              Mes projets
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-surface-line text-sm font-medium text-text-muted hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" />
              Tableau de bord
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-academic-navy w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour aux projets
        </Link>

        {error && <div className="px-4 py-3 rounded-lg bg-error-bg text-error-fg text-sm">{error}</div>}
        {!project && !error && <p className="text-sm text-text-muted">Chargement...</p>}

        {project && (
          <>
            <header className="bg-white border border-surface-line rounded-xl p-6 flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded bg-slate-100 text-xs font-mono font-medium">
                  {project.project_id}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusBadgeClass(project.status)}`}>
                  {project.status}
                </span>
                <span className="text-xs text-text-muted">
                  • {project.type} • {project.domain} • Sync MongoDB : {project.mongo_synced ? 'OK' : 'En attente'}
                </span>
              </div>
              <h1 className="font-display font-bold text-2xl">{project.title}</h1>
              {project.status === 'REJETE' && project.rejection_reason && (
                <div className="px-4 py-3 rounded-lg bg-error-bg text-error-fg text-sm">
                  <strong>Motif du rejet :</strong> {project.rejection_reason}
                </div>
              )}
            </header>

            <div className="flex gap-6 border-b border-surface-line text-sm font-medium">
              {[
                ['overview', 'Aperçu & Équipe'],
                ['patents', `Brevets (${project.patents.length})`],
                ['startup', `Startup & Label (${project.startupsLabels.length})`],
                ['reports', `Rapports (${project.progressReports.length})`],
              ].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setTab(id as typeof tab)}
                  className={`pb-3 border-b-2 transition-colors ${
                    tab === id ? 'border-academic-navy text-academic-navy' : 'border-transparent text-text-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white border border-surface-line rounded-xl p-6 flex flex-col gap-4">
                  <div>
                    <h2 className="font-semibold text-sm mb-1">Description</h2>
                    <p className="text-sm text-text-muted">{project.description}</p>
                  </div>
                  <div>
                    <h2 className="font-semibold text-sm mb-1">Objectifs</h2>
                    <p className="text-sm text-text-muted">{project.objectives}</p>
                  </div>
                  {project.technicalSpecs && (
                    <div>
                      <h2 className="font-semibold text-sm mb-2">Fiche technique (MongoDB) — TRL {project.technicalSpecs.trlLevel}</h2>
                      <div className="flex flex-wrap gap-2">
                        {project.technicalSpecs.techStack.map((t) => (
                          <span key={t} className="px-2.5 py-1 rounded-full bg-info-bg text-info-fg text-xs font-medium">{t}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-white border border-surface-line rounded-xl p-6 flex flex-col gap-3">
                  <h2 className="font-semibold text-sm">Équipe ({project.members.length})</h2>
                  {project.members.map((m) => (
                    <div key={m.id} className="flex justify-between items-center text-xs py-2 border-b border-surface-line last:border-0">
                      <div>
                        <p className="font-medium text-text-main">{m.full_name}</p>
                        <p className="text-text-muted">{m.email}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-medium">{m.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'patents' && (
              <div className="bg-white border border-surface-line rounded-xl p-6">
                {project.patents.length === 0 ? (
                  <p className="text-sm text-text-muted">Aucun brevet associé pour le moment.</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-text-muted border-b border-surface-line">
                        <th className="py-2 pr-4">Intitulé</th>
                        <th className="py-2 pr-4">N° dépôt</th>
                        <th className="py-2 pr-4">Organisme</th>
                        <th className="py-2">Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {project.patents.map((pt) => (
                        <tr key={pt.id} className="border-b border-surface-line last:border-0">
                          <td className="py-2.5 pr-4">{pt.title}</td>
                          <td className="py-2.5 pr-4 font-mono text-xs">{pt.filing_number ?? '—'}</td>
                          <td className="py-2.5 pr-4">{pt.organization}</td>
                          <td className="py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(pt.status)}`}>{pt.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {tab === 'startup' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {project.startupsLabels.length === 0 ? (
                  <p className="text-sm text-text-muted bg-white border border-surface-line rounded-xl p-6">
                    Aucune startup ou label associé.
                  </p>
                ) : (
                  project.startupsLabels.map((s) => (
                    <div key={s.id} className="bg-white border border-surface-line rounded-xl p-5 flex flex-col gap-1.5 text-sm">
                      <p className="font-display font-bold text-base">{s.name}</p>
                      <p className="text-text-muted">Secteur : {s.sector}</p>
                      <p className="text-text-muted">Label : {s.label_name ?? '—'}</p>
                      <p className="text-text-muted">Statut juridique : {s.legal_status ?? 'En cours'}</p>
                      <p className="text-text-muted">Accompagnement : {s.support_structure}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'reports' && (
              <div className="flex flex-col gap-4">
                <form onSubmit={submitReport} className="bg-white border border-surface-line rounded-xl p-5 flex flex-col gap-3">
                  <h2 className="font-semibold text-sm">Ajouter un rapport d&apos;avancement (MongoDB)</h2>
                  <textarea required minLength={10} rows={3} placeholder="Résumé de l'avancement..." value={reportText} onChange={(e) => setReportText(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-surface-line" />
                  <div className="flex items-center justify-between gap-4">
                    <label className="text-xs text-text-muted flex items-center gap-2">
                      Avancement (%) :
                      <input type="number" min={0} max={100} value={reportProgress} onChange={(e) => setReportProgress(Number(e.target.value))} className="w-20 px-2 py-1 text-sm text-text-main border border-surface-line rounded" />
                    </label>
                    <button type="submit" className="px-4 py-2 rounded-lg bg-academic-navy text-white text-sm font-medium">
                      Enregistrer le rapport
                    </button>
                  </div>
                </form>

                {project.progressReports.map((r) => (
                  <div key={r.id} className="bg-white border border-surface-line rounded-xl p-4 text-sm">
                    <div className="flex justify-between text-xs text-text-muted mb-1">
                      <span>{r.authorEmail}</span>
                      <span>{r.progressPercent}% • {new Date(r.reportDate).toLocaleDateString('fr-FR')}</span>
                    </div>
                    <p>{r.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
