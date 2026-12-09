"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { SOCIALS, TAGLINE } from "@/lib/data";
import { money, useProducts } from "@/lib/shop";
import { sound } from "@/lib/sound";
import { stage, useStage } from "@/lib/stage";
import { enterMuseum, enterShop } from "@/lib/travel";
import { Icon } from "@/components/Icons";
import Credit from "@/components/Credit";
import GuideLink from "@/components/museum/GuideLink";

const ease = [0.22, 1, 0.36, 1] as const;

function Choice({
  id,
  eyebrow,
  title,
  text,
  cta,
  onGo,
  children,
  active,
  focus,
}: {
  id: "museo" | "tienda";
  eyebrow: string;
  title: string;
  text: string;
  cta: string;
  onGo: () => void;
  children?: React.ReactNode;
  active: boolean;
  focus: number;
}) {
  return (
    <button
      type="button"
      data-guide={id}
      onClick={onGo}
      onPointerEnter={(e) => {
        if (e.pointerType === "touch") return;
        stage.set({ hover: id });
        stage.mutate({ plazaF: focus });
        sound.hover();
      }}
      onPointerLeave={() => {
        stage.set({ hover: null });
        stage.mutate({ plazaF: 0.5 });
      }}
      onFocus={() => stage.mutate({ plazaF: focus })}
      style={{ animationDelay: id === "museo" ? "0.5s" : "0.65s" }}
      className={`rise group relative min-w-0 overflow-hidden border px-3 py-3 text-left transition-colors md:px-6 md:py-5 [@media(max-height:560px)]:!py-2 ${
        active ? "border-gold bg-black/75" : "border-gold/30 bg-black/55"
      }`}
    >
      <span className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-gold/20 opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100" />
      <span className="block font-mono text-[0.5rem] uppercase tracking-[0.22em] text-gold md:text-[0.6rem] md:tracking-[0.3em]">{eyebrow}</span>
      <span className="mt-0.5 block font-display text-[clamp(1rem,4.6vw,1.2rem)] font-semibold uppercase tracking-[0.06em] text-champagne md:mt-1 md:text-[1.7rem] md:tracking-[0.1em]">{title}</span>
      <span className="mt-1 hidden text-[0.78rem] leading-snug text-ice/70 md:block md:text-sm [@media(max-height:700px)]:!hidden">{text}</span>
      {children}
      <span className="mt-2 inline-flex items-center gap-2 font-mono text-[0.55rem] uppercase tracking-[0.2em] text-champagne md:mt-3 md:text-[0.62rem]">
        {cta} <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
      </span>
    </button>
  );
}

export default function PlazaHUD() {
  const router = useRouter();
  const phase = useStage((s) => s.phase);
  const hover = useStage((s) => s.hover);
  const products = useProducts();
  const minPrice = Math.min(...products.map((p) => p.price));

  return (
    <AnimatePresence>
      {phase === "site" && (
        <motion.div
          key="plaza"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1 }}
          className="hud pointer-events-none fixed inset-0 z-20 flex h-dvh flex-col justify-end px-5 pb-5 md:px-10 md:pb-8 [@media(max-height:520px)]:!pb-2"
        >
          <div className="mx-auto w-full max-w-[1400px]">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, ease, delay: 0.2 }} className="max-w-xl">
              <p className="eyebrow mb-3 flex items-center gap-3 [@media(max-height:560px)]:!hidden">
                <span className="h-px w-8 bg-gold" /> Plaza · Museo y Tienda
              </p>
              <h1 className="h-title">Fronti</h1>
              <p className="mt-1 font-display text-[clamp(1.2rem,3.6vw,1.9rem)] italic text-champagne/85">{TAGLINE}</p>
              <p className="mt-3 hidden font-mono text-[0.62rem] uppercase tracking-[0.3em] text-white/50 sm:block [@media(max-height:560px)]:!hidden">Arrastra para recorrer la plaza · Elige a dónde entrar</p>
              <p className="mt-2 font-mono text-[0.58rem] uppercase tracking-[0.26em] text-white/50 sm:hidden [@media(max-height:560px)]:!hidden">Desliza la plaza · Elige a dónde entrar</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease, delay: 0.4 }}
              role="group"
              aria-label="Elige a dónde entrar"
              className="pointer-events-auto mt-4 grid grid-cols-2 gap-2 md:mt-6 md:gap-3 [@media(max-height:560px)]:!mt-2"
            >
              <Choice id="museo" eyebrow="Salas I – V" title="El museo" text="Discografía, tour, galería, biografía y contacto, expuestos en vitrinas. Recórrelo en 3D." cta="Entrar al museo" active={hover === "museo"} focus={0.12} onGo={() => enterMuseum(router.push)} />
              <Choice id="tienda" eyebrow="Souvenir Shop" title="La tienda" text={`Fronti Collection: camisas, hoodies, gorras, vinilo y piezas de colección desde ${money(minPrice)}.`} cta="Ir a la tienda" active={hover === "tienda"} focus={0.88} onGo={() => enterShop(router.push)}>
              </Choice>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="pointer-events-auto mt-4 flex items-center justify-between gap-4 border-t border-white/10 pt-3 font-mono text-[0.58rem] uppercase tracking-[0.22em] text-white/40 [@media(max-height:520px)]:!mt-1 [@media(max-height:520px)]:!pt-1"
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
                <span className="sm:hidden">
                  <Credit compact />
                </span>
                <span className="hidden sm:block">
                  <Credit />
                </span>
              </span>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
