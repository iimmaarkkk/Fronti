import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import Panel from "@/components/museum/Panel";
import { BioMain, BioSocials, BioTimeline } from "@/components/BioTimeline";

export const metadata: Metadata = pageMeta('/biografia', 'Biografía', 'Biografía de FRONTI, El Lápiz Endiamantau: rapero, cantante y compositor de Caguas, Puerto Rico. Trayectoria, lanzamientos y redes oficiales.');

export default function Biografia() {
  return (
    <Panel
      hall="biografia"
      eyebrow="Sala IV · El autor"
      title="Biografía"
      lead="La historia detrás del diamante: de dónde viene, qué ha soltado y dónde seguirlo."
      slides={[
        { id: "bio", label: "Biografía", node: <BioMain /> },
        { id: "trayectoria", label: "Trayectoria", node: <BioTimeline /> },
        { id: "redes", label: "Redes", node: <BioSocials /> },
      ]}
    />
  );
}
