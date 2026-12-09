import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import Thanks from "@/components/shop/Thanks";

export const metadata: Metadata = { title: "Pedido confirmado · Fronti Collection", robots: NOINDEX };

export default function Gracias() {
  return <Thanks />;
}
