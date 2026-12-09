// Catálogo local de ejemplo (sin 'use client': se puede usar en el servidor, p. ej. generateStaticParams).

export type Kind = "tee" | "hoodie" | "cap" | "vinyl" | "poster" | "box" | "lighter" | "papers" | "key" | "pencil" | "tote";
export type Category = "Camisas" | "Hoodies" | "Accesorios" | "Música" | "Arte" | "Fumadores";

export type Variant = { id: string; title: string; price: number };
export type Product = {
  id: string;
  handle: string;
  title: string;
  kind: Kind;
  category: Category;
  price: number;
  currency: string;
  desc: string;
  color?: string;
  image?: string;
  variants: Variant[];
  badge?: string;
  /** producto para mayores de edad (confirmación en la ficha) */
  age21?: boolean;
};

const sizes = (id: string, price: number, list = ["S", "M", "L", "XL", "2XL"]): Variant[] => list.map((s) => ({ id: `${id}-${s}`, title: s, price }));
const one = (id: string, price: number): Variant[] => [{ id: `${id}-u`, title: "Única", price }];

export const LOCAL_PRODUCTS: Product[] = [
  { id: "tee-black", handle: "camisa-endiamantau", title: "Camisa Endiamantau", kind: "tee", category: "Camisas", price: 35, currency: "USD", color: "#0a0f1f", badge: "Nuevo", desc: "Algodón pesado, corte oversize. Diamante en el pecho y “El Lápiz Endiamantau” en la espalda.", variants: sizes("tee-black", 35) },
  { id: "tee-white", handle: "camisa-sala-1", title: "Camisa Sala I", kind: "tee", category: "Camisas", price: 35, currency: "USD", color: "#e8eef8", desc: "Edición blanca inspirada en la Sala I del museo. Estampado a pecho.", variants: sizes("tee-white", 35) },
  { id: "hoodie-black", handle: "hoodie-diamond-forever", title: "Hoodie Diamond Forever", kind: "hoodie", category: "Hoodies", price: 75, currency: "USD", color: "#0a0f1f", badge: "Nuevo", desc: "Hoodie de felpa pesada con diamante bordado. Capucha doble y bolsillo canguro.", variants: sizes("hoodie-black", 75) },
  { id: "cap-gem", handle: "gorra-gem", title: "Gorra Gem", kind: "cap", category: "Accesorios", price: 30, currency: "USD", color: "#0a0f1f", desc: "Gorra de seis paneles con el diamante bordado en azul hielo. Talla ajustable.", variants: one("cap-gem", 30) },
  { id: "vinyl-diamond", handle: "vinilo-el-diamond", title: "Vinilo El Diamond", kind: "vinyl", category: "Música", price: 45, currency: "USD", badge: "Edición limitada", desc: "El Diamond en vinilo negro de 180 g con funda y póster. Tirada numerada.", variants: one("vinyl-diamond", 45) },
  { id: "poster-s1", handle: "poster-sala-i", title: "Póster Sala I", kind: "poster", category: "Arte", price: 20, currency: "USD", desc: "Lámina 50 × 70 cm con el diamante y la placa de la Sala I. Papel mate 200 g.", variants: one("poster-s1", 20) },
  { id: "pencil", handle: "lapiz-endiamantau", title: "Lápiz Endiamantau", kind: "pencil", category: "Arte", price: 40, currency: "USD", badge: "Coleccionista", desc: "El lápiz de la vitrina, en edición coleccionista: cuerpo azul noche y punta de diamante.", variants: one("pencil", 40) },
  { id: "key", handle: "llavero-diamante", title: "Llavero Diamante", kind: "key", category: "Accesorios", price: 15, currency: "USD", desc: "Llavero metálico con el diamante a relieve.", variants: one("key", 15) },
  { id: "tote", handle: "tote-museo", title: "Tote Museo", kind: "tote", category: "Accesorios", price: 22, currency: "USD", desc: "Bolsa de tela de algodón con la placa “Museo Fronti”.", variants: one("tote", 22) },
  { id: "box", handle: "caja-museo", title: "Caja Museo", kind: "box", category: "Fumadores", price: 55, currency: "USD", badge: "Solo +21", age21: true, desc: "Caja de colección con tapa de cristal azul. Se vende vacía: accesorio de marca, sin tabaco.", variants: one("box", 55) },
  { id: "lighter", handle: "encendedor-chrome", title: "Encendedor Chrome", kind: "lighter", category: "Fumadores", price: 25, currency: "USD", age21: true, desc: "Encendedor recargable acabado cromo con el diamante grabado. Solo mayores de 21.", variants: one("lighter", 25) },
  { id: "papers", handle: "papelillos-fronti", title: "Papelillos Fronti", kind: "papers", category: "Fumadores", price: 8, currency: "USD", age21: true, desc: "Librito de papelillos king size con el diseño del museo. Solo mayores de 21.", variants: one("papers", 8) },
];

/** Mientras sea true, todos los productos se muestran difuminados como "Coming soon" y no se pueden comprar. */
export const COMING_SOON = true;
export const isSoon = (_p?: unknown) => COMING_SOON;

export const CATEGORIES: ("Todo" | Category)[] = ["Todo", "Camisas", "Hoodies", "Accesorios", "Música", "Arte", "Fumadores"];

export const money = (n: number, cur = "USD") =>
  new Intl.NumberFormat("es-PR", { style: "currency", currency: cur, minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);

