import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import { AboutPage } from "@/components/shop/Pages";

export const metadata: Metadata = pageMeta("/tienda/nosotros", "Sobre Fronti · Fronti Collection", "Qué es Fronti Collection, la tienda oficial de FRONTI.");

export default function Page() {
  return <AboutPage />;
}
