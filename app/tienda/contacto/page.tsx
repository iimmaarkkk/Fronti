import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import { ContactPage } from "@/components/shop/Pages";

export const metadata: Metadata = pageMeta("/tienda/contacto", "Contacto · Fronti Collection", "Contacta con la tienda oficial de FRONTI, Fronti Collection.");

export default function Page() {
  return <ContactPage />;
}
