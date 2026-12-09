import type { Metadata } from "next";

export const SITE_URL = "https://frontiofficial.com";
export const SITE_NAME = "FRONTI";
export const TITLE_DEFAULT = "FRONTI — El Lápiz Endiamantau | Web oficial";
export const DESCRIPTION =
  "Web oficial de FRONTI, El Lápiz Endiamantau: discografía (EL DIAMOND FOREVER, IN GOD'S HANDS), tour, galería, biografía, contacto y tienda oficial. Entra al museo.";

export const KEYWORDS = [
  "FRONTI",
  "Fronti",
  "El Lápiz Endiamantau",
  "Fronti El Diamond Forever",
  "Fronti IN GOD'S HANDS",
  "Fronti discografía",
  "Fronti tour",
  "Fronti entradas",
  "Fronti canciones",
  "Fronti álbum",
  "Fronti trap",
  "Fronti Puerto Rico",
  "Fronti Caguas",
  "Fronti Ozuna Un Kiss",
  "Fronti merch",
];

/** Metadatos de una página: título, descripción única, canonical y tarjeta social. */
export function pageMeta(path: string, title: string, description: string, extra: Metadata = {}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, siteName: SITE_NAME, title: `${title} · FRONTI`, description, locale: "es_PR" },
    twitter: { card: "summary_large_image", title: `${title} · FRONTI`, description },
    ...extra,
  };
}

/** Páginas que no deben aparecer en Google (carrito, pedido confirmado…). */
export const NOINDEX: Metadata["robots"] = { index: false, follow: false };
