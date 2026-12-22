import type { Metadata, Viewport } from "next";
import { Inter, Comic_Neue, Dancing_Script } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { CartProvider } from "@/context/cart-context";
import { Toaster } from "sonner";
import { StructuredData } from "@/components/json-ld";

const inter = Inter({ 
  subsets: ["latin"], 
  variable: "--font-inter",
  display: 'swap', // Optimisation: chargement asynchrone des polices
  preload: true,
});

const comicNeue = Comic_Neue({
  subsets: ["latin"],
  variable: "--font-hand",
  weight: ["400", "700"],
  display: 'swap',
  preload: true,
});

const dancingScript = Dancing_Script({
  subsets: ["latin"],
  variable: "--font-script",
  weight: ["400", "700"],
  display: 'swap',
  preload: true,
});

export const viewport: Viewport = {
  themeColor: "#3B82F6",
  width: "device-width",
  initialScale: 1,
  viewportFit: 'cover', // Pour les appareils avec encoche
};

export const metadata: Metadata = {
  metadataBase: new URL('https://sab-fit.com'),
  title: "Sab-Fit | Coaching Fitness & Massage Var (83) - Domicile",
  description: "Coaching sportif personnalisé et massages bien-être à domicile dans le Var (83). Sab-Fit : programmes fitness sur mesure, madérothérapie, récupération sportive.",
  keywords: ["coaching sportif var", "massage bien-être 83", "coach fitness domicile", "madérothérapie var", "préparation physique", "récupération sportive", "massage drainant", "bien-être toulon"],
  authors: [{ name: "Sabrina" }],
  creator: "Sabrina",
  publisher: "Sab-Fit",
  manifest: "/manifest.json",
  icons: {
    icon: "/logo.svg",
    apple: "/logo.svg",
    shortcut: "/logo.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Sab-Fit",
    startupImage: "/img/sabrina/sab.webp",
  },
  formatDetection: {
    telephone: true,
    email: true,
    address: true,
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "https://sab-fit.com",
    title: "Sab-Fit Coaching & Massage | Bien-être dans le Var",
    description: "Coaching sportif et massages bien-être pour harmoniser corps et esprit.",
    siteName: "Sab-Fit Coaching & Massage",
    images: [
      {
        url: "/img/sabrina/sab.webp",
        width: 1200,
        height: 1500,
        alt: "Sab-Fit Coaching & Massage bien-être dans le Var",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sab-Fit | Coaching Fitness & Massage Var (83)",
    description: "Coaching sportif personnalisé et massages bien-être à domicile dans le Var (83).",
    images: ["/img/sabrina/sab.webp"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://sab-fit.com',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="scroll-smooth">
      <head>
        {/* Thème clair/sombre appliqué avant le premier rendu (évite le flash) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('sab-theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`,
          }}
        />
        <StructuredData />
        {/* Preconnect pour les ressources externes - optimisation mobile */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://api.stripe.com" />
        <link rel="dns-prefetch" href="https://js.stripe.com" />
      </head>
      <body 
        suppressHydrationWarning={true} 
        className={`${inter.variable} ${comicNeue.variable} ${dancingScript.variable} font-sans antialiased paper-texture text-stone-900`}
      >
        <CartProvider>
          {children}
          <AppShell />
          <Toaster position="top-center" />
        </CartProvider>
      </body>
    </html>
  );
}
