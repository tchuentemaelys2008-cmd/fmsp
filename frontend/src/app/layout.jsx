import './globals.css';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/jost';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ScrollProgress from '@/components/ScrollProgress';

export const metadata = {
  title: 'Parrainage Miss/Master FMSP 2026-2027',
  description:
    "Votez pour votre Miss et votre Master FMSP 2026-2027 — Faculté de Médecine et des Sciences Pharmaceutiques de l'Université de Douala.",
  icons: { icon: '/logo.jpg' },
};
export const viewport = { themeColor: '#1E4D2B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>
        <ScrollProgress />
        <Header />
        <main className="min-h-[70vh]">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
