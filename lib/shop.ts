"use client";

import { useEffect, useSyncExternalStore } from "react";

/* ---------------------------------------------------------------
   Fronti Collection
   · Catálogo local de ejemplo (sirve ya, sin backend).
   · Si se definen NEXT_PUBLIC_SHOPIFY_DOMAIN y NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN,
     el catálogo y el pago salen de Shopify (Storefront API); si no, funciona en modo demo.
---------------------------------------------------------------- */

import { CATEGORIES, COMING_SOON, LOCAL_PRODUCTS, isSoon, money, type Category, type Kind, type Product, type Variant } from "./catalog";

export { CATEGORIES, COMING_SOON, LOCAL_PRODUCTS, isSoon, money };
export type { Category, Kind, Product, Variant };

/* ---------- Shopify (Storefront API) ---------- */
const DOMAIN = process.env.NEXT_PUBLIC_SHOPIFY_DOMAIN;
const TOKEN = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN;
export const shopifyOn = Boolean(DOMAIN && TOKEN);
const API = "2025-01";

async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch(`https://${DOMAIN}/api/${API}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": TOKEN! },
    body: JSON.stringify({ query, variables }),
  });
  const j = (await r.json()) as { data?: T; errors?: { message: string }[] };
  if (!j.data) throw new Error(j.errors?.[0]?.message ?? "Shopify");
  return j.data;
}

type ShopifyProducts = {
  products: {
    nodes: {
      id: string;
      handle: string;
      title: string;
      description: string;
      productType: string;
      tags: string[];
      featuredImage: { url: string } | null;
      variants: { nodes: { id: string; title: string; price: { amount: string; currencyCode: string } }[] };
    }[];
  };
};

const KIND_BY_TYPE: [RegExp, Kind, Category][] = [
  [/hood/i, "hoodie", "Hoodies"],
  [/camis|tee|shirt/i, "tee", "Camisas"],
  [/gorra|cap/i, "cap", "Accesorios"],
  [/vinil|vinyl|music|m[uú]sica/i, "vinyl", "Música"],
  [/poster|p[oó]ster|arte|art/i, "poster", "Arte"],
  [/encend|lighter/i, "lighter", "Fumadores"],
  [/caja|box|cigar|papel/i, "box", "Fumadores"],
];

async function fetchShopify(): Promise<Product[]> {
  const d = await gql<ShopifyProducts>(
    `{ products(first: 50) { nodes { id handle title description productType tags featuredImage { url } variants(first: 20) { nodes { id title price { amount currencyCode } } } } } }`,
  );
  return d.products.nodes.map((p) => {
    const hit = KIND_BY_TYPE.find(([re]) => re.test(`${p.productType} ${p.title}`));
    const v = p.variants.nodes;
    return {
      id: p.id,
      handle: p.handle,
      title: p.title,
      kind: hit?.[1] ?? "tee",
      category: hit?.[2] ?? "Accesorios",
      price: Number(v[0]?.price.amount ?? 0),
      currency: v[0]?.price.currencyCode ?? "USD",
      desc: p.description,
      image: p.featuredImage?.url,
      badge: p.tags.find((t) => /^badge:/i.test(t))?.replace(/^badge:/i, ""),
      age21: p.tags.some((t) => /21|age/i.test(t)),
      variants: v.map((x) => ({ id: x.id, title: x.title === "Default Title" ? "Única" : x.title, price: Number(x.price.amount) })),
    };
  });
}

export type BuyerInfo = {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  country: string;
};

async function shopifyCheckout(lines: { id: string; qty: number }[], info: BuyerInfo, code: string | null, note: string): Promise<string> {
  const [first, ...rest] = info.name.trim().split(" ");
  const d = await gql<{ cartCreate: { cart: { checkoutUrl: string } | null; userErrors: { message: string }[] } }>(
    `mutation($input:CartInput!){ cartCreate(input:$input){ cart{ checkoutUrl } userErrors{ message } } }`,
    {
      input: {
        lines: lines.map((l) => ({ merchandiseId: l.id, quantity: l.qty })),
        discountCodes: code ? [code] : [],
        note,
        buyerIdentity: {
          email: info.email || undefined,
          phone: info.phone || undefined,
          countryCode: info.country === "US" ? "US" : "PR",
          deliveryAddressPreferences: info.address
            ? [{ deliveryAddress: { firstName: first, lastName: rest.join(" "), address1: info.address, city: info.city, province: info.state, zip: info.zip, country: info.country === "US" ? "US" : "PR", phone: info.phone } }]
            : [],
        },
      },
    },
  );
  const url = d.cartCreate.cart?.checkoutUrl;
  if (!url) throw new Error(d.cartCreate.userErrors[0]?.message ?? "No se pudo crear el carrito");
  return url;
}

/* ---------- Catálogo (store) ---------- */
let products: Product[] = LOCAL_PRODUCTS;
let loaded = false;
const psubs = new Set<() => void>();

export function useProducts() {
  useEffect(() => {
    if (loaded || !shopifyOn) return;
    loaded = true;
    fetchShopify()
      .then((p) => {
        if (p.length) {
          products = p;
          psubs.forEach((f) => f());
        }
      })
      .catch(() => {
        /* se queda el catálogo local */
      });
  }, []);
  return useSyncExternalStore(
    (f) => {
      psubs.add(f);
      return () => {
        psubs.delete(f);
      };
    },
    () => products,
    () => LOCAL_PRODUCTS,
  );
}

/* ---------- Carrito ---------- */
export type CartLine = { variantId: string; productId: string; title: string; variant: string; price: number; currency: string; qty: number; kind: Kind; color?: string; image?: string };
const KEY = "fronti-carrito";

let cart: CartLine[] = [];
let hydrated = false;
const csubs = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cart));
  } catch {
    /* sin almacenamiento */
  }
}
function emit() {
  persist();
  csubs.forEach((f) => f());
}

export const cartApi = {
  add(p: Product, v: Variant, qty = 1) {
    const i = cart.findIndex((l) => l.variantId === v.id);
    if (i >= 0) cart = cart.map((l, k) => (k === i ? { ...l, qty: l.qty + qty } : l));
    else cart = [...cart, { variantId: v.id, productId: p.id, title: p.title, variant: v.title, price: v.price, currency: p.currency, qty, kind: p.kind, color: p.color, image: p.image }];
    emit();
  },
  setQty(variantId: string, qty: number) {
    cart = qty <= 0 ? cart.filter((l) => l.variantId !== variantId) : cart.map((l) => (l.variantId === variantId ? { ...l, qty } : l));
    emit();
  },
  clear() {
    cart = [];
    emit();
  },
  async checkout(info: BuyerInfo): Promise<{ url?: string; demo: boolean }> {
    if (!shopifyOn) return { demo: true };
    const ck = checkoutState;
    const ship = SHIPPING.find((x) => x.id === ck.shipping)?.label ?? "";
    return { url: await shopifyCheckout(cart.map((l) => ({ id: l.variantId, qty: l.qty })), info, ck.code, `Envío: ${ship}`), demo: false };
  },
};

const EMPTY_CART: CartLine[] = [];
export const getCartCount = () => cart.reduce((n, l) => n + l.qty, 0);

export function useCart() {
  useEffect(() => {
    if (hydrated) return;
    hydrated = true;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        cart = JSON.parse(raw) as CartLine[];
        csubs.forEach((f) => f());
      }
    } catch {
      /* ignora */
    }
  }, []);
  const lines = useSyncExternalStore(
    (f) => {
      csubs.add(f);
      return () => {
        csubs.delete(f);
      };
    },
    () => cart,
    () => EMPTY_CART,
  );
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((n, l) => n + l.qty * l.price, 0);
  return { lines, count, total };
}

/* ---------- Estado de la tienda ---------- */
function makeStore<T>(initial: T) {
  let v = initial;
  const subs = new Set<() => void>();
  return {
    get: () => v,
    set(p: Partial<T> | T) {
      v = typeof p === "object" && p !== null && !Array.isArray(p) ? { ...v, ...p } : (p as T);
      subs.forEach((f) => f());
    },
    use: () =>
      useSyncExternalStore(
        (f) => {
          subs.add(f);
          return () => {
            subs.delete(f);
          };
        },
        () => v,
        () => initial,
      ),
  };
}

/** producto elegido (ficha y vitrina 3D) */
export const selectedStore = makeStore<{ id: string | null; kind: Kind | null; color?: string }>({ id: null, kind: null });
export const selectProduct = (p: Pick<Product, "id" | "kind" | "color"> | null) => selectedStore.set(p ? { id: p.id, kind: p.kind, color: p.color } : { id: null, kind: null });
export const useSelected = () => selectedStore.use().id;

/** categoría activa del catálogo (la cambia el menú de la tienda) */
export const catStore = makeStore<{ cat: "Todo" | Category }>({ cat: "Todo" });

/** petición de cambio de paso desde fuera del panel (menú de la tienda, botón de carrito) */
export const stepStore = makeStore<{ id: string; n: number; pending: boolean }>({ id: "entrada", n: 0, pending: false });
export const requestStep = (id: string) => stepStore.set({ id, n: stepStore.get().n + 1, pending: true });

export type Shipping = { id: "std" | "exp" | "pickup"; label: string; detail: string; price: number };
export const SHIPPING: Shipping[] = [
  { id: "std", label: "Estándar", detail: "3–5 días · Puerto Rico y EE. UU.", price: 6 },
  { id: "exp", label: "Express", detail: "1–2 días laborables", price: 15 },
  { id: "pickup", label: "Recoger en San Juan", detail: "Gratis · coordinamos contigo", price: 0 },
];
export const FREE_SHIP = 100;
export const CODES: Record<string, number> = { FRONTI10: 0.1, DIAMANTE15: 0.15 };

const EMPTY_INFO: BuyerInfo = { name: "", email: "", phone: "", address: "", city: "", state: "PR", zip: "", country: "PR" };
export const checkoutStore = makeStore<{ code: string | null; shipping: Shipping["id"]; info: BuyerInfo }>({ code: null, shipping: "std", info: EMPTY_INFO });
const checkoutState = new Proxy({} as { code: string | null; shipping: Shipping["id"]; info: BuyerInfo }, {
  get: (_, k) => checkoutStore.get()[k as "code" | "shipping" | "info"],
});

export function totals(lines: CartLine[], code: string | null, shipping: Shipping["id"]) {
  const subtotal = lines.reduce((n, l) => n + l.qty * l.price, 0);
  const pct = code ? (CODES[code] ?? 0) : 0;
  const discount = subtotal * pct;
  const after = subtotal - discount;
  const base = SHIPPING.find((x) => x.id === shipping)?.price ?? 0;
  const ship = lines.length === 0 ? 0 : shipping === "std" && after >= FREE_SHIP ? 0 : base;
  return { subtotal, pct, discount, ship, total: after + ship, missing: Math.max(0, FREE_SHIP - after) };
}

export type Order = { no: string; total: number; subtotal: number; discount: number; ship: number; email: string; name: string; lines: CartLine[]; shipping: string; info: BuyerInfo };
export const orderStore = makeStore<{ order: Order | null }>({ order: null });

/** Modo demostración: cierra el pedido sin cobrar. Con Shopify se redirige a su pago. */
export function placeDemoOrder(lines: CartLine[], info: BuyerInfo) {
  const ck = checkoutStore.get();
  const t = totals(lines, ck.code, ck.shipping);
  const order: Order = {
    no: `FR-${Math.floor(10000 + Math.random() * 89999)}`,
    total: t.total,
    subtotal: t.subtotal,
    discount: t.discount,
    ship: t.ship,
    info,
    email: info.email,
    name: info.name,
    lines,
    shipping: SHIPPING.find((x) => x.id === ck.shipping)?.label ?? "",
  };
  orderStore.set({ order });
  cartApi.clear();
  return order;
}
