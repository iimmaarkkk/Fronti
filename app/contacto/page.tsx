import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import ContactForm, { ContactDirect } from "@/components/ContactForm";
import Panel from "@/components/museum/Panel";

export const metadata: Metadata = pageMeta('/contacto', 'Contacto y management', 'Contacto de FRONTI: shows, prensa y colaboraciones. Escribe o habla directamente con su management, El Parce MGMT.');

export default function Contacto() {
  return (
    <Panel
      hall="contacto"
      eyebrow="Sala V · Contacto"
      title="Contacto"
      lead="Shows, prensa y colaboraciones: escríbenos o habla directamente con el management."
      slides={[
        { id: "escribir", label: "Escribir", node: <ContactForm /> },
        { id: "management", label: "Management", node: <ContactDirect /> },
      ]}
    />
  );
}
