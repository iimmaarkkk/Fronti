import type { Metadata } from "next";
import { pageMeta, NOINDEX } from "@/lib/seo";
import { TourBoth, TourProvider, TourRadar, TourTicket } from "@/components/TourExperience";
import Panel from "@/components/museum/Panel";

export const metadata: Metadata = pageMeta('/tour', 'Tour y entradas', 'Tour de FRONTI: elige tu ciudad, pide el show donde vives y saca tu entrada. Fechas y conciertos del Lápiz Endiamantau.');

export default function Tour() {
  return (
    <TourProvider>
      <Panel
        hall="tour"
        eyebrow="Sala II · Exhibición itinerante"
        title="Tour"
        lead="Las fechas se están cerrando. Dinos dónde lo quieres: elige tu ciudad, saca tu entrada y compártela."
        slides={[
          { id: "tour", label: "Tour", when: "wide", node: <TourBoth /> },
          { id: "radar", label: "Globo", when: "narrow", node: <TourRadar /> },
          { id: "ticket", label: "Entrada", when: "narrow", node: <TourTicket /> },
        ]}
      />
    </TourProvider>
  );
}
