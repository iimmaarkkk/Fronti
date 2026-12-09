import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import Gallery from "@/components/Gallery";
import Panel from "@/components/museum/Panel";

export const metadata: Metadata = pageMeta('/galeria', 'Galería de fotos', 'Galería oficial de FRONTI: backstage, estudio y escenario del Lápiz Endiamantau. Fotos y archivo visual.');

export default function Galeria() {
  return (
    <Panel
      hall="galeria"
      eyebrow="Sala III · Archivo visual"
      title="Galería"
      lead="Backstage, estudio y escenario. Pasa el ratón para detener el collage y toca cualquier pieza para verla en grande."
      slides={[{ id: "collage", label: "Collage", node: <Gallery /> }]}
    />
  );
}
