import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import { Suspense } from "react";
import CatalogPage from "@/components/shop/CatalogPage";

export const metadata: Metadata = pageMeta("/tienda/catalogo", "Catálogo · Fronti Collection", "Catálogo de la tienda oficial de FRONTI: Fronti Collection.");

export default function Catalogo() {
  return (
    <Suspense fallback={null}>
      <CatalogPage />
    </Suspense>
  );
}
