import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { SHOP_OPEN } from "@/lib/flags";

// Solo las páginas que deben salir en Google (sin carrito, pedido ni productos sueltos).
const ROUTES: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" }[] = [
  { path: "", priority: 1, changeFrequency: "weekly" },
  { path: "/discografia", priority: 0.9, changeFrequency: "weekly" },
  { path: "/biografia", priority: 0.8, changeFrequency: "monthly" },
  { path: "/tour", priority: 0.8, changeFrequency: "weekly" },
  { path: "/galeria", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contacto", priority: 0.6, changeFrequency: "monthly" },
  { path: "/tienda", priority: 0.7, changeFrequency: "weekly" },
  { path: "/tienda/catalogo", priority: 0.6, changeFrequency: "weekly" },
  { path: "/tienda/nosotros", priority: 0.4, changeFrequency: "monthly" },
  { path: "/tienda/faq", priority: 0.4, changeFrequency: "monthly" },
  { path: "/tienda/contacto", priority: 0.4, changeFrequency: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  // con la tienda precintada no se anuncia ninguna ruta /tienda
  return ROUTES.filter((r) => SHOP_OPEN || !r.path.startsWith("/tienda")).map((r) => ({ url: `${SITE_URL}${r.path}`, lastModified, changeFrequency: r.changeFrequency, priority: r.priority }));
}
