import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

/**
 * Layout du site public (marketing + tunnel de vente).
 * Porte le chrome (Navbar/Footer) une seule fois pour toutes les pages publiques.
 * Les pages internes (/dispo, /admin, /login, /forbidden, /success) sont hors de
 * ce groupe et n'héritent donc pas du chrome.
 */
export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      {/* Skip to main content - Accessibilité clavier */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:rounded-lg"
      >
        Aller au contenu principal
      </a>
      <Navbar />
      <main id="main-content">{children}</main>
      <Footer />
    </>
  );
}
