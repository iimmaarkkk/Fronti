"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useLang } from "@/lib/i18n";
import { stage } from "@/lib/stage";

const MSG: [string, string][] = [
  ["Afilando el lápiz…", "Sharpening the pencil…"],
  ["Puliendo el diamante…", "Polishing the diamond…"],
  ["Encendiendo las vitrinas…", "Lighting the showcases…"],
  ["Abriendo el museo…", "Opening the museum…"],
];

/** Pantalla de entrada: un diamante que se dibuja, anillos que giran, el título con brillo y un lápiz que recorre la barra de carga. */
export default function Gate() {
  const { t, lang } = useLang();
  const bar = useRef<HTMLDivElement>(null);
  const pencil = useRef<SVGSVGElement>(null);
  const pctEl = useRef<HTMLSpanElement>(null);
  const msgEl = useRef<HTMLSpanElement>(null);
  const langRef = useRef(lang);
  langRef.current = lang;

  // El progreso se escribe directo en el DOM (sin re-renderizar React 60 veces por segundo, que
  // competía con la compilación del 3D). Sube con el tiempo pero se frena al 90 % hasta que el 3D esté listo.
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    let cur = 0;
    let shown = -1;
    let idx = -1;
    const loop = (now: number) => {
      const timeK = Math.min(1, (now - t0) / 2600);
      const cap = stage.get().worldReady ? 1 : 0.9;
      const target = Math.min(cap, 1 - Math.pow(1 - timeK, 2.2));
      cur += (target - cur) * 0.14;
      const pct = Math.min(100, Math.round(cur * 100 + (stage.get().worldReady && cur > 0.985 ? 1 : 0)));
      if (pct !== shown) {
        shown = pct;
        if (bar.current) bar.current.style.width = pct + "%";
        if (pencil.current) pencil.current.style.left = pct + "%";
        if (pctEl.current) pctEl.current.textContent = String(pct).padStart(3, "0") + "%";
        const i = Math.max(0, Math.min(MSG.length - 1, Math.floor(pct / 26)));
        if (i !== idx && msgEl.current) {
          idx = i;
          msgEl.current.textContent = langRef.current === "en" ? MSG[i][1] : MSG[i][0];
        }
      }
      if (pct < 100) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const title = ["EL LÁPIZ", "ENDIAMANTAU"];

  return (
    <motion.div key="gate" className="fixed inset-0 z-[100] h-dvh overflow-hidden bg-[#02040a] text-center" exit={{ opacity: 0, scale: 1.04, filter: "blur(10px)", transition: { duration: 1 } }}>
      {/* resplandor que respira */}
      <motion.div aria-hidden className="pointer-events-none absolute inset-0" animate={{ opacity: [0.7, 1, 0.7] }} transition={{ duration: 4, repeat: Infinity }} style={{ background: "radial-gradient(ellipse at 50% 44%, rgba(70,120,230,0.36), transparent 62%)" }} />
      {/* retícula tenue */}
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.1] [background-image:linear-gradient(rgba(127,184,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(127,184,255,.6)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_50%_45%,#000,transparent_70%)]" />
      {/* haz de luz vertical */}
      <motion.div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-full w-[min(46vw,26rem)] -translate-x-1/2 bg-linear-to-b from-[#9cc8ff]/25 via-[#4a84f0]/10 to-transparent [clip-path:polygon(38%_0,62%_0,100%_100%,0_100%)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 2, delay: 0.4 }} />

      {/* anillos y diamante */}
      <svg viewBox="0 0 400 400" aria-hidden className="pointer-events-none absolute left-1/2 top-[44%] h-[min(86vh,50rem)] -translate-x-1/2 -translate-y-1/2">
        {[190, 160, 128].map((r, i) => (
          <motion.circle key={r} cx="200" cy="200" r={r} fill="none" stroke="#7fb8ff" strokeOpacity={0.22 - i * 0.04} strokeWidth="0.7" strokeDasharray={i === 1 ? "2 7" : i === 2 ? "30 14" : "none"} animate={{ rotate: i % 2 ? -360 : 360 }} transition={{ duration: 60 + i * 30, repeat: Infinity, ease: "linear" }} style={{ transformOrigin: "200px 200px" }} />
        ))}
        <g transform="translate(110 118) scale(1.8)" fill="none" stroke="#9cc8ff" strokeWidth="0.55" strokeLinejoin="round" opacity="0.55">
          <motion.path d="M20 4h60l18 26-48 58L2 30z" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 3, ease: "easeInOut" }} />
          <motion.path d="M2 30h96M36 30l14 58 14-58M20 4l16 26M80 4L64 30M36 30L50 4l14 26" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 3.4, delay: 0.5, ease: "easeInOut" }} />
        </g>
      </svg>

      {/* partículas */}
      {Array.from({ length: 14 }, (_, i) => (
        <motion.span key={i} aria-hidden className="pointer-events-none absolute size-[3px] rounded-full bg-[#9cc8ff]" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%` }} animate={{ opacity: [0, 0.9, 0], y: [0, -34] }} transition={{ duration: 3 + (i % 5), repeat: Infinity, delay: (i % 9) * 0.5 }} />
      ))}

      <div className="relative z-10 flex h-full flex-col items-center justify-center px-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.2 }} className="font-mono text-[0.62rem] uppercase tracking-[0.5em] text-gold sm:text-[0.7rem]">
          {t("Fronti presenta", "Fronti presents")}
        </motion.p>
        <motion.p initial={{ opacity: 0, letterSpacing: "0.1em" }} animate={{ opacity: 1, letterSpacing: "0.3em" }} transition={{ duration: 1.8, delay: 0.7, ease: "easeOut" }} className="mt-5 pl-[0.3em] font-display text-[clamp(0.72rem,2.6vw,1.15rem)] font-medium uppercase text-champagne/80">
          {t("Bienvenido a la experiencia", "Welcome to the experience")}
        </motion.p>
        <h1 className="mt-3 font-display text-[clamp(1.7rem,9vw,6.6rem)] font-medium uppercase leading-[0.95] tracking-[0.05em] sm:tracking-[0.16em]">
          {title.map((line, li) => (
            <span key={line} className="block">
              {line.split("").map((ch, i) => (
                <motion.span key={i} initial={{ opacity: 0, y: 28, filter: "blur(12px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 1, delay: 1.2 + li * 0.5 + i * 0.07, ease: [0.22, 1, 0.36, 1] }} className="-mt-[0.3em] inline-block bg-linear-to-b from-white via-champagne to-gold bg-clip-text pt-[0.3em] text-transparent">
                  {ch === " " ? " " : ch}
                </motion.span>
              ))}
            </span>
          ))}
        </h1>

        {/* subrayado escrito a lápiz */}
        <svg viewBox="0 0 300 18" aria-hidden className="mt-3 h-4 w-[min(70vw,22rem)] overflow-visible">
          <motion.path d="M4 11 C 40 3, 70 16, 110 8 S 190 4, 230 10 S 280 12, 296 6" fill="none" stroke="#9cc8ff" strokeWidth="1.6" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 2.4, ease: "easeInOut" }} />
        </svg>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2, delay: 3 }} className="mt-4 font-serif text-[clamp(1rem,3vw,1.5rem)] italic text-ice/80">
          {t("Museo · Tienda", "Museum · Store")}
        </motion.p>

        {/* carga: el lápiz recorre la barra */}
        <div className="mt-10 w-[min(78vw,22rem)]">
          <div className="relative h-px bg-white/15">
            <div ref={bar} className="absolute inset-y-0 left-0 bg-gold" style={{ width: "0%" }} />
            <svg ref={pencil} viewBox="0 0 40 12" aria-hidden className="absolute -top-[5px] h-[11px] w-9 -translate-x-full" style={{ left: "0%" }}>
              <path d="M0 6 L9 1.5 H36 V10.5 H9 Z" fill="#2a62c8" stroke="#cfe6ff" strokeWidth="0.8" />
              <path d="M0 6 L9 1.5 V10.5 Z" fill="#f0d4a4" />
              <path d="M0 6 L2.6 4.8 V7.2 Z" fill="#1a2144" />
              <rect x="31" y="1.5" width="2.2" height="9" fill="#dfe9f6" />
            </svg>
          </div>
          <div className="mt-3 flex items-center justify-between font-mono text-[0.6rem] uppercase tracking-[0.26em] text-ice/70">
            <span ref={msgEl}>{lang === "en" ? MSG[0][1] : MSG[0][0]}</span>
            <span ref={pctEl} className="tabular-nums text-champagne">000%</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
