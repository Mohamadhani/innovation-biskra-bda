import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: "Plateforme Universitaire d'Innovation — Université de Biskra (2026/2027)",
  description: 'Recensement, validation et suivi des inventions, brevets et startups.',
  icons: {
    icon: '/logo-biskra.jpg',
    apple: '/logo-biskra.jpg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="font-sans antialiased bg-canvas-bg text-text-main">
        {children}
      </body>
    </html>
  );
}
