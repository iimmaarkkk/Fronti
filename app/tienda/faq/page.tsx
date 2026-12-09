import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import { FaqPage } from "@/components/shop/Pages";

export const metadata: Metadata = pageMeta("/tienda/faq", "Preguntas frecuentes · Fronti Collection", "Preguntas frecuentes sobre pedidos, envíos y devoluciones de Fronti Collection.");

export default function Page() {
  return <FaqPage />;
}
