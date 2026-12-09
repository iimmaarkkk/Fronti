"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HALLS, type Hall } from "@/lib/museum";
import { sound } from "@/lib/sound";
import { SHOP_OPEN } from "@/lib/flags";
import { gemHue, hallGo, stage, useStage } from "@/lib/stage";

/* ---------------------------------------------------------------
   Mapa del museo: una carta de navegación con el flow de la web (vidrio oscuro, hielo y azul, cuadrícula fina, anillos
   de luz y rutas punteadas). Cada sala es una isla de cristal: se pulsa para viajar. El diamante del centro es "estás aquí".
---------------------------------------------------------------- */

const ICE = "#a9cdf5";
const FROST = "#eef5ff";
const BLUE = "#7fb8ff";
const VOID = "#02040a";
const LINE = "rgba(169,205,245,0.55)";
const LINE_SOFT = "rgba(169,205,245,0.22)";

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

/** marca de esquina del marco (como un visor) */
function Corner({ x, y, dx, dy }: { x: number; y: number; dx: 1 | -1; dy: 1 | -1 }) {
  return <path d={`M${x} ${y + dy * 26}V${y}H${x + dx * 26}`} fill="none" stroke={ICE} strokeWidth="2.5" strokeLinecap="square" />;
}

/** rosa de los vientos minimalista con un diamante en el centro */
function Compass({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="64" fill="rgba(127,184,255,0.06)" stroke={LINE} strokeWidth="1.6" />
      <circle r="50" fill="none" stroke={LINE_SOFT} strokeWidth="1" strokeDasharray="2 6" />
      {Array.from({ length: 24 }, (_, i) => (
        <line key={i} x1="0" y1="-58" x2="0" y2={i % 6 === 0 ? -70 : -64} stroke={LINE} strokeWidth="1.3" transform={`rotate(${i * 15})`} />
      ))}
      <path d="M0 -92 L8 -8 L0 0 L-8 -8Z" fill={FROST} />
      <path d="M0 92 L8 8 L0 0 L-8 8Z" fill="rgba(169,205,245,0.35)" />
      <path d="M92 0 L8 8 L0 0 L8 -8Z" fill="rgba(169,205,245,0.35)" />
      <path d="M-92 0 L-8 8 L0 0 L-8 -8Z" fill="rgba(169,205,245,0.35)" />
      <path d="M0 -13 L11 -5 L0 13 L-11 -5Z" fill={VOID} stroke={BLUE} strokeWidth="1.6" />
      <text y="-104" textAnchor="middle" fontSize="24" fontWeight="700" fill={FROST} style={{ fontFamily: "var(--font-display)" }}>N</text>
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

  const stars = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: 60 }, () => ({ x: 50 + r() * (W - 100), y: 50 + r() * (H - 100), s: 0.8 + r() * 1.8, o: 0.15 + r() * 0.5 }));
  }, [W, H]);

  const chart = { x: 96, y: portrait ? 150 : 138, w: W - 192, h: H - (portrait ? 290 : 262) };
  const cols = portrait ? 8 : 14;
  const rows = portrait ? 12 : 9;
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const halo = { stroke: VOID, paintOrder: "stroke" } as const;

  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-label="Mapa del museo" className="fixed inset-0 z-[70] flex flex-col bg-[#02040a]/90 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          <button type="button" aria-label="Cerrar mapa" className="absolute inset-0 cursor-default" onClick={close} />
          <button type="button" onClick={close} aria-label="Cerrar" className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-20 grid size-11 place-items-center rounded-full border border-gold/40 bg-black/50 text-xl text-champagne transition-colors hover:border-gold">✕</button>

          <motion.div
            className="relative z-10 flex min-h-0 flex-1 items-center justify-center p-2 sm:p-5"
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <svg viewBox={`0 0 ${W} ${H}`} className="max-h-full max-w-full" style={{ width: "100%", height: "100%", filter: "drop-shadow(0 30px 60px rgba(0,0,0,0.8))" }}>
              <defs>
                <linearGradient id="mm-panel" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#07101f" />
                  <stop offset="1" stopColor="#030610" />
                </linearGradient>
                <linearGradient id="mm-sea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#0b1a33" />
                  <stop offset="0.55" stopColor="#081326" />
                  <stop offset="1" stopColor="#050c1a" />
                </linearGradient>
                <radialGradient id="mm-aura" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor={gem} stopOpacity="0.28" />
                  <stop offset="0.5" stopColor={BLUE} stopOpacity="0.08" />
                  <stop offset="1" stopColor={BLUE} stopOpacity="0" />
                </radialGradient>
                <radialGradient id="mm-seaVig" cx="50%" cy="50%" r="75%">
                  <stop offset="0.55" stopColor={VOID} stopOpacity="0" />
                  <stop offset="1" stopColor={VOID} stopOpacity="0.6" />
                </radialGradient>
                <linearGradient id="mm-glass" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#173055" />
                  <stop offset="1" stopColor="#0a1730" />
                </linearGradient>
                <filter id="mm-glow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="6" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <clipPath id="mm-chartclip">
                  <rect x={chart.x} y={chart.y} width={chart.w} height={chart.h} rx="4" />
                </clipPath>
              </defs>

              {/* marco de cristal */}
              <rect x="34" y="20" width={W - 68} height={H - 40} rx="6" fill="url(#mm-panel)" stroke={LINE_SOFT} strokeWidth="1.5" />
              <Corner x={34} y={20} dx={1} dy={1} />
              <Corner x={W - 34} y={20} dx={-1} dy={1} />
              <Corner x={34} y={H - 20} dx={1} dy={-1} />
              <Corner x={W - 34} y={H - 20} dx={-1} dy={-1} />

              {/* carta: mar oscuro con cuadrícula fina */}
              <rect x={chart.x} y={chart.y} width={chart.w} height={chart.h} rx="4" fill="url(#mm-sea)" stroke={LINE} strokeWidth="1.8" />
              <g clipPath="url(#mm-chartclip)">
                <ellipse cx={cx} cy={cy} rx={chart.w * 0.42} ry={chart.h * 0.46} fill="url(#mm-aura)" />
                <rect x={chart.x} y={chart.y} width={chart.w} height={chart.h} fill="url(#mm-seaVig)" />
                {stars.map((s, i) => (
                  <circle key={i} cx={s.x} cy={s.y} r={s.s} fill={FROST} opacity={s.o} />
                ))}
                {Array.from({ length: cols - 1 }, (_, i) => {
                  const x = chart.x + ((i + 1) * chart.w) / cols;
                  return <line key={"c" + i} x1={x} y1={chart.y} x2={x} y2={chart.y + chart.h} stroke="rgba(169,205,245,0.1)" strokeWidth="1" />;
                })}
                {Array.from({ length: rows - 1 }, (_, i) => {
                  const y = chart.y + ((i + 1) * chart.h) / rows;
                  return <line key={"r" + i} x1={chart.x} y1={y} x2={chart.x + chart.w} y2={y} stroke="rgba(169,205,245,0.1)" strokeWidth="1" />;
                })}
                {/* oleaje, líneas de luz */}
                {[[0.12, 0.2], [0.86, 0.16], [0.07, 0.62], [0.9, 0.58], [0.5, 0.9], [0.22, 0.88], [0.78, 0.9], [0.5, 0.1]].map(([fx, fy], i) => (
                  <path key={i} d={`M${chart.x + fx * chart.w} ${chart.y + fy * chart.h}q10 -9 20 0t20 0t20 0`} fill="none" stroke="rgba(169,205,245,0.28)" strokeWidth="1.6" strokeLinecap="round" />
                ))}
              </g>
              {/* letras y números de la cuadrícula */}
              {Array.from({ length: cols }, (_, i) => (
                <text key={"l" + i} x={chart.x + ((i + 0.5) * chart.w) / cols} y={chart.y - 14} textAnchor="middle" fontSize="20" fill={ICE} opacity="0.75" style={{ fontFamily: "var(--font-display)", letterSpacing: "0.1em" }}>
                  {letters[i]}
                </text>
              ))}
              {Array.from({ length: rows }, (_, i) => (
                <text key={"n" + i} x={chart.x - 22} y={chart.y + ((i + 0.5) * chart.h) / rows + 7} textAnchor="middle" fontSize="20" fill={ICE} opacity="0.75" style={{ fontFamily: "var(--font-display)" }}>
                  {i + 1}
                </text>
              ))}

              {/* rutas punteadas desde la entrada → diamante → salas */}
              <path d={`M${cx} ${chart.y + chart.h + 2}L${cx} ${cy + 168}`} stroke={BLUE} strokeWidth="2.4" strokeDasharray="2 10" strokeLinecap="round" fill="none" opacity="0.8" />
              {layout.map((p) => {
                const mx = (p.x + cx) / 2 + (p.y < cy ? -26 : 26);
                const my = (p.y + cy) / 2 - 22;
                const hot = hover === p.hall.id;
                return <path key={p.hall.id} d={`M${cx} ${cy}Q${mx} ${my} ${p.x} ${p.y}`} stroke={hot ? FROST : BLUE} strokeWidth={hot ? 3 : 2.2} strokeDasharray="1 11" strokeLinecap="round" fill="none" opacity={hot ? 1 : 0.55} />;
              })}

              {/* isla central: el diamante */}
              <g>
                <circle cx={cx} cy={cy} r="104" fill="none" stroke={LINE} strokeWidth="2" strokeDasharray="210 26 60 26 150 30" strokeLinecap="round" transform={`rotate(-20 ${cx} ${cy})`} />
                <circle cx={cx} cy={cy} r="124" fill="none" stroke={LINE_SOFT} strokeWidth="1" strokeDasharray="2 8" />
                <path d={blob(cx, cy, 78, 3, 12, 0.22)} fill="url(#mm-glass)" stroke={ICE} strokeWidth="2" strokeLinejoin="round" />
                <path d={blob(cx, cy, 52, 5, 10, 0.2)} fill="rgba(127,184,255,0.1)" stroke={LINE_SOFT} strokeWidth="1.2" />
                <g filter="url(#mm-glow)" transform={`translate(${cx} ${cy - 4})`}>
                  <path d="M-30 -22h60l18 24-48 58-48-58z" fill={gemLight} stroke={FROST} strokeWidth="2" strokeLinejoin="round" />
                  <path d="M-48 2h96M-16 2l16 54 16-54M-30 -22l14 24M30 -22l-14 24M-16 2l16-24 16 24" fill="none" stroke={gem} strokeWidth="2" />
                </g>
                <text x={cx} y={cy + 118} textAnchor="middle" fontSize={portrait ? 24 : 30} fill={FROST} strokeWidth="6" {...halo} style={{ fontFamily: "var(--font-display)", letterSpacing: "0.14em" }}>
                  EL DIAMANTE
                </text>
                <text x={cx} y={cy + 142} textAnchor="middle" fontSize="19" fill={ICE} strokeWidth="4" {...halo} style={{ fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
                  estás aquí
                </text>
              </g>

              {/* salas = islas de cristal */}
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
                    {/* anillo de luz alrededor de la isla */}
                    <circle cx={p.x} cy={p.y} r={p.r + 30} fill="none" stroke={on ? FROST : LINE} strokeWidth="2.4" strokeDasharray={`${p.r * 3.2} 22 ${p.r * 1.4} 20`} strokeLinecap="round" transform={`rotate(${i * 47} ${p.x} ${p.y})`} />
                    <circle cx={p.x} cy={p.y} r={p.r + 46} fill="transparent" />
                    <path d={blob(p.x, p.y, p.r, 40 + i * 9, 11, 0.38)} fill="url(#mm-glass)" stroke={on ? FROST : ICE} strokeWidth="2" strokeLinejoin="round" filter={on ? "url(#mm-glow)" : undefined} />
                    <path d={blob(p.x, p.y, p.r * 0.62, 70 + i * 5, 9, 0.32)} fill={shop ? "rgba(238,245,255,0.14)" : "rgba(127,184,255,0.12)"} stroke={LINE_SOFT} strokeWidth="1.2" />
                    {/* diamante pequeño en el centro de la isla */}
                    <path d={`M${p.x} ${p.y - 16}L${p.x + 14} ${p.y - 2}L${p.x} ${p.y + 18}L${p.x - 14} ${p.y - 2}Z`} fill={on ? gemLight : "rgba(169,205,245,0.18)"} stroke={FROST} strokeWidth="1.6" strokeLinejoin="round" />
                    <path d={`M${p.x - 14} ${p.y - 2}H${p.x + 14}M${p.x - 5} ${p.y - 2}L${p.x} ${p.y - 16}L${p.x + 5} ${p.y - 2}`} fill="none" stroke={ICE} strokeWidth="1" opacity="0.8" />
                    {/* número de sala */}
                    <circle cx={p.x} cy={p.y - p.r + 4} r="17" fill={VOID} stroke={ICE} strokeWidth="1.8" />
                    <text x={p.x} y={p.y - p.r + 11} textAnchor="middle" fontSize="19" fontWeight="700" fill={FROST} style={{ fontFamily: "var(--font-display)" }}>{p.hall.n}</text>
                    {/* nombre */}
                    <text x={p.lx} y={p.ly} textAnchor="middle" fontSize={portrait ? 28 : 31} fill={FROST} strokeWidth="6" {...halo} style={{ fontFamily: "var(--font-display)", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                      {p.hall.title}
                    </text>
                    <text x={p.lx} y={p.ly + 24} textAnchor="middle" fontSize={portrait ? 21 : 20} fill={ICE} strokeWidth="5" {...halo} style={{ fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
                      {shop && !SHOP_OPEN ? "Próximamente" : p.hall.sub}
                    </text>
                    {shop && !SHOP_OPEN && (
                      <g transform={`translate(${p.x + p.r * 1.05} ${p.y - p.r + 24}) rotate(8)`}>
                        <rect x="-44" y="-14" width="88" height="28" rx="2" fill={FROST} />
                        <text y="7" textAnchor="middle" fontSize="16" fontWeight="800" fill={VOID} style={{ fontFamily: "var(--font-display)", letterSpacing: "0.12em" }}>PRONTO</text>
                      </g>
                    )}
                  </motion.g>
                );
              })}

              {/* entrada */}
              <path d={`M${cx - 16} ${chart.y + chart.h - 62}L${cx} ${chart.y + chart.h - 40}L${cx + 16} ${chart.y + chart.h - 62}`} fill="none" stroke={FROST} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <text x={cx} y={chart.y + chart.h - 14} textAnchor="middle" fontSize="20" fill={ICE} strokeWidth="5" {...halo} style={{ fontFamily: "var(--font-display)", letterSpacing: "0.3em" }}>ENTRADA</text>

              <Compass x={portrait ? 380 : 1085} y={portrait ? 395 : 618} s={portrait ? 0.74 : 0.7} />

              {/* título */}
              <g transform={`translate(${W / 2} ${portrait ? 78 : 76})`}>
                <path d={`M${-(portrait ? 300 : 360)} -34L${portrait ? 300 : 360} -34L${(portrait ? 300 : 360) + 26} 0L${portrait ? 300 : 360} 34L${-(portrait ? 300 : 360)} 34L${-(portrait ? 300 : 360) - 26} 0Z`} fill="rgba(7,16,31,0.9)" stroke={ICE} strokeWidth="1.8" />
                <text y="13" textAnchor="middle" fontSize={portrait ? 34 : 42} fill={FROST} style={{ fontFamily: "var(--font-display)", letterSpacing: "0.2em" }}>MAPA DEL MUSEO</text>
              </g>
              <text x={W / 2} y={H - 66} textAnchor="middle" fontSize="22" fill={ICE} style={{ fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
                Toca una isla para viajar a esa sala
              </text>
            </svg>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
