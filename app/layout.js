import { Suspense } from 'react';
import { Poppins, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import SiteAnalytics from '@/components/layout/SiteAnalytics';
import { ToastProvider } from '@/components/ui/Toast';
import NavigationLoader from '@/components/layout/NavigationLoader';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-poppins',
  adjustFontFallback: true,
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-jetbrains-mono',
});

const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID?.trim() || null;
const journalDescription = 'Review the patterns behind your trades with your AI coach, track prop firm fees and payouts, and keep your funding milestones in one journal. Start free.';

export const metadata = {
  metadataBase: new URL('https://proplogai.com'),
  title: 'PropLogAI — AI Trading Journal for Prop Firm Traders',
  description: journalDescription,
  applicationName: 'PropLogAI',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'PropLogAI',
  },
  openGraph: {
    title: 'Still losing funded accounts to the same mistakes?',
    description: journalDescription,
    siteName: 'PropLogAI',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Still losing funded accounts to the same mistakes?',
    description: journalDescription,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${poppins.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen antialiased overflow-x-hidden">
        <Suspense fallback={null}><SiteAnalytics gtmId={GTM_ID}/></Suspense>
        <Suspense fallback={null}>
          <NavigationLoader />
        </Suspense>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
