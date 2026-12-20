import type { Metadata, Viewport } from 'next';
import { Fira_Code, Fira_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import { AppShell } from '@/components/AppShell';
import { SnapshotProvider } from '@/components/SnapshotProvider';

const firaSans = Fira_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-fira-sans',
  display: 'swap',
});

const firaCode = Fira_Code({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-fira-code',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Calorie & Protein Tracker',
    template: '%s · Calorie & Protein Tracker',
  },
  description:
    'Read-only dashboard for a personal nutrition workbook: meals, macros, weight, waist, scale body measurements and a weekly 3-strength-workout challenge, fetched live from OneDrive.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ECFDF5' },
    { media: '(prefers-color-scheme: dark)', color: '#08130F' },
  ],
};

const themeInit = `(function(){try{var t=localStorage.getItem('cpt:theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${firaSans.variable} ${firaCode.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="min-h-dvh bg-bg font-sans text-fg antialiased">
        <SnapshotProvider>
          <AppShell>{children}</AppShell>
        </SnapshotProvider>
      </body>
    </html>
  );
}
