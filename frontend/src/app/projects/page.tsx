'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FolderOpen, PlusSquare, Lock, LogIn } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { ApiError, apiFetch, getStoredUser, statusBadgeClass, StoredUser } from '@/lib/api';

interface ProjectItem {
  project_id: string;
  title: string;
  domain: string;
  type: string;
  status: string;
  faculty_short_name?: string;
  launch_date?: string;
}

export default function ProjectsListPage() {
  const [user, setUser] = useState<StoredUser | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const current = getStoredUser();
    setUser(current);
    if (!current) {
      setAuthNeeded(true);
      setLoading(false);
      return;
    }

    apiFetch<ProjectItem[]>('/api/projects')
      .then((data) => setProjects(data))
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) {
          setAuthNeeded(true);
        } else {
          setError(e instanceof Error ? e.message : 'Impossible de charger les projets.');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-2xl">
              {user?.role === 'ADMIN' ? 'Tous les projets' : 'Mes projets'}
            </h1>
            <p className="text-sm text-text-muted">
              {user?.role === 'ADMIN'
                ? 'Vue globale des déclarations enregistrées sur la plateforme.'
                : 'Consultez l’état de vos projets, brevets et rapports d’avancement.'}
            </p>
          </div>
          {!authNeeded && (
            <Link
              href="/projects/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-academic-navy text-white text-sm font-medium hover:opacity-95"
            >
              <PlusSquare className="w-4 h-4" />
              Déclarer un projet
            </Link>
          )}
        </header>

        {loading && (
          <div className="bg-white border border-surface-line rounded-xl p-8 text-center text-sm text-text-muted">
            Chargement des projets...
          </div>
        )}

        {!loading && authNeeded && (
          <div className="bg-white border border-surface-line rounded-xl p-10 max-w-xl mx-auto text-center flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-info-bg text-info-fg flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-text-main">Connexion requise</h2>
              <p className="text-sm text-text-muted mt-1">
                Connectez-vous pour consulter vos projets déclarés et suivre leur avancement.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-academic-navy text-white text-sm font-medium"
              >
                <LogIn className="w-4 h-4" />
                Se connecter
              </Link>
              <Link
                href="/"
                className="px-4 py-2.5 rounded-lg border border-surface-line text-sm font-medium text-text-main hover:bg-slate-50"
              >
                Tableau de bord
              </Link>
            </div>
          </div>
        )}

        {!loading && !authNeeded && error && (
          <div className="px-4 py-3 rounded-lg bg-error-bg text-error-fg text-sm">{error}</div>
        )}

        {!loading && !authNeeded && !error && projects.length === 0 && (
          <div className="bg-white border border-surface-line rounded-xl p-10 max-w-xl mx-auto text-center flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-text-muted flex items-center justify-center">
              <FolderOpen className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-text-main">Aucun projet pour le moment</h2>
              <p className="text-sm text-text-muted mt-1">
                Vous n&apos;avez pas encore soumis de déclaration. Démarrez dès maintenant pour suivre vos brevets et rapports.
              </p>
            </div>
            <Link
              href="/projects/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-academic-navy text-white text-sm font-medium"
            >
              <PlusSquare className="w-4 h-4" />
              Déclarer mon premier projet
            </Link>
          </div>
        )}

        {!loading && !authNeeded && !error && projects.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((p) => (
              <Link
                key={p.project_id}
                href={`/projects/${p.project_id}`}
                className="bg-white border border-surface-line rounded-xl p-5 flex flex-col gap-3 hover:border-academic-navy transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-xs text-text-main">
                    {p.project_id}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(p.status)}`}>
                    {p.status}
                  </span>
                </div>
                <h2 className="font-display font-semibold text-base text-text-main line-clamp-2">
                  {p.title}
                </h2>
                <p className="text-xs text-text-muted mt-auto">
                  {p.type} • {p.domain}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
