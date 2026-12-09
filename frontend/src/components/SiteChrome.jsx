'use client';
import { usePathname } from 'next/navigation';

/** Masque l'habillage public (header, footer, nav mobile) sur l'espace admin, qui a sa propre barre latérale. */
export default function SiteChrome({ children }) {
  const path = usePathname();
  if (path && path.startsWith('/admin')) return null;
  return children;
}
