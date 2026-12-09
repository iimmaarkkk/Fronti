import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import ProductPage from "@/components/shop/ProductPage";
import { LOCAL_PRODUCTS } from "@/lib/catalog";

export const metadata: Metadata = pageMeta("/tienda", "Producto · Fronti Collection", "Producto de la tienda oficial de FRONTI: Fronti Collection.", { robots: NOINDEX });

export function generateStaticParams() {
  return LOCAL_PRODUCTS.map((p) => ({ handle: p.handle }));
}

export default function Producto() {
  return <ProductPage />;
}
