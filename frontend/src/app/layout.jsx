import './globals.css';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/jost';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ScrollProgress from '@/components/ScrollProgress';
import SiteChrome from '@/components/SiteChrome';
import BottomNav from '@/components/BottomNav';
import { SITE_URL, SITE_NAME } from '@/lib/site';

const DESCRIPTION =
  "Votez pour votre Miss et votre Master FMSP 2026-2027 — Faculté de Médecine et des Sciences Pharmaceutiques de l'Université de Douala.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Parrainage Miss/Master FMSP 2026-2027',
  description: DESCRIPTION,
  icons: { icon: '/logo-pa.jpg', apple: '/logo-pa.jpg' },
  authors: [{ name: 'Xhris Dior', url: 'https://xhrisfolio.vercel.app' }],
  openGraph: { type: 'website', locale: 'fr_FR', siteName: SITE_NAME, title: SITE_NAME, description: DESCRIPTION, images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'Parrainage Académique FMSP 2026-2027' }] },
  twitter: { card: 'summary_large_image', title: SITE_NAME, description: DESCRIPTION, images: ['/og.jpg'] },
};
export const viewport = { themeColor: '#0B0B0C', width: 'device-width', initialScale: 1 };

// Applique le thème enregistré (ou celui du système) avant l'affichage, pour éviter tout flash.
const THEME_SCRIPT = "try{var t=localStorage.getItem('fmsp_theme');if(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)t='dark';if(t==='dark')document.documentElement.classList.add('dark')}catch(e){}";

export default function RootLayout({ children }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ScrollProgress />
        <SiteChrome><Header /></SiteChrome>
        <main className="min-h-[70vh]">{children}</main>
        <SiteChrome><Footer /></SiteChrome>
        <SiteChrome><BottomNav /></SiteChrome>
      </body>
    </html>
  );
}
