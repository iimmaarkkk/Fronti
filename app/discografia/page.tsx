import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import { Albums } from "@/components/DiamondMine";
import TopPerformance from "@/components/TopPerformance";
import Panel from "@/components/museum/Panel";
import { SeoDiscography } from "@/components/SeoText";

export const metadata: Metadata = pageMeta('/discografia', 'Discografía', "Discografía de FRONTI: EL DIAMOND FOREVER (2026), IN GOD'S HANDS (2026), El Viejo Yo, El Diamond y El Lápiz Endiamantau. Tracklists, previews y enlaces a Apple Music.");

export default function Discografia() {
  return (
    <>
    <Panel
      hall="discografia"
      eyebrow="Sala I · La mina"
      title="Discografía"
      lead="Cada álbum está atrapado en un cristal. Coge el lápiz endiamantau y pícalo: cuatro golpes y suelta el brillo."
      slides={[
        { id: "albumes", label: "Álbumes", node: <Albums /> },
        { id: "top", label: "Top performance", node: <TopPerformance /> },
      ]}
    />
    <SeoDiscography />
    </>
  );
}
