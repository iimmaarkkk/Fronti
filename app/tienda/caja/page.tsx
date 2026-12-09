import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import Checkout from "@/components/shop/Checkout";

export const metadata: Metadata = { title: "Caja · Fronti Collection", robots: NOINDEX };

export default function Caja() {
  return <Checkout />;
}
