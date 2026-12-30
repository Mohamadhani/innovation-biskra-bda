'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  FolderOpen,
  PlusSquare,
  ShieldCheck,
  User,
  LogOut,
  Search,
} from 'lucide-react';
import { clearAuth, getStoredUser, StoredUser } from '@/lib/api';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);

  useEffect(() => {
    setUser(getStoredUser());
  }, [pathname]);

  function handleLogout() {
    clearAuth();
    setUser(null);
    router.push('/login');
  }

  const navItems = [
    { href: '/', label: 'Tableau de bord', icon: LayoutDashboard, exact: true },
    { href: '/projects', label: 'Mes projets', icon: FolderOpen, exact: false },
    { href: '/projects/new', label: 'Déclarer un projet', icon: PlusSquare, exact: true },
    ...(user?.role === 'ADMIN'
      ? [{ href: '/admin', label: 'Administration', icon: ShieldCheck, exact: false }]
      : []),
    { href: '/profile', label: 'Mon Profil', icon: User, exact: false },
  ];

  return (
    <div className="min-h-screen flex bg-canvas-bg">
      <aside className="w-[260px] shrink-0 bg-white border-r border-surface-line flex flex-col justify-between">
        <div>
          <div className="h-16 px-5 flex items-center gap-3 border-b border-surface-line">
            <img
              src="/logo-biskra.jpg"
              alt="Logo Université de Biskra"
              className="w-10 h-10 rounded-full object-contain bg-white border border-surface-line shrink-0 p-0.5"
            />
            <div className="min-w-0">
              <p className="font-display font-semibold text-sm text-text-main leading-tight">
                Université de Biskra
              </p>
              <p className="text-xs text-text-muted leading-tight">
                Plateforme d&apos;Innovation
              </p>
            </div>
          </div>

          <nav aria-label="Navigation principale" className="p-4 flex flex-col gap-1">
            {navItems.map(({ href, label, icon: Icon, exact }) => {
              const active = exact
                ? pathname === href
                : href === '/projects'
                  ? pathname === '/projects' ||
                    (pathname.startsWith('/projects/') && pathname !== '/projects/new')
                  : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-academic-navy text-white'
                      : 'text-text-muted hover:bg-slate-100 hover:text-text-main'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-surface-line">
          <div className="bg-canvas-bg border border-surface-line rounded-lg p-3">
            <p className="text-xs font-semibold text-text-main">CATI &amp; Incubateur UMBB</p>
            <p className="text-xs text-text-muted mt-0.5">Session 2026/2027</p>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-surface-line px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Rechercher un projet, brevet, inventeur ou startup..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-canvas-bg border border-surface-line focus:bg-white focus:border-academic-navy focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <>
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium text-text-main leading-tight">{user.fullName}</p>
                  <p className="text-xs text-text-muted leading-tight">{user.role}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-surface-line text-text-muted hover:bg-slate-100"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Déconnexion
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="px-4 py-2 rounded-lg bg-academic-navy text-white text-sm font-medium hover:opacity-95"
              >
                Connexion
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
