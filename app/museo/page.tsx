import type { Metadata } from "next";
import HomeHUD from "@/components/museum/HomeHUD";

export const metadata: Metadata = {
  title: "El museo de FRONTI",
  description: "El lobby del museo de FRONTI: cinco salas con su discografía, tour, galería, biografía y contacto, más la tienda oficial.",
  alternates: { canonical: "/" },
};

export default function Museo() {
  return <HomeHUD />;
}
