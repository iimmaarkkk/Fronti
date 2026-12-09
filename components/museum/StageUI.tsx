"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SoundToggle } from "@/components/Nav";
import Gate from "./Gate";
import { sound } from "@/lib/sound";
import { I, O, S, hallGo, introEnd, introTime, seg, stage, useStage } from "@/lib/stage";

const GUIDE_KEY = "fronti-guia-vista";

/** Pantalla de carga + rótulos de la intro (de la calle al vestíbulo, 7 s). */
/** Hora real de Puerto Rico (America/Puerto_Rico, AST, sin horario de verano), actualizada cada segundo. */
function PRClock() {
  const [t, setT] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("es-PR", { timeZone: "America/Puerto_Rico", hour: "2-digit", minute: "2-digit", hour12: false });
    const tick = () => setT(fmt.format(new Date()).replace(/^24:/, "00:"));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums" suppressHydrationWarning>{t || "     "}</span>;
}

export default function StageUI() {
  const phase = useStage((s) => s.phase);
  const [t, setT] = useState(0);

  const toSite = useCallback(() => {
    // primera visita: tras la entrada se abre la guía del museo
    let seenGuide = true;
    const inMuseum = location.pathname === "/museo" || location.pathname === "/";
    if (inMuseum) seenGuide = false;
    try {
      if (inMuseum) seenGuide = localStorage.getItem(GUIDE_KEY) === "1";
    } catch {
      /* modo privado */
    }
    stage.set({ phase: "site", yaw: 0, pitch: 0, guide: !seenGuide, fromPlaza: false, introSpeed: 1 });
    if (location.search.includes("intro")) history.replaceState(null, "", location.pathname);
  }, []);

  const [ready, setReady] = useState(false);
  const worldReady = useStage((s) => s.worldReady);
  const t0 = useRef(0);

  useEffect(() => {
    if (location.search.includes("debug")) (window as unknown as { __stage: typeof stage }).__stage = stage;
    if (location.search.includes("debug")) (window as unknown as { __hallGo: typeof hallGo }).__hallGo = hallGo;
    void sound.probeTrack();
    t0.current = performance.now();
    // red de seguridad: en equipos muy lentos la intro empieza igual a los 9 s
    const id = setTimeout(() => setReady(true), 9000);
    return () => clearTimeout(id);
  }, []);

  // la intro empieza cuando el 3D ya compiló todo (mínimo 1,3 s de pantalla de entrada)
  useEffect(() => {
    if (!worldReady) return;
    const wait = Math.max(0, 1300 - (performance.now() - t0.current));
    const id = setTimeout(() => setReady(true), wait);
    return () => clearTimeout(id);
  }, [worldReady]);

  /** Pantalla de bienvenida → empieza la entrada (con o sin sonido). Con ?debug entra sola. */
  const begin = useCallback(
    (withSound: boolean) => {
      if (stage.get().phase !== "gate") return;
      if (withSound) {
        sound.toggle(true, null);
        stage.set({ muted: false });
      }
      // la entrada se ve en cada carga (F5 incluido), salvo con "reducir movimiento"
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      // plaza y tienda abren de noche en la plaza; el resto entra por la puerta del museo
      const outside = false;
      // la tienda es una web a pantalla completa: entra directa, sin animación 3D
      if (location.pathname.startsWith("/tienda")) return toSite();
      if (!reduce) stage.set({ phase: "intro", intro: "museum", introSpeed: 1.3, fromPlaza: false, introStart: performance.now() });
      else toSite();
    },
    [toSite],
  );

  useEffect(() => {
    // al terminar la animación de bienvenida se entra solo (sin preguntar por el sonido)
    if (ready) begin(false);
  }, [ready, begin]);

  useEffect(() => {
    if (phase !== "intro") return;
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      if (now - last > 50) {
        last = now;
        const s = introTime();
        setT(s);
        if (s >= introEnd()) return toSite();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && toSite();
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [phase, toSite]);

  const dive = useStage((s) => s.dive);
  const diveKind = useStage((s) => s.diveKind);
  const kind = useStage((s) => s.intro);
  const hold = useStage((s) => s.freeze === 0 && s.intro === "shop" && s.phase === "intro");
  const enter = useCallback(() => {
    sound.click();
    navigator.vibrate?.(12);
    stage.set({ freeze: null, introStart: performance.now() });
  }, []);
  const fromPlaza = useStage((s) => s.fromPlaza);
  const open = kind === "open";
  const caption = fromPlaza ? 0 : Math.min(seg(t, 0.4, 1.2), 1 - seg(t, 2.2, 2.8));
  const welcome = kind === "shop" ? 0 : open
    ? Math.min(seg(t, O.end - 2.4, O.end - 1.6), 1 - seg(t, O.end - 0.6, O.end))
    : Math.min(seg(t, I.reveal - 0.2, I.reveal + 0.5), 1 - seg(t, I.end - 0.7, I.end));

  return (
    <AnimatePresence>
      {dive && <div key={"dive" + diveKind} aria-hidden className={`pointer-events-none fixed inset-0 z-[90] ${diveKind === "back" ? "[animation:diveBack_2.1s_ease-in-out_forwards]" : "[animation:diveFlash_1.5s_ease-in-out_forwards]"}`} style={{ background: "radial-gradient(circle at 50% 50%, #ffffff 0%, #bfdcff 22%, #3a78ff 55%, #02040a 100%)" }} />}
      {phase === "gate" && <Gate key="gate" />}

      {phase === "intro" && (
        <motion.div key="intro" className="pointer-events-none fixed inset-0 z-[100] h-dvh" exit={{ opacity: 0, transition: { duration: 0.6 } }}>
          <p className="absolute bottom-[7vh] left-6 font-display text-lg italic text-white/80 sm:left-12 sm:text-2xl" style={{ opacity: caption }}>
            Caguas, Puerto Rico <span className="mx-2 text-gold">·</span> <PRClock />
          </p>

          <div className="absolute inset-x-0 top-[18%] text-center" style={{ opacity: welcome }}>
            <p className="eyebrow">{open ? "Bienvenido" : "Bienvenido al museo"}</p>
            <p className="mt-3 pl-[0.3em] font-display text-[clamp(2.4rem,9vw,5.5rem)] font-medium uppercase leading-none tracking-[0.3em] text-champagne drop-shadow-[0_6px_30px_rgba(0,0,0,0.7)]">
              Fronti
            </p>
          </div>

          {kind === "shop" && !hold && <div aria-hidden className="pointer-events-none absolute inset-0 bg-[#ececec]" style={{ opacity: seg(t, S.white, S.push + 0.2) }} />}

          <AnimatePresence>
            {hold && (
              <motion.div key="enter" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-[14vh] text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.12, filter: "blur(10px)", transition: { duration: 0.5 } }} transition={{ duration: 1, delay: 0.2 }}>
                <button type="button" onClick={enter} autoFocus aria-label="Entrar a la tienda" className="pointer-events-auto absolute inset-0 cursor-pointer outline-none" />
                <motion.p animate={{ opacity: [0.55, 1, 0.55] }} transition={{ duration: 2.2, repeat: Infinity }} className="pointer-events-none relative font-mono text-[0.66rem] uppercase tracking-[0.42em] text-ice">
                  Toca ENTER para cruzar las puertas
                </motion.p>
                <p className="pointer-events-none relative mt-2 font-serif text-sm italic text-white/60">Fronti Collection · Souvenir Shop</p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="pointer-events-auto absolute right-4 top-4 sm:right-8 sm:top-6">
            <SoundToggle />
          </div>
          <button
            type="button"
            onClick={() => {
              sound.skipIntro();
              toSite();
            }}
            className="pointer-events-auto absolute bottom-5 right-5 px-2 py-3 font-mono text-[0.68rem] uppercase tracking-[0.35em] text-white/70 transition-colors hover:text-white sm:bottom-7 sm:right-8"
          >
            Saltar ›
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
