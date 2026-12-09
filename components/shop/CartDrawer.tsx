"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Portal from "@/components/Portal";
import { stage, useStage } from "@/lib/stage";
import { FREE_SHIP, cartApi, checkoutStore, isSoon, money, totals, useCart, useProducts } from "@/lib/shop";
import { ProductImage, tap } from "./ShopBits";

export function CartIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 7h13l-1.4 8.2a2 2 0 0 1-2 1.6H9.3a2 2 0 0 1-2-1.6L5.6 4H3" />
      <circle cx="9.5" cy="20" r="1.1" />
      <circle cx="16.5" cy="20" r="1.1" />
    </svg>
  );
}

/** Botón del carrito para la barra superior (abre el cajón desde cualquier lugar). */
export function CartButton() {
  const { count } = useCart();
  const badge = useRef<HTMLSpanElement>(null);
  const prev = useRef(count);
  useEffect(() => {
    if (count > prev.current) badge.current?.animate([{ transform: "scale(1)" }, { transform: "scale(1.6)" }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" });
    prev.current = count;
  }, [count]);
  return (
    <button
      type="button"
      aria-label={`Carrito (${count})`}
      data-guide="cart"
      onClick={() => {
        tap();
        stage.set({ cartOpen: true });
      }}
      className="relative grid size-10 place-items-center text-inherit transition-opacity hover:opacity-60"
    >
      <CartIcon className="size-5" />
      {count > 0 && <span ref={badge} className="pointer-events-none absolute right-0.5 top-0.5 text-[0.62rem] font-bold leading-none">{count}</span>}
    </button>
  );
}

/** Cajón del carrito estilo Shopify: líneas, envío gratis, sugerencias y "Finalizar compra". */
export default function CartDrawer() {
  const router = useRouter();
  const open = useStage((s) => s.cartOpen);
  const { lines, count } = useCart();
  const ck = checkoutStore.use();
  const products = useProducts();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && stage.set({ cartOpen: false });
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  const t = totals(lines, ck.code, ck.shipping);
  const after = t.subtotal - t.discount;
  const close = () => stage.set({ cartOpen: false });
  const upsell = products.filter((p) => !isSoon(p) && !lines.some((l) => l.productId === p.id) && !p.age21 && p.variants.length === 1).slice(0, 3);

  if (!mounted) return null;
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[90]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <button type="button" aria-label="Cerrar carrito" className="absolute inset-0 bg-black/40" onClick={close} />
            <motion.aside
              role="dialog"
              aria-label="Carrito"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 right-0 flex w-[min(100vw,27rem)] flex-col border-l border-gold/25 shop-light bg-[#ececec] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-gold/15 px-4 py-3">
                <h2 className="font-display text-lg font-semibold uppercase tracking-[0.14em] text-champagne">
                  Carrito <span className="font-mono text-xs text-gold">({count})</span>
                </h2>
                <button type="button" onClick={close} aria-label="Cerrar" className="grid size-10 place-items-center rounded-full border border-gold/30 text-champagne hover:border-gold">
                  ✕
                </button>
              </div>

              {lines.length === 0 ? (
                <div className="grid flex-1 place-items-center px-6 text-center">
                  <div>
                    <CartIcon className="mx-auto size-12 text-gold/60" />
                    <p className="mt-3 font-display text-lg uppercase tracking-[0.1em] text-champagne">Tu carrito está vacío</p>
                    <p className="mt-1 text-sm text-ice/65">Pásate por la colección y llévate algo del museo.</p>
                    <button
                      type="button"
                      onClick={() => {
                        tap();
                        close();
                        router.push("/tienda");
                      }}
                      className="btn btn-solid mt-4 min-h-12"
                    >
                      Ver la colección
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="shrink-0 border-b border-gold/10 px-4 py-3">
                    <p className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-ice/80">{after >= FREE_SHIP ? "✓ Tienes envío gratis" : `Te faltan ${money(FREE_SHIP - after)} para el envío gratis`}</p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ice/10">
                      <motion.div className="h-full bg-gold" animate={{ width: `${Math.min(100, (after / FREE_SHIP) * 100)}%` }} transition={{ duration: 0.5 }} />
                    </div>
                  </div>

                  <ul className="min-h-0 flex-1 divide-y divide-ice/10 overflow-y-auto overscroll-contain px-4">
                    {lines.map((l) => (
                      <li key={l.variantId} className="flex gap-3 py-3">
                        <span className="grid size-20 shrink-0 place-items-center rounded-xl border border-gold/20 bg-black/5 p-2">
                          <ProductImage p={l} className="max-h-full w-auto max-w-full" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="flex items-start justify-between gap-2">
                            <span className="min-w-0">
                              <span className="block truncate font-display text-sm font-semibold uppercase tracking-tight text-champagne">{l.title}</span>
                              <span className="block font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ice/55">{l.variant}</span>
                            </span>
                            <span className="shrink-0 font-mono text-sm text-gold">{money(l.price * l.qty, l.currency)}</span>
                          </span>
                          <span className="mt-auto flex items-center justify-between pt-2">
                            <span className="flex items-center rounded-full border border-ice/25">
                              <button type="button" aria-label="Quitar uno" onClick={() => cartApi.setQty(l.variantId, l.qty - 1)} className="grid size-9 place-items-center text-ice/80 hover:text-white">
                                −
                              </button>
                              <span className="w-6 text-center font-mono text-xs text-champagne">{l.qty}</span>
                              <button type="button" aria-label="Añadir uno" onClick={() => cartApi.setQty(l.variantId, l.qty + 1)} className="grid size-9 place-items-center text-ice/80 hover:text-white">
                                +
                              </button>
                            </span>
                            <button type="button" onClick={() => cartApi.setQty(l.variantId, 0)} className="font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ice/50 underline-offset-4 hover:text-white hover:underline">
                              Quitar
                            </button>
                          </span>
                        </span>
                      </li>
                    ))}
                    {upsell.length > 0 && (
                      <li className="py-3">
                        <p className="eyebrow mb-2 !text-[0.55rem]">Completa el look</p>
                        <div className="grid grid-cols-3 gap-2">
                          {upsell.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                tap();
                                cartApi.add(p, p.variants[0]);
                              }}
                              className="rounded-xl border border-gold/20 p-2 text-center hover:border-gold"
                            >
                              <span className="grid h-14 place-items-center">
                                <ProductImage p={p} className="max-h-full w-auto max-w-full" />
                              </span>
                              <span className="mt-1 block truncate font-mono text-[0.52rem] uppercase tracking-[0.1em] text-champagne">{p.title}</span>
                              <span className="font-mono text-[0.58rem] text-gold">+ {money(p.price, p.currency)}</span>
                            </button>
                          ))}
                        </div>
                      </li>
                    )}
                  </ul>

                  <div className="shrink-0 border-t border-gold/20 px-4 py-3">
                    <div className="flex items-center justify-between font-display text-base uppercase tracking-[0.08em] text-champagne">
                      <span>Subtotal</span>
                      <span className="text-gold">{money(t.subtotal)}</span>
                    </div>
                    {t.discount > 0 && <p className="mt-0.5 flex justify-between text-xs text-gold"><span>Descuento</span><span>−{money(t.discount)}</span></p>}
                    <p className="mt-0.5 text-[0.68rem] text-ice/55">Envío e impuestos se calculan en la caja.</p>
                    <button
                      type="button"
                      onClick={() => {
                        tap();
                        close();
                        router.push("/tienda/caja");
                      }}
                      className="btn btn-solid mt-3 min-h-12 w-full"
                    >
                      Finalizar compra
                    </button>
                    <button type="button" onClick={close} className="mt-2 w-full py-2 font-mono text-[0.6rem] uppercase tracking-[0.18em] text-ice/60 hover:text-white">
                      Seguir comprando
                    </button>
                  </div>
                </>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
