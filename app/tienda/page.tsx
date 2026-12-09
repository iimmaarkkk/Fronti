import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import StoreHome from "@/components/shop/StoreHome";

export const metadata: Metadata = pageMeta("/tienda", "Tienda oficial · Fronti Collection", "Fronti Collection: la tienda oficial de FRONTI, El Lápiz Endiamantau.");

export default function Tienda() {
  return <StoreHome />;
}
