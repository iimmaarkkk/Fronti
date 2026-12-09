"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FREE_SHIP, cartApi, isSoon, money, selectProduct, useProducts } from "@/lib/shop";
import { stage } from "@/lib/stage";
import { flyToCart } from "@/lib/fx";
import ShopShell from "./ShopShell";
import { NotifyForm, ProductCard, SoonSheet, tap } from "./ShopBits";

const SIZE_GUIDE: [string, string, string][] = [
  ["S", "52", "70"],
  ["M", "55", "72"],
  ["L", "58", "74"],
  ["XL", "61", "76"],
  ["2XL", "64", "78"],
];

const label = "text-[0.7rem] font-bold uppercase tracking-[0.16em]";

/** Ficha de producto (referencia: ortezclothing.es): imagen grande con miniaturas, título sobrio, precio, tallas subrayadas y botón con borde. */
export default function ProductPage() {
  const { handle } = useParams<{ handle: string }>();
  const router = useRouter();
  const products = useProducts();
  const p = products.find((x) => x.handle === handle);
  const [vid, setVid] = useState("");
  const [qty, setQty] = useState(1);
  const [ok, setOk] = useState(false);
  const [view, setView] = useState(0);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!p) return;
    setVid(p.variants[0].id);
    setQty(1);
    setOk(false);
    setView(0);
    setAdded(false);
    selectProduct(p);
    document.querySelector("[data-shop-scroll]")?.scrollTo({ top: 0 });
  }, [p]);

  if (!p)
    return (
      <ShopShell>
        <div className="mx-auto grid min-h-[60dvh] max-w-xl place-items-center px-6 text-center">
          <div>
            <p className="text-2xl font-bold uppercase tracking-[0.1em]">Producto no encontrado</p>
            <p className="mt-2 text-black/60">Puede que ya no esté disponible.</p>
            <Link href="/tienda/catalogo" className="btn btn-solid mt-5">
              Volver a la tienda
            </Link>
          </div>
        </div>
      </ShopShell>
    );

  const v = p.variants.find((x) => x.id === vid) ?? p.variants[0];
  const blocked = p.age21 && !ok;
  const related = [...products.filter((x) => x.id !== p.id && x.category === p.category), ...products.filter((x) => x.id !== p.id && x.category !== p.category)].slice(0, 4);
  const isWear = p.kind === "tee" || p.kind === "hoodie";
  const soon = isSoon(p);

  const add = (go = false) => {
    if (blocked || soon) return;
    cartApi.add(p, v, qty);
    tap();
    flyToCart(document.querySelector("[data-pimg] svg, [data-pimg] img"));
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
    if (go) router.push("/tienda/caja");
    else setTimeout(() => stage.set({ cartOpen: true }), 850);
  };

  const views = [
    { label: "Frontal", cls: "", bg: "bg-[#f5f5f5]" },
    { label: "Detalle", cls: "scale-[2.2] origin-[50%_32%]", bg: "bg-[#efefef]" },
    { label: "Sobre oscuro", cls: "", bg: "bg-[#1a1a1a]" },
  ];

  return (
    <ShopShell>
      <div className="mx-auto w-full max-w-[1900px] px-0 pb-10 sm:px-7 lg:pt-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-14 xl:grid-cols-[minmax(0,1fr)_30rem]">
          {/* hoja de boceto */}
          <div className="min-w-0">
            <SoonSheet p={p} big className="relative aspect-[4/5] w-full sm:aspect-square lg:aspect-[5/4]" />
            <p className="mt-3 px-3 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-black/45 sm:px-0">Aún no hay foto: mientras llega, dibuja tu versión. Mantén pulsado para trazar.</p>
          </div>

          {/* información */}
          <motion.div className="min-w-0 px-4 sm:px-0 lg:sticky lg:top-24 lg:self-start" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}>
            <h1 className="text-[1.2rem] font-medium uppercase leading-snug tracking-[0.04em]">{p.title}</h1>
            <p className="mt-2 text-[0.95rem] font-medium">{soon ? <span className="uppercase tracking-[0.14em] text-black/45">Coming soon</span> : money(v.price, p.currency)}</p>
            <p className="mt-1 text-[0.72rem] text-black/50">{soon ? "Aún no está a la venta. Deja tu correo y te avisamos el día del lanzamiento." : `Envío calculado al pagar · gratis desde ${money(FREE_SHIP)}.`}</p>
            <p className="mt-5 text-[0.88rem] leading-relaxed text-black/70">{p.desc}</p>

            {p.variants.length > 1 && (
              <div className="mt-7">
                <p className={label}>Talla</p>
                <div role="radiogroup" aria-label="Talla" className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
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
                      className={`relative py-1.5 text-[0.85rem] font-medium uppercase transition-opacity ${x.id === vid ? "" : "opacity-45 hover:opacity-100"}`}
                    >
                      {x.title}
                      {x.id === vid && <motion.span layoutId="size-underline" className="absolute inset-x-0 bottom-0 h-[1.5px] bg-black" />}
                    </button>
                  ))}
                </div>
                {isWear && (
                  <details className="mt-3 text-[0.82rem] text-black/70">
                    <summary className="w-fit cursor-pointer select-none py-1 text-[0.68rem] font-bold uppercase tracking-[0.16em] underline underline-offset-4">Guía de tallas</summary>
                    <table className="mt-2 w-full text-left">
                      <thead className="text-[0.62rem] uppercase tracking-[0.16em] text-black/45">
                        <tr>
                          <th className="py-1">Talla</th>
                          <th>Pecho (cm)</th>
                          <th>Largo (cm)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {SIZE_GUIDE.map(([s, a, b]) => (
                          <tr key={s} className="border-t border-black/10">
                            <td className="py-1.5 font-medium">{s}</td>
                            <td>{a}</td>
                            <td>{b}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                )}
              </div>
            )}

            {p.age21 && (
              <label className="mt-6 flex cursor-pointer items-start gap-3 border border-black/15 p-3 text-[0.82rem] leading-snug text-black/75">
                <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-0.5 size-4 shrink-0" />
                Confirmo que tengo 21 años o más. Es un accesorio de marca para fumadores: no contiene tabaco.
              </label>
            )}

            {soon ? (
              <div className="mt-7">
                <NotifyForm source={`producto-${p.handle}`} />
                <button type="button" disabled className="mt-3 h-12 w-full cursor-not-allowed border border-black/20 text-[0.72rem] font-bold uppercase tracking-[0.18em] text-black/35">Próximamente</button>
              </div>
            ) : (
              <>
            <div className="mt-7 flex items-stretch gap-2">
              <span className="flex shrink-0 items-center border border-black/25">
                <button type="button" aria-label="Menos" onClick={() => setQty(Math.max(1, qty - 1))} className="grid size-12 place-items-center text-lg transition-opacity hover:opacity-50">
                  −
                </button>
                <span className="w-6 text-center text-[0.85rem] font-bold">{qty}</span>
                <button type="button" aria-label="Más" onClick={() => setQty(Math.min(9, qty + 1))} className="grid size-12 place-items-center text-lg transition-opacity hover:opacity-50">
                  +
                </button>
              </span>
              <button type="button" disabled={blocked} onClick={() => add(false)} className="h-12 flex-1 border border-black text-[0.72rem] font-bold uppercase tracking-[0.18em] transition-colors duration-300 hover:bg-black hover:text-[#fff] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-35">
                {added ? "✓ Añadido" : "Añadir a la cesta"}
              </button>
            </div>
            <button type="button" disabled={blocked} onClick={() => add(true)} className="mt-2 h-12 w-full bg-black text-[0.72rem] font-bold uppercase tracking-[0.18em] text-[#fff] transition-colors duration-300 hover:bg-white hover:text-black hover:outline hover:outline-1 hover:outline-black active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-35">
              Comprar ahora
            </button>

              </>
            )}

            <div className="mt-8 divide-y divide-black/10 border-y border-black/10">
              {[
                ["Detalles", p.desc],
                ["Envíos", "Enviamos a Puerto Rico y EE. UU. Estándar 3–5 días, Express 1–2 días o recogida en San Juan. Envío estándar gratis desde " + money(FREE_SHIP) + "."],
                ["Cuidados", "Lavar del revés a 30 °C, sin lejía y secar a la sombra para que el bordado dure más."],
              ].map(([t, d]) => (
                <details key={t} className="group">
                  <summary className="flex cursor-pointer select-none items-center justify-between py-3.5 text-[0.7rem] font-bold uppercase tracking-[0.16em]">
                    {t}
                    <span aria-hidden className="text-base font-normal transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="pb-4 text-[0.82rem] leading-relaxed text-black/65">{d}</p>
                </details>
              ))}
            </div>
          </motion.div>
        </div>

        <section className="mt-16 px-4 sm:px-0 md:mt-24">
          <h2 className="mb-5 text-[0.9rem] font-bold uppercase tracking-[0.18em]">También te puede gustar</h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-4">
            {related.map((r, i) => (
              <li key={r.id}>
                <ProductCard p={r} index={i} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* barra de compra fija en móvil */}
      {!soon && <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-black/10 bg-[#fff] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.72rem] font-bold uppercase tracking-[0.12em]">{p.title}</p>
          <p className="text-[0.8rem]">{money(v.price * qty, p.currency)}</p>
        </div>
        <button type="button" disabled={blocked} onClick={() => add(false)} className="h-11 shrink-0 bg-black px-7 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[#fff] disabled:opacity-40">
          {added ? "✓" : "Añadir"}
        </button>
      </div>}
    </ShopShell>
  );
}
