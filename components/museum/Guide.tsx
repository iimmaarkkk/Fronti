"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { sound } from "@/lib/sound";
import { stage, useStage } from "@/lib/stage";

export const GUIDE_KEY = "fronti-guia-vista";

type Step = { targets?: string[]; title: string; text: string; gesture?: boolean };

const STEPS: Step[] = [
  { title: "Bienvenido al museo", text: "Te enseño cómo recorrerlo. Son cinco pasos y dura medio minuto." },
  { gesture: true, title: "Mira alrededor", text: "Arrastra con el dedo o el ratón para girar por el lobby. En el móvil también puedes inclinar el teléfono." },
  { targets: ["salas"], title: "Cada vitrina es una sala", text: "Toca una vitrina en 3D o uno de estos botones para entrar: discografía, tour, galería, biografía o contacto." },
  { targets: ["nav", "menu"], title: "Salta a donde quieras", text: "Desde el menú llegas a cualquier sala sin volver al lobby." },
  { targets: ["sound"], title: "Activa el sonido", text: "Empieza en silencio. Pulsa aquí y suena SPICY de FRONTI." },
  { title: "Dentro de cada sala", text: "Cambia de vista con las pestañas o con las flechas ← → del teclado. En el Tour elige tu ciudad y pulsa Avísame. ¡Disfruta!" },
];

function findTarget(targets?: string[]) {
  if (!targets) return null;
  for (const t of targets) {
    for (const el of document.querySelectorAll<HTMLElement>(`[data-guide="${t}"]`)) {
      const r = el.getBoundingClientRect();
      if (r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < window.innerHeight) return r;
    }
  }
  return null;
}

/** Guía de primera visita: foco sobre cada elemento clave y una tarjeta que lo explica. */
export default function Guide() {
  const path = usePathname();
  const phase = useStage((s) => s.phase);
  const guide = useStage((s) => s.guide);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [vp, setVp] = useState({ w: 1000, h: 700 });
  const open = guide && phase === "site" && path === "/museo";
  const step = STEPS[i];
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) setI(0);
  }, [open]);

  const measure = useCallback(() => {
    setVp({ w: window.innerWidth, h: window.innerHeight });
    setRect(findTarget(step.targets));
  }, [step]);

  useLayoutEffect(() => {
    if (!open) return;
    measure();
    // la barra de salas entra con animación: se vuelve a medir un instante después
    const id = setTimeout(measure, 700);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(id);
      window.removeEventListener("resize", measure);
    };
  }, [open, measure]);

  const close = useCallback(() => {
    try {
      localStorage.setItem(GUIDE_KEY, "1");
    } catch {
      /* sin almacenamiento */
    }
    stage.set({ guide: false });
  }, []);

  const next = useCallback(() => {
    sound.click();
    if (i + 1 >= STEPS.length) close();
    else setI(i + 1);
  }, [i, close]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Enter" || e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft" && i > 0) setI(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close, next, i]);

  if (!open) return null;

  // posición de la tarjeta: debajo del foco si cabe, si no encima; sin foco, centrada
  const W = Math.min(352, vp.w - 32);
  const H = 214;
  let left = (vp.w - W) / 2;
  let top = (vp.h - H) / 2;
  if (rect) {
    left = Math.min(Math.max(16, rect.left + rect.width / 2 - W / 2), vp.w - W - 16);
    top = rect.bottom + 18 + H < vp.h ? rect.bottom + 18 : Math.max(16, rect.top - 18 - H);
  }

  return (
    <div className="fixed inset-0 z-[150]" role="dialog" aria-modal="true" aria-label="Guía del museo">
      {/* escudo: bloquea clics al fondo mientras dura la guía */}
      <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />
      {rect ? (
        <motion.div
          className="pointer-events-none absolute rounded-2xl ring-2 ring-gold"
          initial={false}
          animate={{ left: rect.left - 8, top: rect.top - 8, width: rect.width + 16, height: rect.height + 16 }}
          transition={{ type: "spring", stiffness: 220, damping: 28 }}
          style={{ boxShadow: "0 0 0 9999px rgba(2,4,10,0.8), 0 0 34px 4px rgba(127,184,255,0.55)" }}
        />
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-[#02040a]/80" />
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={i}
          ref={card}
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="absolute rounded-2xl border border-gold/40 bg-[#050a16] p-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
          style={{ left, top, width: W }}
        >
          <div className="flex items-center gap-1.5">
            {STEPS.map((_, k) => (
              <span key={k} className={`h-1 rounded-full transition-all ${k === i ? "w-6 bg-gold" : k < i ? "w-2 bg-gold/60" : "w-2 bg-white/20"}`} />
            ))}
            <span className="ml-auto font-mono text-[0.6rem] uppercase tracking-[0.2em] text-ice/50">
              {i + 1}/{STEPS.length}
            </span>
          </div>

          {step.gesture && (
            <div className="relative my-3 grid h-12 place-items-center overflow-hidden rounded-xl border border-ice/10 bg-white/[0.03]" aria-hidden>
              <motion.span
                className="size-3 rotate-45 bg-gold shadow-[0_0_14px_#7fb8ff]"
                animate={{ x: [-70, 70, -70] }}
                transition={{ duration: 2.4, ease: "easeInOut", repeat: Infinity }}
              />
              <span className="absolute left-3 text-ice/40">‹</span>
              <span className="absolute right-3 text-ice/40">›</span>
            </div>
          )}

          <h2 className="mt-3 font-display text-lg font-bold uppercase leading-tight tracking-[0.06em] text-champagne">{step.title}</h2>
          <p className="mt-1.5 text-[0.9rem] leading-relaxed text-ice/75">{step.text}</p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <button type="button" onClick={close} className="min-h-10 whitespace-nowrap px-1 font-mono text-[0.56rem] uppercase tracking-[0.18em] text-white/55 transition-colors hover:text-white">
              Saltar guía
            </button>
            <span className="ml-auto flex gap-1.5">
              {i > 0 && (
                <button type="button" onClick={() => setI(i - 1)} className="btn btn-ghost min-h-10 px-3 text-[0.58rem]">
                  Atrás
                </button>
              )}
              <button type="button" onClick={next} className="btn btn-solid min-h-10 px-4 text-[0.58rem]">
                {i + 1 >= STEPS.length ? "Empezar" : "Siguiente"}
              </button>
            </span>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
