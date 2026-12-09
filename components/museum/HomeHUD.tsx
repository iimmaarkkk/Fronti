"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { HALLS, LOBBY, VITRINE_R } from "@/lib/museum";
import { SOCIALS, TAGLINE } from "@/lib/data";
import { sound } from "@/lib/sound";
import { hallGo, stage, useStage } from "@/lib/stage";
import { SHOP_OPEN } from "@/lib/flags";
import { Icon } from "@/components/Icons";
import Credit from "@/components/Credit";
import GuideLink from "@/components/museum/GuideLink";

const ease = [0.22, 1, 0.36, 1] as const;

export default function HomeHUD() {
  const phase = useStage((s) => s.phase);
  const hover = useStage((s) => s.hover);
  const peek = useStage((s) => s.shopPeek);

  return (
    <AnimatePresence>
      {phase === "site" && !peek && (
        <motion.div
          key="hud"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1 }}
          className="hud pointer-events-none fixed inset-0 z-20 flex h-dvh flex-col justify-end px-5 pb-5 md:px-10 md:pb-8 [@media(max-height:520px)]:!pb-2"
        >
          {/* aviso sobre el diamante: deja claro que es el mapa del museo (World.tsx lo coloca sobre el diamante) */}
          <button
            id="gem-callout"
            type="button"
            aria-label="Abrir el mapa del museo"
            onClick={() => {
              sound.click();
              navigator.vibrate?.(10);
              stage.set({ mapOpen: true });
            }}
            className="absolute left-0 top-0 z-30 flex flex-col items-center opacity-0 transition-opacity duration-300"
            style={{ willChange: "transform" }}
          >
            <span className="flex items-center gap-2.5 border border-gold/60 bg-[#02040a]/80 px-3.5 py-2 backdrop-blur-sm">
              <span className="relative grid size-2.5 place-items-center">
                <span aria-hidden className="absolute inline-flex size-full animate-ping rounded-full bg-[#ffd166]/70" />
                <span className="relative size-1.5 rounded-full bg-[#ffd166]" />
              </span>
              <span className="text-left">
                <span className="block font-display text-[0.74rem] uppercase tracking-[0.2em] text-champagne">Mapa del museo</span>
                <span className="block font-mono text-[0.48rem] uppercase tracking-[0.24em] text-white/60">Toca el diamante</span>
              </span>
            </span>
            <span aria-hidden className="h-3 w-px bg-gradient-to-b from-gold/70 to-transparent" />
          </button>
          <div className="mx-auto w-full max-w-[1400px]">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, ease, delay: 0.2 }} className="max-w-xl">
              <p className="eyebrow mb-3 flex items-center gap-3 max-sm:!hidden [@media(max-height:560px)]:!hidden">
                <span className="h-px w-8 bg-gold" /> Museo · Colección permanente
              </p>
              <h1 className="h-title">Fronti</h1>
              <p className="mt-1 font-display text-[clamp(1.2rem,3.6vw,1.9rem)] italic text-champagne/85">{TAGLINE}</p>
              <p className="mt-4 hidden font-mono text-[0.62rem] uppercase tracking-[0.3em] text-white/50 sm:block [@media(max-height:560px)]:!hidden">Arrastra para mirar · Pulsa una vitrina · El diamante es el mapa</p>
            <button
              type="button"
              onClick={() => {
                sound.click();
                navigator.vibrate?.(10);
                stage.set({ mapOpen: true });
              }}
              aria-label="Abrir el mapa del museo"
              className="pointer-events-auto group mt-4 hidden min-h-12 sm:inline-flex items-center gap-3 rounded-full border border-gold/50 bg-black/55 py-1.5 pl-2 pr-5 backdrop-blur-sm transition-colors hover:border-gold [@media(max-height:560px)]:!mt-2 [@media(max-height:560px)]:!min-h-10"
            >
              <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-gold/15">
                <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-gold/20 [animation-duration:2.4s]" />
                <svg viewBox="0 0 24 22" aria-hidden className="relative size-4 text-champagne" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                  <path d="M6 1.5h12l5 6.5-11 13.5L1 8z" />
                  <path d="M1 8h22M8 8l4 13.5L16 8M6 1.5 8 8M18 1.5 16 8" strokeOpacity="0.7" />
                </svg>
              </span>
              <span className="text-left">
                <span className="block font-display text-[0.82rem] uppercase tracking-[0.16em] text-champagne">Mapa del museo</span>
                <span className="block font-mono text-[0.5rem] uppercase tracking-[0.22em] text-white/55">El diamante del centro · toca para abrir</span>
              </span>
            </button>
            </motion.div>

            {/* salas */}
            <motion.nav
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease, delay: 0.4 }}
              aria-label="Salas"
              data-guide="salas"
              className="pointer-events-auto mt-4 hidden grid-cols-2 gap-1.5 md:mt-6 md:grid md:grid-cols-6 md:gap-2 [@media(max-height:560px)]:!mt-2"
            >
              {HALLS.map((h, i) => (
                <Link
                  key={h.id}
                  href={h.href}
                  onClick={(e) => {
                    // la tienda en "Próximamente": primero se ve la vitrina y se elige si entrar
                    if (h.id === "tienda" && !SHOP_OPEN && hallGo.tienda) {
                      e.preventDefault();
                      stage.mutate({ dragDist: 0 });
                      hallGo.tienda();
                      return;
                    }
                    sound.click();
                    navigator.vibrate?.(8);
                  }}
                  onPointerEnter={() => {
                    // gira la mirada hacia esa vitrina
                    const dx = Math.sin(h.angle) * VITRINE_R - LOBBY.x;
                    const dz = Math.cos(h.angle) * VITRINE_R - LOBBY.z;
                    stage.mutate({ yaw: Math.atan2(-dx, -dz), pitch: 0, lastDrag: performance.now() + 4000 });
                    stage.set({ hover: h.id });
                    sound.hover();
                  }}
                  onPointerLeave={() => stage.set({ hover: null })}
                  style={{ animationDelay: `${0.45 + HALLS.indexOf(h) * 0.09}s` }}
                  className={`rise group min-w-0 border px-2 py-2 transition-colors md:px-4 md:py-3 md:col-span-1 ${
                    h.id === "tienda" ? (hover === h.id ? "border-[#ffd166] bg-[#ffd166]/20 shadow-[0_0_24px_-6px_rgba(255,209,102,0.7)]" : "border-[#ffd166]/60 bg-[#ffd166]/10 shadow-[0_0_18px_-8px_rgba(255,209,102,0.6)]") : hover === h.id ? "border-gold bg-black/70" : "border-gold/25 bg-black/45"
                  }`}
                >
                  <span className={`block font-mono text-[0.5rem] uppercase tracking-[0.22em] text-gold md:text-[0.58rem] md:tracking-[0.3em] ${h.id === "tienda" ? "!text-[#ffd166]" : ""}`}>Sala {h.n}{h.id === "tienda" && <span aria-hidden className="ml-1.5 inline-block size-1.5 animate-pulse rounded-full bg-[#ff4d5e] align-middle" />}</span>
                  <span className={`mt-0.5 block truncate font-display text-[clamp(0.6rem,3vw,0.85rem)] uppercase tracking-[0.04em] text-champagne md:mt-1 md:text-base md:tracking-[0.08em] ${h.id === "tienda" ? "!text-[#ffe6a8]" : ""}`}>{h.title}</span>
                </Link>
              ))}
            </motion.nav>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="pointer-events-auto mt-5 [@media(max-height:520px)]:!mt-1 [@media(max-height:520px)]:!pt-1 flex items-center justify-between gap-4 border-t border-white/10 pt-4 font-mono text-[0.58rem] uppercase tracking-[0.22em] text-white/40"
            >
              <span className="hidden sm:inline">© {new Date().getFullYear()} Fronti</span>
              <span className="flex items-center gap-1">
                {SOCIALS.map((s) => {
                  const I = Icon[s.name];
                  return (
                    <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid size-9 place-items-center text-white/60 transition-colors hover:text-champagne">
                      <I className="size-4" />
                    </a>
                  );
                })}
              </span>
              <span className="flex items-center gap-3">
                <GuideLink className="hidden font-mono uppercase tracking-[0.22em] transition-colors hover:text-white sm:block" />
                <span className="sm:hidden"><Credit compact /></span>
                <span className="hidden sm:block"><Credit /></span>
              </span>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
