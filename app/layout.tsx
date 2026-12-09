import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import World from "@/components/museum/WorldLoader";
import StageUI from "@/components/museum/StageUI";
import ShopPeek from "@/components/museum/ShopPeek";
import MuseumMap from "@/components/museum/MuseumMap";
import Nav from "@/components/Nav";
import GlobalCursor from "@/components/GlobalCursor";
import Guide from "@/components/museum/Guide";
import CartDrawer from "@/components/shop/CartDrawer";
import FxLayer from "@/components/FxLayer";
import Translator from "@/components/Translator";
import RouteDiamond from "@/components/RouteDiamond";
import JsonLd from "@/components/JsonLd";
import { ALBUMS, SOCIALS, CONTACT, art } from "@/lib/data";
import { DESCRIPTION, KEYWORDS, SITE_NAME, SITE_URL, TITLE_DEFAULT } from "@/lib/seo";

// Bodoni Moda (didona de alto contraste, la letra de las joyerías) para títulos y placas, Cormorant en cursiva para acentos, Jost para texto
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap" });
const cinzel = Bodoni_Moda({ subsets: ["latin"], variable: "--font-cinzel", display: "swap", style: ["normal", "italic"] });
const jost = Jost({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-jost", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE_DEFAULT, template: "%s · FRONTI" },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: KEYWORDS,
  authors: [{ name: "FRONTI", url: SITE_URL }],
  creator: "FRONTI",
  publisher: "FRONTI",
  category: "music",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: TITLE_DEFAULT,
    description: DESCRIPTION,
    locale: "es_PR",
  },
  twitter: { card: "summary_large_image", title: TITLE_DEFAULT, description: DESCRIPTION },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  formatDetection: { telephone: false, email: false, address: false },
};

// Datos estructurados: sitio web + artista musical con su discografía (todo sale de lib/data.ts).
const sameAs = SOCIALS.filter((s) => s.name === "instagram" || s.name === "applemusic").map((s) => s.href);
const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    alternateName: "FRONTI — El Lápiz Endiamantau",
    inLanguage: "es",
    description: DESCRIPTION,
    publisher: { "@id": `${SITE_URL}/#artist` },
  },
  {
    "@context": "https://schema.org",
    "@type": "MusicGroup",
    "@id": `${SITE_URL}/#artist`,
    name: SITE_NAME,
    alternateName: "El Lápiz Endiamantau",
    url: SITE_URL,
    image: `${SITE_URL}/fronti-bio.png`,
    genre: ["Trap", "Urbano"],
    sameAs,
    contactPoint: [{ "@type": "ContactPoint", contactType: "management", email: CONTACT.management, availableLanguage: ["es", "en"] }],
    album: ALBUMS.map((a) => ({
      "@type": "MusicAlbum",
      name: a.title,
      url: a.apple,
      datePublished: a.date,
      numTracks: a.tracks.length,
      image: art(a.cover, 600),
      albumReleaseType: a.kind === "EP" ? "https://schema.org/EPRelease" : "https://schema.org/AlbumRelease",
      byArtist: { "@id": `${SITE_URL}/#artist` },
    })),
  },
];

export const viewport: Viewport = {
  themeColor: "#02040a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${cinzel.variable} ${cormorant.variable} ${jost.variable}`}>
      <head>
        {/* conexiones tempranas: portadas de Apple Music y previews de audio */}
        <link rel="preconnect" href="https://is1-ssl.mzstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://audio-ssl.itunes.apple.com" />
        <JsonLd data={jsonLd} />
      </head>
      <body>
        <World />
        <Nav />
        <main>{children}</main>
        <StageUI />
        <ShopPeek />
        <MuseumMap />
        <Guide />
        <CartDrawer />
        <FxLayer />
        <Translator />
        <RouteDiamond />
        <GlobalCursor />
        <div className="vignette" />
      </body>
    </html>
  );
}
