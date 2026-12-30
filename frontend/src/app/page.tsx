'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import { apiFetch } from '@/lib/api';
import {
  Users,
  FlaskConical,
  BadgeCheck,
  FileText,
  Award,
  Rocket,
  PlusCircle,
} from 'lucide-react';

interface DashboardData {
  kpis: {
    total_inventeurs: number;
    total_projets: number;
    total_labels: number;
    total_brevets_deposes: number;
    total_brevets_delivres: number;
    total_startups: number;
  };
  facultyRanking: Array<{
    rang: number;
    faculty_name: string;
    short_name: string;
    total_projets: number;
    brevets_deposes: number;
    total_startups_labels: number;
    taux_validation_pct: number | null;
  }>;
  annualEvolution: Array<{ annee: number; projets: number; brevets: number }>;
  byDomain: Array<{ domain: string; total: number }>;
  byStatus: Array<{ status: string; total: number }>;
  trlByDomainMongo: Array<{ domaine: string; nbProjets: number; trlMoyen: number }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<DashboardData>('/api/statistics')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  const kpiCards = data
    ? [
        { label: 'Inventeurs', value: data.kpis.total_inventeurs, icon: Users, color: 'bg-info-bg text-info-fg' },
        { label: 'Projets', value: data.kpis.total_projets, icon: FlaskConical, color: 'bg-info-bg text-info-fg' },
        { label: 'Labels', value: data.kpis.total_labels, icon: BadgeCheck, color: 'bg-teal-50 text-teal-800' },
        { label: 'Brevets déposés', value: data.kpis.total_brevets_deposes, icon: FileText, color: 'bg-info-bg text-info-fg' },
        { label: 'Brevets délivrés', value: data.kpis.total_brevets_delivres, icon: Award, color: 'bg-success-bg text-success-fg' },
        { label: 'Startups', value: data.kpis.total_startups, icon: Rocket, color: 'bg-teal-50 text-teal-800' },
      ]
    : [];

  const maxFacultyProjects = data
    ? Math.max(1, ...data.facultyRanking.map((f) => f.total_projets))
    : 1;

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-2xl text-text-main">
              Tableau de bord institutionnel
            </h1>
            <p className="text-sm text-text-muted mt-0.5">
              Statistiques calculées en temps réel depuis PostgreSQL et MongoDB — Session 2026/2027.
            </p>
          </div>
          <Link
            href="/projects/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-academic-navy text-white text-sm font-medium hover:opacity-95"
          >
            <PlusCircle className="w-4 h-4" />
            Déclarer un projet
          </Link>
        </section>

        {error && (
          <div className="rounded-lg border border-red-200 bg-error-bg text-error-fg px-4 py-3 text-sm">
            Impossible de charger les statistiques depuis <code>/api/statistics</code> : {error}
          </div>
        )}

        {!data && !error && (
          <div className="text-sm text-text-muted py-12 text-center">
            Chargement des indicateurs depuis les bases de données...
          </div>
        )}

        {data && (
          <>
            {/* 6 KPI Cards */}
            <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
              {kpiCards.map(({ label, value, icon: Icon, color }) => (
                <article
                  key={label}
                  className="bg-white border border-surface-line rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-text-muted">{label}</span>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="font-display font-bold text-2xl tabular-nums text-text-main">
                    {value}
                  </p>
                </article>
              ))}
            </section>

            {/* Répartition par faculté + domaine/TRL MongoDB */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <article className="lg:col-span-7 bg-white border border-surface-line rounded-xl p-5 flex flex-col gap-4">
                <div>
                  <h2 className="font-display font-semibold text-base text-text-main">
                    Répartition par faculté
                  </h2>
                  <p className="text-xs text-text-muted">Projets déclarés et brevets déposés (PostgreSQL)</p>
                </div>
                <div className="flex flex-col gap-3">
                  {data.facultyRanking.map((f) => (
                    <div key={f.short_name} className="flex flex-col gap-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-text-main">{f.short_name}</span>
                        <span className="text-text-muted tabular-nums">
                          {f.total_projets} projets • {f.brevets_deposes} brevets
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-academic-navy"
                          style={{ width: `${(f.total_projets / maxFacultyProjects) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="lg:col-span-5 bg-white border border-surface-line rounded-xl p-5 flex flex-col gap-4">
                <div>
                  <h2 className="font-display font-semibold text-base text-text-main">
                    Maturité TRL par domaine
                  </h2>
                  <p className="text-xs text-text-muted">Pipeline d&apos;agrégation MongoDB</p>
                </div>
                <div className="flex flex-col gap-2.5">
                  {data.trlByDomainMongo.map((item) => (
                    <div
                      key={item.domaine}
                      className="flex items-center justify-between text-sm py-2 border-b border-surface-line last:border-0"
                    >
                      <span className="font-medium text-text-main">{item.domaine}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-text-muted">{item.nbProjets} proj.</span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 tabular-nums">
                          TRL {Number(item.trlMoyen).toFixed(1)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </section>

            {/* Classement des facultés */}
            <section className="bg-white border border-surface-line rounded-xl p-5 overflow-x-auto">
              <h2 className="font-display font-semibold text-base text-text-main mb-3">
                Classement des facultés
              </h2>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-text-muted border-b border-surface-line">
                    <th className="py-2 pr-4">Rang</th>
                    <th className="py-2 pr-4">Faculté</th>
                    <th className="py-2 pr-4">Projets</th>
                    <th className="py-2 pr-4">Brevets</th>
                    <th className="py-2 pr-4">Startups / Labels</th>
                    <th className="py-2">Taux validation</th>
                  </tr>
                </thead>
                <tbody>
                  {data.facultyRanking.map((f) => (
                    <tr key={f.short_name} className="border-b border-surface-line last:border-0">
                      <td className="py-2.5 pr-4 font-semibold tabular-nums">{f.rang}</td>
                      <td className="py-2.5 pr-4 font-medium">{f.faculty_name}</td>
                      <td className="py-2.5 pr-4 tabular-nums">{f.total_projets}</td>
                      <td className="py-2.5 pr-4 tabular-nums">{f.brevets_deposes}</td>
                      <td className="py-2.5 pr-4 tabular-nums">{f.total_startups_labels}</td>
                      <td className="py-2.5 tabular-nums">
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-success-bg text-success-fg">
                          {f.taux_validation_pct ?? 0} %
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
