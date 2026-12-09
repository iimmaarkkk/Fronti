// Salas del museo: cada vitrina de la rotonda es una sección de la web.

export type Hall = {
  id: "discografia" | "tour" | "galeria" | "biografia" | "contacto" | "tienda";
  href: string;
  n: string;
  title: string;
  sub: string;
  /** posición en la rotonda (radianes, 0 = hacia la cámara inicial) */
  angle: number;
};

// Las 5 vitrinas forman un arco frente a la entrada: desde el vestíbulo se ven todas.
// Ángulo 0 = la puerta; π = el fondo de la rotonda. Orden de izquierda a derecha.
export const HALLS: Hall[] = [
  { id: "discografia", href: "/discografia", n: "I", title: "Discografía", sub: "La colección de álbumes", angle: Math.PI + 1.55 },
  { id: "tour", href: "/tour", n: "II", title: "Tour", sub: "Próximas fechas en vivo", angle: Math.PI + 1.12 },
  { id: "tienda", href: "/tienda", n: "III", title: "Tienda", sub: "Fronti Collection", angle: Math.PI + 0.68 },
  { id: "galeria", href: "/galeria", n: "IV", title: "Galería", sub: "Fotografía y video", angle: Math.PI - 0.2 },
  { id: "biografia", href: "/biografia", n: "V", title: "Biografía", sub: "El autor", angle: Math.PI - 0.6 },
  { id: "contacto", href: "/contacto", n: "VI", title: "Contacto", sub: "Booking y prensa", angle: Math.PI - 1.0 },
];

export const hallFor = (path: string) => HALLS.find((h) => path.startsWith(h.href)) ?? null;

export const neighbours = (id: Hall["id"]) => {
  const i = HALLS.findIndex((h) => h.id === id);
  return { prev: HALLS[(i + HALLS.length - 1) % HALLS.length], next: HALLS[(i + 1) % HALLS.length] };
};

export const ROOM_R = 11;
export const ROOM_H = 7.5;
export const VITRINE_R = 7.6;
/** fachada exterior (z) y hueco de la puerta en el muro de la rotonda */
export const FACADE_Z = ROOM_R + 3;
export const DOOR_W = 2.8;
export const DOOR_H = 4.2;
export const DOOR_GAP = DOOR_W / ROOM_R;
/** punto de vista del vestíbulo (home) */
export const LOBBY = { x: 0, y: 2.5, z: 9.2 };

/* ---- Plaza exterior: el museo (origen) y la tienda, lado a lado ---- */
export type Zone = "plaza" | "museo" | "tienda";
export const zoneFor = (path: string): Zone => (path.startsWith("/tienda") ? "tienda" : "museo");
/** centro de la tienda en X; su fachada está alineada con la del museo */
export const SHOP_X = 26;
export const SHOP_W = 16;
export const SHOP_D = 14;
export const SHOP_H = 5;
export const SHOP_OPEN = 10;
/** punto de vista de la plaza: f = 0 museo · 1 tienda */
export const PLAZA = { y: 3.2, dist: 31, mobileDist: 34 };
