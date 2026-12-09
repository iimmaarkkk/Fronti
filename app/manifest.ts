import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FRONTI — El Lápiz Endiamantau",
    short_name: "FRONTI",
    description: "Web oficial de FRONTI: discografía, tour, galería, biografía y tienda.",
    start_url: "/",
    display: "standalone",
    background_color: "#02040a",
    theme_color: "#02040a",
    lang: "es",
    categories: ["music", "entertainment"],
    icons: [
      { src: "/icon.png", sizes: "any", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png", purpose: "any" },
    ],
  };
}
