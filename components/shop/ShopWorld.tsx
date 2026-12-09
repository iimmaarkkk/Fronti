"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Gem } from "@/components/Icons";
import { SoundToggle } from "@/components/Nav";
import { FREE_SHIP, cartApi, catStore, money, selectProduct, totals, checkoutStore, useCart, useProducts, type Product } from "@/lib/shop";
import { sound } from "@/lib/sound";
import { stage, useStage, type ShopStep } from "@/lib/stage";
import { CartButton } from "./CartDrawer";
import { SearchButton } from "./Search";
import { ProductImage, tap } from "./ShopBits";
import { flyToCart } from "@/lib/fx";

const ease = [0.22, 1, 0.36, 1] as const;

type Sector = { id: ShopStep; label: string; cats: string[]; blurb: string };
const SECTORS: Sector[] = [
  { id: "entrada", label: "Entrada", cats: [], blurb: "Bienvenido a la tienda del museo." },
  { id: "camisas", label: "Camisas", cats: ["Camisas"], blurb: "La percha de la izquierda." },
  { id: "hoodies", label: "Hoodies", cats: ["Hoodies"], blurb: "Hornacinas del fondo." },
  { id: "accesorios", label: "Accesorios", cats: ["Accesorios"], blurb: "Gorras, llaveros y bolsas." },
  { id: "musica", label: "Música y arte", cats: ["Música", "Arte"], blurb: "Vinilos, pósters y el lápiz." },
  { id: "fumadores", label: "Fumadores", cats: ["Fumadores"], blurb: "Accesorios de marca · solo +21." },
  { id: "caja", label: "Caja", cats: [], blurb: "Paga y llévatelo." },
];

/* ---------- barra superior ---------- */
function TopBar() {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-30 bg-linear-to-b from-black/75 to-transparent pb-8 pt-[max(0.5rem,env(safe-area-inset-top))]">
      <div className="pointer-events-auto mx-auto flex w-full max-w-[1500px] items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex items-center gap-1.5">
          <Link href="/" onClick={() => sound.click()} aria-label="Volver a la plaza" className="flex h-10 items-center gap-1.5 rounded-full border border-gold/30 bg-black/40 px-3 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-champagne transition-colors hover:border-gold sm:px-3.5">
            <span aria-hidden>←</span>
            <span className="hidden sm:inline">Plaza</span>
          </Link>
        </div>
        <div className="flex items-center gap-2 text-champagne">
          <Gem className="size-5 text-gold" />
          <span className="font-display text-base font-semibold uppercase tracking-[0.26em] sm:text-lg">Fronti</span>
          <span className="hidden border-l border-gold/30 pl-2 font-mono text-[0.55rem] uppercase tracking-[0.24em] text-gold sm:inline">Collection</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Link href="/tienda/catalogo" onClick={() => sound.click()} className="hidden h-10 items-center rounded-full border border-gold/30 bg-black/40 px-3.5 font-mono text-[0.6rem] uppercase tracking-[0.18em] text-champagne transition-colors hover:border-gold md:flex">
            Ver catálogo
          </Link>
          <SearchButton />
          <CartButton />
          <span className="hidden sm:block">
            <SoundToggle />
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------- carril de producto del sector ---------- */
function Rail({ items, onOpen }: { items: Product[]; onOpen: (p: Product) => void }) {
  return (
    <motion.ul initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.4, ease }} className="pointer-events-auto -mx-3 flex snap-x gap-2.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:mx-0 sm:justify-center sm:px-0">
      {items.map((p, i) => (
        <motion.li key={p.id} initial={{ opacity: 0, y: 24, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5, ease, delay: 0.08 * i }} className="w-[9.2rem] shrink-0 snap-start sm:w-44">
          <div className="relative overflow-hidden rounded-2xl border border-gold/30 bg-[#050b1e]/90 transition-colors hover:border-gold">
            <button type="button" onClick={() => onOpen(p)} className="block w-full text-left" aria-label={`Ver ${p.title}`}>
              <span className="grid h-24 place-items-center bg-[radial-gradient(ellipse_at_50%_40%,rgba(127,184,255,0.28),transparent_72%)] p-2 sm:h-28">
                <ProductImage p={p} className="max-h-full w-auto max-w-[80%]" />
              </span>
              <span className="block px-2.5 pb-2.5">
                <span className="block truncate font-body text-[0.7rem] font-bold uppercase tracking-[0.03em] text-white">{p.title}</span>
                <span className="block font-mono text-[0.7rem] text-gold">{money(p.price, p.currency)}</span>
              </span>
            </button>
            <button
              type="button"
              aria-label={p.variants.length > 1 || p.age21 ? `Elegir opciones de ${p.title}` : `Añadir ${p.title}`}
              onClick={(e) => {
                tap();
                if (p.variants.length > 1 || p.age21) onOpen(p);
                else {
                  cartApi.add(p, p.variants[0]);
                  flyToCart(e.currentTarget.closest("li")?.querySelector("svg,img"));
                }
              }}
              className="absolute right-1.5 top-1.5 grid size-9 place-items-center rounded-full bg-white text-lg font-semibold leading-none text-[#06124a] shadow-lg active:scale-90"
            >
              +
            </button>
          </div>
        </motion.li>
      ))}
      {items.length === 0 && <li className="pointer-events-auto rounded-2xl border border-gold/30 bg-[#050b1e]/90 px-4 py-3 text-sm text-ice/70">Aún no hay productos en este sector.</li>}
    </motion.ul>
  );
}

/* ---------- tarjetas de Entrada y Caja ---------- */
function InfoCard({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.4, ease }} className="pointer-events-auto mx-auto w-full max-w-xl rounded-3xl border border-gold/30 bg-[#050b1e]/92 p-4 sm:p-6">
      {children}
    </motion.div>
  );
}

function Entrada({ go }: { go: (id: ShopStep) => void }) {
  return (
    <InfoCard>
      <p className="eyebrow !text-[0.58rem]">Souvenir Shop · Museo Fronti</p>
      <h1 className="mt-1 font-display text-[clamp(1.6rem,6vw,2.6rem)] font-semibold uppercase leading-tight tracking-[0.05em] text-champagne">Fronti Collection</h1>
      <p className="mt-2 text-sm leading-relaxed text-ice/75 sm:text-base">
        Recorre la tienda por sectores: la cámara te lleva a cada zona y desde allí eliges, pruebas en 3D y pasas por caja. Envío gratis desde {money(FREE_SHIP)} · código <span className="font-semibold text-white">FRONTI10</span> = −10 %.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button type="button" onClick={() => go("camisas")} className="btn btn-solid min-h-12 sm:min-w-[13rem]">
          Empezar el recorrido →
        </button>
        <Link href="/tienda/catalogo" onClick={() => sound.click()} className="btn btn-ghost min-h-12 sm:min-w-[11rem]">
          Ver el catálogo
        </Link>
      </div>
    </InfoCard>
  );
}

function Caja() {
  const router = useRouter();
  const { lines, count } = useCart();
  const ck = checkoutStore.use();
  const t = totals(lines, ck.code, ck.shipping);
  const after = t.subtotal - t.discount;
  return (
    <InfoCard>
      <p className="eyebrow !text-[0.58rem]">Caja · pago seguro</p>
      {lines.length === 0 ? (
        <>
          <h2 className="mt-1 font-display text-xl font-semibold uppercase tracking-[0.08em] text-champagne">Tu carrito está vacío</h2>
          <p className="mt-1 text-sm text-ice/70">Pasa por los sectores y añade lo que te guste.</p>
        </>
      ) : (
        <>
          <h2 className="mt-1 font-display text-xl font-semibold uppercase tracking-[0.08em] text-champagne">
            {count} artículo{count === 1 ? "" : "s"} · <span className="text-gold">{money(t.subtotal)}</span>
          </h2>
          <ul className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {lines.map((l) => (
              <li key={l.variantId} className="relative grid size-14 shrink-0 place-items-center rounded-xl border border-gold/25 bg-black/30 p-1.5">
                <ProductImage p={l} className="max-h-full w-auto max-w-full" />
                <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ice/85 font-mono text-[0.58rem] font-semibold text-[#041026]">{l.qty}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ice/60">{after >= FREE_SHIP ? "✓ Tienes envío gratis" : `Te faltan ${money(FREE_SHIP - after)} para el envío gratis`}</p>
        </>
      )}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled={lines.length === 0}
          onClick={() => {
            tap();
            router.push("/tienda/caja");
          }}
          className="btn btn-solid min-h-12 disabled:opacity-40 sm:min-w-[14rem]"
        >
          Pasar por caja →
        </button>
        <button type="button" onClick={() => stage.set({ cartOpen: true })} className="btn btn-ghost min-h-12 sm:min-w-[11rem]">
          Ver carrito
        </button>
      </div>
    </InfoCard>
  );
}

/* ---------- hoja de producto (el producto gira en 3D sobre el mostrador) ---------- */
function Sheet({ p, onClose }: { p: Product; onClose: () => void }) {
  const router = useRouter();
  const [vid, setVid] = useState(p.variants[0].id);
  const [qty, setQty] = useState(1);
  const [ok, setOk] = useState(false);
  const [added, setAdded] = useState(false);
  useEffect(() => {
    setVid(p.variants[0].id);
    setQty(1);
    setOk(false);
    setAdded(false);
  }, [p]);
  const v = p.variants.find((x) => x.id === vid) ?? p.variants[0];
  const blocked = p.age21 && !ok;

  return (
    <motion.aside
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 40 }}
      transition={{ duration: 0.4, ease }}
      role="dialog"
      aria-label={p.title}
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-40 max-h-[62dvh] overflow-y-auto overscroll-contain rounded-t-3xl border-t border-gold/35 bg-[#040919]/96 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-24 sm:max-h-none sm:w-[26rem] sm:rounded-3xl sm:border sm:px-6 sm:pb-6 sm:pt-5"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="mx-auto h-1 w-10 rounded-full bg-gold/50 sm:hidden" />
        <button type="button" onClick={onClose} aria-label="Cerrar" className="absolute right-3 top-2 grid size-10 place-items-center rounded-full border border-gold/30 text-champagne hover:border-gold sm:right-4 sm:top-4">
          ✕
        </button>
      </div>
      <div className="flex items-center gap-3 pr-10">
        <span data-fly className="grid size-16 shrink-0 place-items-center rounded-2xl border border-gold/25 bg-black/30 p-2">
          <ProductImage p={p} className="max-h-full w-auto max-w-full" />
        </span>
        <div className="min-w-0">
          <p className="eyebrow !text-[0.55rem]">{p.category}</p>
          <p className="font-display text-xl text-gold">{money(v.price, p.currency)}</p>
        </div>
      </div>
      <h2 className="mt-2 pr-10 font-display text-xl font-semibold uppercase leading-tight tracking-[0.04em] text-champagne sm:text-2xl">{p.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-ice/75">{p.desc}</p>

      {p.variants.length > 1 && (
        <div role="radiogroup" aria-label="Talla" className="mt-3 flex flex-wrap gap-1.5">
          {p.variants.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={x.id === vid}
              onClick={() => {
                tap();
                setVid(x.id);
              }}
              className={`grid h-10 min-w-11 place-items-center rounded-full border px-3 font-mono text-[0.66rem] uppercase tracking-[0.1em] ${x.id === vid ? "border-gold bg-gold text-[#041026]" : "border-ice/25 text-ice/85 hover:border-gold"}`}
            >
              {x.title}
            </button>
          ))}
        </div>
      )}

      {p.age21 && (
        <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-xs leading-snug text-ice/80">
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#7fb8ff]" />
          Confirmo que tengo 21 años o más. Accesorio de marca: no contiene tabaco.
        </label>
      )}

      <div className="mt-4 flex items-stretch gap-2">
        <span className="flex shrink-0 items-center rounded-full border border-ice/25">
          <button type="button" aria-label="Menos" onClick={() => setQty(Math.max(1, qty - 1))} className="grid size-11 place-items-center text-lg text-ice/80">
            −
          </button>
          <span className="w-6 text-center font-mono text-sm text-champagne">{qty}</span>
          <button type="button" aria-label="Más" onClick={() => setQty(Math.min(9, qty + 1))} className="grid size-11 place-items-center text-lg text-ice/80">
            +
          </button>
        </span>
        <button
          type="button"
          disabled={blocked}
          onClick={() => {
            cartApi.add(p, v, qty);
            tap();
            flyToCart(document.querySelector("[data-fly] svg, [data-fly] img"));
            setAdded(true);
            setTimeout(() => setAdded(false), 1400);
          }}
          className="btn btn-solid min-h-11 flex-1 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {added ? "✓ Añadido" : "Añadir al carrito"}
        </button>
      </div>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={blocked}
          onClick={() => {
            cartApi.add(p, v, qty);
            tap();
            router.push("/tienda/caja");
          }}
          className="btn btn-ghost min-h-11 flex-1 px-3! disabled:opacity-40"
        >
          Comprar ahora
        </button>
        <Link href={`/tienda/${p.handle}`} onClick={tap} className="btn btn-ghost min-h-11 flex-1 px-3!">
          Ficha completa
        </Link>
      </div>
    </motion.aside>
  );
}

/* ---------- la tienda inmersiva ---------- */
export default function ShopWorld() {
  const phase = useStage((s) => s.phase);
  const step = useStage((s) => s.shopStep);
  const products = useProducts();
  const [open, setOpen] = useState<Product | null>(null);
  const rail = useRef<HTMLDivElement>(null);

  const idx = Math.max(0, SECTORS.findIndex((s) => s.id === step || (step === "producto" && s.id === lastSector.current)));
  const sector = SECTORS[idx];

  const go = useCallback((id: ShopStep) => {
    tap();
    setOpen(null);
    lastSector.current = id;
    stage.set({ shopStep: id });
  }, []);

  const step$ = useCallback(
    (d: number) => {
      const i = (idx + d + SECTORS.length) % SECTORS.length;
      go(SECTORS[i].id);
    },
    [idx, go],
  );

  const items = useMemo(() => products.filter((p) => sector.cats.includes(p.category)), [products, sector]);

  const openProduct = (p: Product) => {
    selectProduct(p);
    setOpen(p);
    stage.set({ shopStep: "producto" });
  };
  const closeProduct = () => {
    setOpen(null);
    stage.set({ shopStep: lastSector.current });
  };

  // la tienda siempre dibuja el 3D; al salir se resetea el recorrido
  useEffect(() => {
    if (phase !== "site") return;
    stage.set({ covered: false, shopStep: "entrada" });
    lastSector.current = "entrada";
    catStore.set({ cat: "Todo" });
    return () => stage.set({ shopStep: "entrada" });
  }, [phase]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t?.matches?.("input,textarea,select")) return;
      if (e.key === "Escape" && open) closeProduct();
      if (open) return;
      if (e.key === "ArrowRight") step$(1);
      if (e.key === "ArrowLeft") step$(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  // el chip activo se mantiene a la vista
  useEffect(() => {
    rail.current?.querySelector<HTMLElement>('[aria-current="step"]')?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [idx]);

  if (phase !== "site") return null;

  return (
    <>
      <TopBar />

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col gap-2.5 bg-linear-to-t from-black/80 via-black/40 to-transparent px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-16 sm:px-6">
        <AnimatePresence mode="wait" initial={false}>
          {!open && (
            <div key={sector.id} className="pointer-events-none">
              {sector.id === "entrada" && <Entrada go={go} />}
              {sector.id === "caja" && <Caja />}
              {sector.cats.length > 0 && (
                <>
                  <p className="pointer-events-none mb-1.5 text-center font-mono text-[0.58rem] uppercase tracking-[0.2em] text-ice/80 sm:mb-2">{sector.blurb}</p>
                  <Rail items={items} onOpen={openProduct} />
                </>
              )}
            </div>
          )}
        </AnimatePresence>

        {/* selector de sectores */}
        <nav aria-label="Sectores de la tienda" className="pointer-events-auto mx-auto flex w-full max-w-4xl items-center gap-1.5">
          <button type="button" aria-label="Sector anterior" onClick={() => step$(-1)} className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/30 bg-black/50 text-champagne hover:border-gold">
            ‹
          </button>
          <div ref={rail} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {SECTORS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(s.id)}
                aria-current={i === idx ? "step" : undefined}
                className={`shrink-0 rounded-full border px-4 py-3 font-mono text-[0.6rem] uppercase tracking-[0.16em] transition-colors ${i === idx ? "border-gold bg-gold text-[#041026]" : "border-gold/30 bg-black/50 text-champagne/85 hover:border-gold"}`}
              >
                <span className="mr-1.5 opacity-60">{i + 1}</span>
                {s.label}
              </button>
            ))}
          </div>
          <button type="button" aria-label="Sector siguiente" onClick={() => step$(1)} className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/30 bg-black/50 text-champagne hover:border-gold">
            ›
          </button>
        </nav>
      </div>

      <AnimatePresence>{open && <Sheet key={open.id} p={open} onClose={closeProduct} />}</AnimatePresence>
    </>
  );
}

const lastSector: { current: ShopStep } = { current: "entrada" };
