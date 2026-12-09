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
  icons: { icon: '/logo.jpg' },
  authors: [{ name: 'Chris Xhris Dior', url: 'https://xhrisfolio.vercel.app' }],
  openGraph: { type: 'website', locale: 'fr_FR', siteName: SITE_NAME, title: SITE_NAME, description: DESCRIPTION, images: [{ url: '/logo.jpg' }] },
  twitter: { card: 'summary_large_image', title: SITE_NAME, description: DESCRIPTION, images: ['/logo.jpg'] },
};
export const viewport = { themeColor: '#1E4D2B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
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
