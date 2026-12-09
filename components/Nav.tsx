"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NAV } from "@/lib/data";
import { zoneFor } from "@/lib/museum";
import { useCart } from "@/lib/shop";
import { sound } from "@/lib/sound";
import { stage, useStage } from "@/lib/stage";
import { tryShopPeek } from "@/lib/shoppeek";
import { Gem } from "./Icons";
import { CartButton } from "./shop/CartDrawer";

export function SoundToggle() {
  const muted = useStage((s) => s.muted);
  return (
    <button
      type="button"
      onClick={() => {
        const s = stage.get();
        const t = s.phase === "intro" ? (performance.now() - s.introStart) / 1000 : null;
        sound.toggle(muted, t);
        stage.set({ muted: !muted });
      }}
      aria-label={muted ? "Activar sonido" : "Silenciar"}
      aria-pressed={!muted}
      data-guide="sound"
      className="flex h-10 items-center gap-2 rounded-full border border-gold/30 bg-black/40 px-3 font-mono text-[0.62rem] uppercase tracking-[0.22em] text-champagne transition-colors hover:border-gold sm:px-3.5"
    >
      {/* ecualizador animado */}
      <span className="flex h-3.5 items-end gap-[2px]" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`w-[2px] bg-gold ${muted ? "h-[3px]" : "eq-bar"}`} style={{ animationDelay: `${i * 0.13}s` }} />
        ))}
      </span>
      <span className="hidden sm:inline">{muted ? "Activar sonido" : "Sonido on"}</span>
    </button>
  );
}

const BACK = "flex h-10 items-center gap-1.5 rounded-full border border-gold/30 px-3 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-champagne transition-colors hover:border-gold sm:px-3.5";

/**
 * Cada lugar tiene su propio menú:
 *  · plaza  → solo la marca, el carrito y el sonido (las puertas son la navegación)
 *  · museo  → lobby y las seis salas, con botón de volver a la plaza
 *  · tienda → menú estilo Shopify (categorías, búsqueda, carrito) con botón de volver a la plaza
 */
export default function Nav() {
  const path = usePathname();
  const phase = useStage((s) => s.phase);
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const zone = zoneFor(path);

  useEffect(() => setOpen(false), [path]);

  const active = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
  const burgerBp = "xl:hidden";
  // la tienda tiene su propia cabecera (ShopHeader)
  if (phase !== "site" || zone === "tienda") return null;

  return (
    <>
      <motion.header initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className={`fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] ${zone === "plaza" ? "bg-linear-to-b from-black/85 via-black/45 to-transparent" : "border-b border-gold/15 bg-black/85"}`}>
        <nav className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-4 md:h-[72px] md:px-8 [@media(max-height:520px)]:!h-12" aria-label={zone === "museo" ? "Museo" : "Principal"}>
          <Link href="/museo" onClick={() => sound.click()} className="relative z-50 flex shrink-0 items-center gap-2" aria-label="FRONTI — museo">
            <Gem className={`text-gold ${zone === "plaza" ? "size-7 drop-shadow-[0_0_14px_rgba(127,184,255,0.9)]" : "size-6"}`} />
            <span className="pl-[0.2em] font-display text-lg font-semibold uppercase tracking-[0.26em] text-champagne max-[379px]:hidden sm:text-xl sm:tracking-[0.3em]">Fronti</span>
            {zone === "plaza" && <span className="hidden border-l border-gold/30 pl-3 font-mono text-[0.58rem] uppercase tracking-[0.24em] text-gold md:inline">Plaza</span>}
            {zone !== "plaza" && <span className="hidden border-l border-gold/30 pl-3 font-mono text-[0.58rem] uppercase tracking-[0.24em] text-gold md:inline">{zone === "museo" ? "Museo" : "Collection"}</span>}
          </Link>

          {zone === "plaza" && (
            <p className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 items-center gap-2.5 rounded-full border border-gold/25 bg-black/35 px-5 py-2.5 font-mono text-[0.58rem] uppercase tracking-[0.32em] text-champagne/85 md:flex">
              <span className="pulse-ring size-1.5 rounded-full bg-gold" />
              Museo y tienda abiertos
            </p>
          )}

          {zone === "museo" && (
            <ul data-guide="nav" className="hidden items-center gap-0.5 rounded-full border border-gold/15 bg-white/[0.03] p-1 xl:flex">
              {NAV.slice(1).map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={(e) => {
                      if (tryShopPeek(e, l.href)) {
                        setOpen(false);
                        return;
                      }
                      sound.click();
                    }}
                    aria-current={active(l.href) ? "page" : undefined}
                    className={`relative block rounded-full px-3 py-2 font-mono text-[0.62rem] uppercase tracking-[0.16em] transition-colors ${active(l.href) ? "text-black" : "text-champagne/80 hover:text-white"}`}
                  >
                    {active(l.href) && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-gold" />}
                    <span className={`relative ${l.href === "/tienda" && !active(l.href) ? "text-[#ffd166]" : ""}`}>{l.label}{l.href === "/tienda" && <i aria-hidden className="ml-1 inline-block size-1 animate-pulse rounded-full bg-[#ff4d5e] align-middle" />}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="relative z-50 flex items-center gap-1.5">
            {zone !== "plaza" && count > 0 && <CartButton />}
            <SoundToggle />
            {zone !== "plaza" && (
              <button type="button" data-guide="menu" className={`flex h-10 items-center gap-2.5 border border-champagne bg-champagne px-3.5 text-[#02040a] transition-colors hover:bg-white ${burgerBp}`} aria-label={open ? "Cerrar menú" : "Abrir menú"} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
                <span className="font-mono text-[0.68rem] font-medium uppercase tracking-[0.24em]">{open ? "Cerrar" : "Menú"}</span>
                <span className="relative block h-2.5 w-4">
                  <span className={`absolute left-0 h-px w-full bg-[#02040a] transition-all duration-300 ${open ? "top-[5px] rotate-45" : "top-0"}`} />
                  <span className={`absolute left-0 top-[5px] h-px w-full bg-[#02040a] transition-opacity duration-300 ${open ? "opacity-0" : ""}`} />
                  <span className={`absolute left-0 h-px w-full bg-[#02040a] transition-all duration-300 ${open ? "top-[5px] -rotate-45" : "top-[10px]"}`} />
                </span>
              </button>
            )}
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {open && zone !== "plaza" && (
          <motion.div
            className={`fixed inset-0 z-40 flex h-dvh flex-col bg-[#02040a]/96 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[calc(4.5rem+env(safe-area-inset-top))] backdrop-blur-md ${burgerBp}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(127,184,255,0.16),transparent_60%)]" />
            <p className="relative mb-3 flex items-center gap-3 font-mono text-[0.58rem] uppercase tracking-[0.3em] text-gold">
              <span className="h-px w-6 bg-gold/60" />
              Índice del museo
            </p>
            <Link
              href="/museo"
              onClick={() => sound.click()}
              className={`relative mb-2.5 flex shrink-0 items-center justify-between border px-4 py-3.5 transition-colors ${active("/museo") ? "border-champagne bg-champagne/10" : "border-gold/25 bg-white/[0.03]"}`}
            >
              <span className="flex items-center gap-3">
                <Gem className="size-5 text-gold" />
                <span className="font-display text-lg uppercase tracking-[0.14em] text-champagne">Lobby</span>
              </span>
              <span className="font-mono text-[0.55rem] uppercase tracking-[0.24em] text-white/45">Inicio</span>
            </Link>
            <ul className="relative grid min-h-0 flex-1 grid-cols-2 grid-rows-3 gap-2.5">
              {NAV.slice(1).map((l, i) => {
                const shop = l.href === "/tienda";
                return (
                  <motion.li key={l.href} className="min-h-0" initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.06 + i * 0.05, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
                    <Link
                      href={l.href}
                      onClick={(e) => {
                        if (tryShopPeek(e, l.href)) {
                          setOpen(false);
                          return;
                        }
                        sound.click();
                      }}
                      aria-current={active(l.href) ? "page" : undefined}
                      className={`group relative flex h-full flex-col justify-between overflow-hidden border p-3.5 transition-colors active:bg-white/10 ${active(l.href) ? "border-champagne bg-champagne/10" : shop ? "border-[#ffd166]/45 bg-[#ffd166]/[0.05]" : "border-gold/25 bg-white/[0.03]"}`}
                    >
                      <span aria-hidden className="pointer-events-none absolute -bottom-3 -right-1 font-display text-[5.5rem] font-semibold leading-none text-white/[0.05]">{l.n}</span>
                      <span aria-hidden className="absolute right-0 top-0 size-3 border-r border-t border-champagne/50" />
                      <span aria-hidden className="absolute bottom-0 left-0 size-3 border-b border-l border-champagne/50" />
                      <span className={`relative font-mono text-[0.58rem] uppercase tracking-[0.26em] ${shop ? "text-[#ffd166]" : "text-gold"}`}>
                        Sala {l.n}
                      </span>
                      <span className="relative">
                        <span className={`block font-display text-[clamp(0.9rem,4.5vw,1.2rem)] uppercase leading-tight tracking-[0.02em] ${shop ? "text-[#ffd166]" : "text-champagne"}`}>{l.label}</span>
                        {shop && <span className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-[0.5rem] uppercase tracking-[0.22em] text-[#ff7b88]"><i className="size-1 animate-pulse rounded-full bg-[#ff4d5e]" />Próximamente</span>}
                      </span>
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
