"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HALLS, type Hall } from "@/lib/museum";
import { sound } from "@/lib/sound";
import { SHOP_OPEN } from "@/lib/flags";
import { gemHue, hallGo, stage, useStage } from "@/lib/stage";

/* ---------------------------------------------------------------
   Mapa del museo: una carta náutica de papel viejo (pergamino rasgado, bordes quemados, cuerda y tachuelas, cuadrícula con
   letras, islas con anillos de tinta, rutas punteadas y rosa de los vientos), con la tipografía y el diamante de la web.
   Cada sala es una isla: se pulsa para viajar.
---------------------------------------------------------------- */

const INK = "#2b2118";
const INK_SOFT = "rgba(43,33,24,0.55)";

/** aleatorio con semilla (el mapa sale siempre igual) */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** curva cerrada y suave que pasa por los puntos (Catmull-Rom → Bézier) */
function smooth(pts: [number, number][]) {
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

function blob(cx: number, cy: number, r: number, seed: number, n = 11, jitter = 0.34) {
  const rand = rng(seed);
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 - jitter / 2 + rand() * jitter;
    pts.push([cx + Math.cos(a) * r * k * 1.08, cy + Math.sin(a) * r * k * 0.9]);
  }
  return smooth(pts);
}

/** borde de papel rasgado */
function tornPaper(W: number, H: number, m: number, seed: number) {
  const rand = rng(seed);
  const pts: [number, number][] = [];
  const step = 30;
  const j = (a: number) => (rand() - 0.5) * a + (rand() < 0.12 ? (rand() - 0.5) * a * 2.6 : 0);
  for (let x = m; x < W - m; x += step) pts.push([x + j(8), m + j(22)]);
  for (let y = m; y < H - m; y += step) pts.push([W - m + j(22), y + j(8)]);
  for (let x = W - m; x > m; x -= step) pts.push([x + j(8), H - m + j(22)]);
  for (let y = H - m; y > m; y -= step) pts.push([m + j(22), y + j(8)]);
  return "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
}

function Rope({ x, y1, y2 }: { x: number; y1: number; y2: number }) {
  const segs: number[] = [];
  for (let y = y1; y < y2; y += 14) segs.push(y);
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2} stroke="#3a2a14" strokeWidth="15" strokeLinecap="round" />
      {segs.map((y) => (
        <line key={y} x1={x - 8} y1={y} x2={x + 8} y2={y + 11} stroke="#c9a15f" strokeWidth="5" strokeLinecap="round" />
      ))}
      <line x1={x - 4} y1={y1} x2={x - 4} y2={y2} stroke="rgba(255,235,190,0.35)" strokeWidth="2" />
    </g>
  );
}

function Stud({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="11" fill="#7a5a22" />
      <circle cx={x - 1.5} cy={y - 1.5} r="8.5" fill="url(#brass)" />
      <circle cx={x - 3} cy={y - 3.5} r="2.6" fill="#fff6d6" opacity="0.85" />
    </g>
  );
}

/** rosa de los vientos con un diamante en el centro */
function Compass({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="64" fill="rgba(240,220,170,0.35)" stroke={INK} strokeWidth="2.2" />
      <circle r="52" fill="none" stroke={INK_SOFT} strokeWidth="1" strokeDasharray="2 5" />
      {Array.from({ length: 16 }, (_, i) => (
        <line key={i} x1="0" y1="-52" x2="0" y2={i % 4 === 0 ? -64 : -58} stroke={INK} strokeWidth="1.4" transform={`rotate(${i * 22.5})`} />
      ))}
      <path d="M0 -92 L9 -9 L0 0 L-9 -9Z" fill={INK} />
      <path d="M0 92 L9 9 L0 0 L-9 9Z" fill="#8a7a62" stroke={INK} strokeWidth="1" />
      <path d="M92 0 L9 9 L0 0 L9 -9Z" fill="#8a7a62" stroke={INK} strokeWidth="1" />
      <path d="M-92 0 L-9 9 L0 0 L-9 -9Z" fill="#8a7a62" stroke={INK} strokeWidth="1" />
      <g transform="rotate(45)">
        <path d="M0 -62 L6 -6 L0 0 L-6 -6Z" fill="#c9a15f" stroke={INK} strokeWidth="0.8" />
        <path d="M0 62 L6 6 L0 0 L-6 6Z" fill="#c9a15f" stroke={INK} strokeWidth="0.8" />
        <path d="M62 0 L6 6 L0 0 L6 -6Z" fill="#c9a15f" stroke={INK} strokeWidth="0.8" />
        <path d="M-62 0 L-6 6 L0 0 L-6 -6Z" fill="#c9a15f" stroke={INK} strokeWidth="0.8" />
      </g>
      <path d="M0 -12 L10 -5 L0 12 L-10 -5Z" fill="#9cc8ff" stroke={INK} strokeWidth="1.4" />
      <text y="-102" textAnchor="middle" fontSize="26" fontWeight="700" fill={INK} style={{ fontFamily: "var(--font-display)" }}>N</text>
    </g>
  );
}

function Galleon({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={INK}>
      <path d="M-34 6 Q0 26 34 6 L28 -4 L-28 -4Z" />
      <rect x="-1.6" y="-46" width="3.2" height="44" />
      <path d="M2 -44 Q26 -34 22 -14 L2 -14Z" fill="#f2e7c9" stroke={INK} strokeWidth="2" />
      <path d="M-2 -40 Q-22 -32 -20 -14 L-2 -14Z" fill="#f2e7c9" stroke={INK} strokeWidth="2" />
      <path d="M0 -46 L14 -50 L0 -54Z" fill="#c1121f" />
    </g>
  );
}

type Pos = { hall: Hall; x: number; y: number; r: number; lx: number; ly: number };

export default function MuseumMap() {
  const router = useRouter();
  const path = usePathname();
  const open = useStage((s) => s.mapOpen);
  const [hue, setHue] = useState(0);
  const [portrait, setPortrait] = useState(false);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const id = setInterval(() => setHue(gemHue()), 120);
    const fit = () => setPortrait(window.innerHeight > window.innerWidth * 1.05);
    fit();
    window.addEventListener("resize", fit);
    return () => {
      clearInterval(id);
      window.removeEventListener("resize", fit);
    };
  }, [open]);
  const deg = Math.round(hue * 360);
  const gem = `hsl(${deg} 85% 62%)`;
  const gemLight = `hsl(${deg} 100% 88%)`;

  const close = () => stage.set({ mapOpen: false });
  useEffect(() => {
    if (open) stage.set({ mapOpen: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  const go = (href: string) => {
    sound.click();
    close();
    if (href === "/tienda" && !SHOP_OPEN && hallGo.tienda && (location.pathname === "/" || location.pathname === "/museo")) {
      stage.mutate({ dragDist: 0 });
      hallGo.tienda();
      return;
    }
    router.push(href);
  };

  // lienzo (unidades del SVG): apaisado o vertical según la pantalla
  const W = portrait ? 760 : 1240;
  const H = portrait ? 1120 : 820;
  const rIsle = portrait ? 52 : 64;
  const cx = W / 2;
  const cy = portrait ? 690 : 410;

  // islas colocadas a mano para que ni los anillos ni los nombres se pisen
  const SPOTS: Record<Hall["id"], [number, number]> = portrait
    ? { tour: [190, 270], tienda: [570, 270], galeria: [190, 500], biografia: [570, 500], discografia: [190, 870], contacto: [570, 870] }
    : { discografia: [250, 545], tour: [215, 285], tienda: [440, 235], galeria: [800, 235], biografia: [1025, 285], contacto: [940, 500] };

  const layout = useMemo(() => {
    const out: Pos[] = HALLS.map((h) => {
      const [x, y] = SPOTS[h.id];
      return { hall: h, x, y, r: rIsle, lx: x, ly: y + rIsle + 30 };
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portrait, rIsle]);

  const paper = useMemo(() => tornPaper(W, H, 34, 7), [W, H]);
  const fibers = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: 70 }, () => {
      const x = 60 + r() * (W - 120);
      const y = 60 + r() * (H - 120);
      const a = r() * Math.PI;
      const l = 14 + r() * 40;
      return `M${x.toFixed(0)} ${y.toFixed(0)}l${(Math.cos(a) * l).toFixed(0)} ${(Math.sin(a) * l).toFixed(0)}`;
    }).join("");
  }, [W, H]);
  const scorch = useMemo(() => {
    const r = rng(23);
    return Array.from({ length: 16 }, () => ({ x: r() * W, y: r() * H, rx: 40 + r() * 90, ry: 18 + r() * 50, o: 0.12 + r() * 0.22 }));
  }, [W, H]);

  const chart = { x: 96, y: portrait ? 150 : 138, w: W - 192, h: H - (portrait ? 290 : 262) };
  const cols = portrait ? 8 : 14;
  const rows = portrait ? 12 : 9;
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-label="Mapa del museo" className="fixed inset-0 z-[70] flex flex-col bg-[#02040a]/90 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          <button type="button" aria-label="Cerrar mapa" className="absolute inset-0 cursor-default" onClick={close} />
          <button type="button" onClick={close} aria-label="Cerrar" className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-20 grid size-11 place-items-center rounded-full border border-gold/40 bg-black/50 text-xl text-champagne transition-colors hover:border-gold">✕</button>

          <motion.div
            className="relative z-10 flex min-h-0 flex-1 items-center justify-center p-2 sm:p-5"
            initial={{ scale: 0.9, opacity: 0, rotate: -1.2 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <svg viewBox={`0 0 ${W} ${H}`} className="max-h-full max-w-full" style={{ width: "100%", height: "100%", filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.75))" }}>
              <defs>
                <linearGradient id="mm-parch" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ecd49c" />
                  <stop offset="0.5" stopColor="#d8b576" />
                  <stop offset="1" stopColor="#bf9250" />
                </linearGradient>
                <radialGradient id="mm-burn" cx="50%" cy="50%" r="72%">
                  <stop offset="0.55" stopColor="#3b2410" stopOpacity="0" />
                  <stop offset="0.86" stopColor="#3b2410" stopOpacity="0.45" />
                  <stop offset="1" stopColor="#1d1006" stopOpacity="0.9" />
                </radialGradient>
                <linearGradient id="mm-sea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#a6c9d3" />
                  <stop offset="0.5" stopColor="#8db5c4" />
                  <stop offset="1" stopColor="#7ba3b6" />
                </linearGradient>
                <radialGradient id="mm-seaVig" cx="50%" cy="50%" r="75%">
                  <stop offset="0.5" stopColor="#1f3a4a" stopOpacity="0" />
                  <stop offset="1" stopColor="#1f3a4a" stopOpacity="0.38" />
                </radialGradient>
                <radialGradient id="brass" cx="35%" cy="30%" r="80%">
                  <stop offset="0" stopColor="#ffe9a6" />
                  <stop offset="0.5" stopColor="#d4a53a" />
                  <stop offset="1" stopColor="#7a5a22" />
                </radialGradient>
                <linearGradient id="mm-sand" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#f3e2b3" />
                  <stop offset="1" stopColor="#d3b377" />
                </linearGradient>
                <filter id="mm-blur" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="14" />
                </filter>
                <filter id="mm-glow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="6" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <clipPath id="mm-paperclip">
                  <path d={paper} />
                </clipPath>
                <clipPath id="mm-chartclip">
                  <rect x={chart.x} y={chart.y} width={chart.w} height={chart.h} rx="6" />
                </clipPath>
              </defs>

              {/* cuerdas y tachuelas */}
              <Rope x={portrait ? 130 : 200} y1={-10} y2={46} />
              <Rope x={W - (portrait ? 130 : 200)} y1={-10} y2={46} />

              {/* pergamino */}
              <path d={paper} fill="url(#mm-parch)" stroke="#2a190b" strokeWidth="3" strokeLinejoin="round" />
              <g clipPath="url(#mm-paperclip)">
                <path d={fibers} stroke="rgba(110,70,20,0.18)" strokeWidth="1.2" fill="none" />
                {scorch.map((s, i) => (
                  <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill="#3a2410" opacity={s.o} filter="url(#mm-blur)" />
                ))}
                <rect width={W} height={H} fill="url(#mm-burn)" />
              </g>

              {/* carta: mar con cuadrícula */}
              <rect x={chart.x} y={chart.y} width={chart.w} height={chart.h} rx="6" fill="url(#mm-sea)" stroke={INK} strokeWidth="3" />
              <g clipPath="url(#mm-chartclip)">
                <rect x={chart.x} y={chart.y} width={chart.w} height={chart.h} fill="url(#mm-seaVig)" />
                {Array.from({ length: cols - 1 }, (_, i) => {
                  const x = chart.x + ((i + 1) * chart.w) / cols;
                  return <line key={"c" + i} x1={x} y1={chart.y} x2={x} y2={chart.y + chart.h} stroke="rgba(30,50,60,0.32)" strokeWidth="1.2" />;
                })}
                {Array.from({ length: rows - 1 }, (_, i) => {
                  const y = chart.y + ((i + 1) * chart.h) / rows;
                  return <line key={"r" + i} x1={chart.x} y1={y} x2={chart.x + chart.w} y2={y} stroke="rgba(30,50,60,0.32)" strokeWidth="1.2" />;
                })}
                {/* oleaje dibujado a tinta */}
                {[[0.12, 0.2], [0.86, 0.16], [0.07, 0.62], [0.9, 0.58], [0.5, 0.9], [0.22, 0.88], [0.78, 0.9], [0.5, 0.1]].map(([fx, fy], i) => (
                  <path key={i} d={`M${chart.x + fx * chart.w} ${chart.y + fy * chart.h}q10 -9 20 0t20 0t20 0M${chart.x + fx * chart.w + 12} ${chart.y + fy * chart.h + 14}q10 -9 20 0t20 0`} fill="none" stroke="rgba(30,50,60,0.45)" strokeWidth="2" strokeLinecap="round" />
                ))}
              </g>
              {/* letras y números de la cuadrícula */}
              {Array.from({ length: cols }, (_, i) => (
                <text key={"l" + i} x={chart.x + ((i + 0.5) * chart.w) / cols} y={chart.y - 14} textAnchor="middle" fontSize="24" fill={INK} style={{ fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
                  {letters[i]}
                </text>
              ))}
              {Array.from({ length: rows }, (_, i) => (
                <text key={"n" + i} x={chart.x - 20} y={chart.y + ((i + 0.5) * chart.h) / rows + 8} textAnchor="middle" fontSize="24" fill={INK} style={{ fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
                  {i + 1}
                </text>
              ))}

              {/* rutas punteadas desde la entrada → diamante → salas */}
              <path d={`M${cx} ${chart.y + chart.h + 6}L${cx} ${cy + 168}`} stroke={INK} strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" fill="none" />
              {layout.map((p) => {
                const mx = (p.x + cx) / 2 + (p.y < cy ? -26 : 26);
                const my = (p.y + cy) / 2 - 22;
                return <path key={p.hall.id} d={`M${cx} ${cy}Q${mx} ${my} ${p.x} ${p.y}`} stroke={INK} strokeWidth="2.6" strokeDasharray="1 11" strokeLinecap="round" fill="none" opacity="0.8" />;
              })}

              {/* isla central: el diamante */}
              <g>
                <circle cx={cx} cy={cy} r="104" fill="none" stroke={INK} strokeWidth="5" strokeDasharray="210 26 60 26 150 30" strokeLinecap="round" transform={`rotate(-20 ${cx} ${cy})`} />
                <path d={blob(cx, cy, 78, 3, 12, 0.22)} fill="url(#mm-sand)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
                <path d={blob(cx, cy, 52, 5, 10, 0.2)} fill="rgba(120,160,110,0.4)" stroke={INK_SOFT} strokeWidth="1.5" />
                <g filter="url(#mm-glow)" transform={`translate(${cx} ${cy - 4})`}>
                  <path d="M-30 -22h60l18 24-48 58-48-58z" fill={gemLight} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
                  <path d="M-48 2h96M-16 2l16 54 16-54M-30 -22l14 24M30 -22l-14 24M-16 2l16-24 16 24" fill="none" stroke={gem} strokeWidth="2" />
                </g>
                <text x={cx} y={cy + 118} textAnchor="middle" fontSize={portrait ? 24 : 30} fill={INK} stroke="rgba(240,222,176,0.85)" strokeWidth="5" paintOrder="stroke" style={{ fontFamily: "var(--font-display)", letterSpacing: "0.12em" }}>
                  EL DIAMANTE
                </text>
                <text x={cx} y={cy + 142} textAnchor="middle" fontSize="19" fill={INK} stroke="rgba(240,222,176,0.85)" strokeWidth="4" paintOrder="stroke" style={{ fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
                  estás aquí
                </text>
              </g>

              {/* salas = islas */}
              {layout.map((p, i) => {
                const shop = p.hall.id === "tienda";
                const on = hover === p.hall.id;
                return (
                  <motion.g
                    key={p.hall.id}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: on ? 1.06 : 1 }}
                    transition={{ delay: 0.25 + i * 0.07, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: `${p.x}px ${p.y}px`, cursor: "pointer" }}
                    onClick={() => go(p.hall.href)}
                    onPointerEnter={() => setHover(p.hall.id)}
                    onPointerLeave={() => setHover(null)}
                    onKeyDown={(e) => e.key === "Enter" && go(p.hall.href)}
                    role="link"
                    tabIndex={0}
                    aria-label={`Sala ${p.hall.n}: ${p.hall.title}`}
                  >
                    {/* anillo de tinta, como el remolino de las islas del mapa de Sea of Thieves */}
                    <circle cx={p.x} cy={p.y} r={p.r + 30} fill="none" stroke={shop ? "#8a5a00" : INK} strokeWidth="5.5" strokeDasharray={`${p.r * 3.2} 22 ${p.r * 1.4} 20`} strokeLinecap="round" transform={`rotate(${i * 47} ${p.x} ${p.y})`} />
                    <circle cx={p.x} cy={p.y} r={p.r + 46} fill="transparent" />
                    <path d={blob(p.x, p.y, p.r, 40 + i * 9, 11, 0.38)} fill="url(#mm-sand)" stroke={INK} strokeWidth="3" strokeLinejoin="round" filter={on ? "url(#mm-glow)" : undefined} />
                    <path d={blob(p.x, p.y, p.r * 0.62, 70 + i * 5, 9, 0.32)} fill={shop ? "rgba(214,170,60,0.55)" : "rgba(118,160,108,0.5)"} stroke={INK_SOFT} strokeWidth="1.4" />
                    {/* detalles a tinta: montes y palmeras */}
                    <path d={`M${p.x - 18} ${p.y + 6}l9 -16l9 16M${p.x + 4} ${p.y + 12}l8 -14l8 14`} fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
                    <path d={`M${p.x + 22} ${p.y - 14}v-12M${p.x + 22} ${p.y - 26}q-9 2 -13 9M${p.x + 22} ${p.y - 26}q9 2 13 9`} fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
                    {/* número de sala */}
                    <circle cx={p.x} cy={p.y - p.r + 4} r="17" fill="#f3e2b3" stroke={INK} strokeWidth="2.6" />
                    <text x={p.x} y={p.y - p.r + 11} textAnchor="middle" fontSize="19" fontWeight="700" fill={INK} style={{ fontFamily: "var(--font-display)" }}>{p.hall.n}</text>
                    {shop && (
                      <g>
                        <path d={`M${p.x - p.r * 0.9} ${p.y - 6}L${p.x + p.r * 0.9} ${p.y + 20}`} stroke="#140d00" strokeWidth="15" strokeLinecap="butt" />
                        <path d={`M${p.x - p.r * 0.9} ${p.y - 6}L${p.x + p.r * 0.9} ${p.y + 20}`} stroke="#f2b723" strokeWidth="11" strokeLinecap="butt" strokeDasharray="12 9" />
                        <path d={`M${p.x + p.r * 0.9} ${p.y - 8}L${p.x - p.r * 0.9} ${p.y + 22}`} stroke="#140d00" strokeWidth="15" strokeLinecap="butt" />
                        <path d={`M${p.x + p.r * 0.9} ${p.y - 8}L${p.x - p.r * 0.9} ${p.y + 22}`} stroke="#f2b723" strokeWidth="11" strokeLinecap="butt" strokeDasharray="12 9" />
                      </g>
                    )}
                    {/* nombre */}
                    <text x={p.lx} y={p.ly} textAnchor="middle" fontSize={portrait ? 28 : 31} fill={INK} stroke="rgba(240,222,176,0.9)" strokeWidth="6" paintOrder="stroke" style={{ fontFamily: "var(--font-display)", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                      {p.hall.title}
                    </text>
                    <text x={p.lx} y={p.ly + 24} textAnchor="middle" fontSize={portrait ? 21 : 20} fill={INK} stroke="rgba(240,222,176,0.9)" strokeWidth="5" paintOrder="stroke" style={{ fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
                      {shop && !SHOP_OPEN ? "Próximamente" : p.hall.sub}
                    </text>
                    {shop && !SHOP_OPEN && (
                      <g transform={`translate(${p.x + p.r * 1.05} ${p.y - p.r + 24}) rotate(10)`}>
                        <rect x="-44" y="-14" width="88" height="28" fill="#f2b723" stroke={INK} strokeWidth="2.4" />
                        <text y="7" textAnchor="middle" fontSize="16" fontWeight="800" fill={INK} style={{ fontFamily: "var(--font-display)", letterSpacing: "0.12em" }}>PRONTO</text>
                      </g>
                    )}
                  </motion.g>
                );
              })}

              {/* entrada: galeón y rótulo */}
              <Galleon x={cx} y={chart.y + chart.h - 64} s={portrait ? 0.9 : 1} />
              <text x={cx} y={chart.y + chart.h - 14} textAnchor="middle" fontSize="22" fill={INK} stroke="rgba(190,220,228,0.9)" strokeWidth="5" paintOrder="stroke" style={{ fontFamily: "var(--font-display)", letterSpacing: "0.3em" }}>ENTRADA</text>

              <Compass x={portrait ? 380 : 1085} y={portrait ? 395 : 618} s={portrait ? 0.74 : 0.7} />

              {/* cartela del título */}
              <g transform={`translate(${W / 2} ${portrait ? 78 : 76})`}>
                <path d={`M${-(portrait ? 300 : 360)} -34L${portrait ? 300 : 360} -34L${(portrait ? 300 : 360) + 26} 0L${portrait ? 300 : 360} 34L${-(portrait ? 300 : 360)} 34L${-(portrait ? 300 : 360) - 26} 0Z`} fill="#2a1d10" stroke="#c9a15f" strokeWidth="3" />
                <text y="13" textAnchor="middle" fontSize={portrait ? 34 : 42} fill="#f3e2b3" style={{ fontFamily: "var(--font-display)", letterSpacing: "0.2em" }}>MAPA DEL MUSEO</text>
              </g>
              <text x={W / 2} y={H - 66} textAnchor="middle" fontSize="22" fill="#f6ead0" stroke="#2a190b" strokeWidth="5" paintOrder="stroke" style={{ fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
                Toca una isla para viajar a esa sala
              </text>

              {/* tachuelas en las esquinas */}
              <Stud x={chart.x - 36} y={chart.y - 42} />
              <Stud x={chart.x + chart.w + 36} y={chart.y - 42} />
              <Stud x={chart.x - 36} y={chart.y + chart.h + 42} />
              <Stud x={chart.x + chart.w + 36} y={chart.y + chart.h + 42} />
            </svg>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
