"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls, useMotionValue, useSpring, type MotionValue } from "framer-motion";
import { ALBUMS, SINGLES, art, fmtDate, listenLinks, type Album } from "@/lib/data";
import Tracklist from "./Tracklist";
import { Gem, Icon } from "./Icons";

const HITS_TO_BREAK = 4;

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Shard = { pts: string; cx: number; cy: number; light: number; spin: number };

/** Triangula el cristal en esquirlas deterministas (misma forma en servidor y cliente). */
function makeShards(seed: number): Shard[] {
  const r = rng(seed);
  const n = 5;
  const grid: [number, number][][] = [];
  for (let i = 0; i < n; i++) {
    grid.push([]);
    for (let j = 0; j < n; j++) {
      const edge = i === 0 || j === 0 || i === n - 1 || j === n - 1;
      const jx = edge && (j === 0 || j === n - 1) ? 0 : (r() - 0.5) * 18;
      const jy = edge && (i === 0 || i === n - 1) ? 0 : (r() - 0.5) * 18;
      grid[i].push([(j * 100) / (n - 1) + jx, (i * 100) / (n - 1) + jy]);
    }
  }
  const out: Shard[] = [];
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j], d = grid[i + 1][j + 1];
      const tris = (i + j) % 2 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]];
      for (const t of tris) {
        out.push({
          pts: t.map((p) => p.join(",")).join(" "),
          cx: (t[0][0] + t[1][0] + t[2][0]) / 3,
          cy: (t[0][1] + t[1][1] + t[2][1]) / 3,
          light: 12 + r() * 24,
          spin: (r() - 0.5) * 220,
        });
      }
    }
  }
  return out;
}

function crackPaths(x: number, y: number, seed: number): string[] {
  const r = rng(seed);
  const rays = 5 + Math.floor(r() * 3);
  return Array.from({ length: rays }, (_, k) => {
    let a = (k / rays) * Math.PI * 2 + r() * 0.6;
    let px = x, py = y;
    let d = `M${px.toFixed(1)} ${py.toFixed(1)}`;
    for (let s = 0; s < 3; s++) {
      const len = 5 + r() * 10;
      a += (r() - 0.5) * 0.8;
      px += Math.cos(a) * len;
      py += Math.sin(a) * len;
      d += ` L${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    return d;
  });
}

function Cover({ album, revealed }: { album: Album; revealed: boolean }) {
  return (
    <motion.div
      className="absolute inset-0"
      initial={false}
      animate={{ scale: revealed ? 1 : 1.18, filter: revealed ? "brightness(1)" : "brightness(0.5)" }}
      transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art(album.cover)} alt={`Portada de ${album.title}`} referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" />
    </motion.div>
  );
}

type Spark = { id: number; x: number; y: number; dx: number; dy: number };

function Crystal({
  album,
  index,
  revealed,
  onBreak,
  onStrike,
  onOpen,
}: {
  album: Album;
  index: number;
  revealed: boolean;
  onBreak: () => void;
  onStrike: () => void;
  onOpen: () => void;
}) {
  const shards = useMemo(() => makeShards(index * 97 + 13), [index]);
  const [hits, setHits] = useState(0);
  const [cracks, setCracks] = useState<string[]>([]);
  const [impact, setImpact] = useState({ x: 50, y: 50 });
  const [sparks, setSparks] = useState<Spark[]>([]);
  const shake = useAnimationControls();
  const sparkId = useRef(0);

  const strike = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (revealed) {
      onOpen();
      return;
    }
    onStrike();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const next = hits + 1;
    setHits(next);
    setImpact({ x, y });
    setCracks((c) => [...c, ...crackPaths(x, y, next * 31 + index)]);
    const burst = Array.from({ length: 10 }, () => {
      const a = Math.random() * Math.PI * 2;
      const v = 30 + Math.random() * 60;
      return { id: sparkId.current++, x, y, dx: Math.cos(a) * v, dy: Math.sin(a) * v - 20 };
    });
    setSparks((s) => [...s, ...burst]);
    setTimeout(() => setSparks((s) => s.filter((p) => !burst.includes(p))), 700);
    navigator.vibrate?.(next >= HITS_TO_BREAK ? [20, 40, 60] : 12);
    shake.start({ x: [0, -7, 6, -4, 2, 0], rotate: [0, -1, 1, -0.5, 0], transition: { duration: 0.35 } });
    if (next >= HITS_TO_BREAK) onBreak();
  };

  return (
    <div className="flex min-h-0 items-center gap-3 @md:gap-5">
      <motion.div animate={shake} className="relative w-[clamp(3.8rem,22vw,5.6rem)] shrink-0 @md:w-[clamp(6rem,12vw,8rem)]">
        <button
          type="button"
          onPointerDown={strike}
          aria-label={revealed ? `Ver tracklist de ${album.title}` : `Picar cristal ${index + 1}, ${HITS_TO_BREAK - hits} golpes restantes`}
          className="relative block aspect-square w-full touch-manipulation overflow-hidden rounded-xl border border-ice/20 bg-abyss shadow-[0_18px_40px_-24px_rgba(169,205,245,0.6)] select-none"
        >
          <Cover album={album} revealed={revealed} />

          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full">
            <defs>
              <linearGradient id={`gl${index}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
                <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
                <stop offset="1" stopColor="#a9cdf5" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            {shards.map((s, i) => {
              const dx = (s.cx - impact.x) * 1.8 + (s.cx - 50) * 0.6;
              const dy = (s.cy - impact.y) * 1.8 + 45;
              const dist = Math.hypot(s.cx - impact.x, s.cy - impact.y);
              return (
                <motion.polygon
                  key={i}
                  points={s.pts}
                  fill={`hsl(212 38% ${s.light}%)`}
                  stroke="rgba(210,230,255,0.45)"
                  strokeWidth={0.8}
                  vectorEffect="non-scaling-stroke"
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                  initial={false}
                  animate={revealed ? { x: dx, y: dy, rotate: s.spin, opacity: 0, scale: 0.6 } : { x: 0, y: 0, rotate: 0, opacity: 0.94, scale: 1 }}
                  transition={revealed ? { duration: 0.9, delay: dist * 0.004, ease: [0.3, 0.1, 0.4, 1] } : { duration: 0.6 }}
                />
              );
            })}
            {!revealed && <rect width="100" height="100" fill={`url(#gl${index})`} />}
            <AnimatePresence>
              {!revealed &&
                cracks.map((d, i) => (
                  <motion.path
                    key={i}
                    d={d}
                    fill="none"
                    stroke="white"
                    strokeWidth={1.4}
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 1 }}
                    animate={{ pathLength: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    style={{ filter: "drop-shadow(0 0 2px #a9cdf5)" }}
                  />
                ))}
            </AnimatePresence>
          </svg>

          {sparks.map((p) => (
            <motion.span
              key={p.id}
              className="pointer-events-none absolute size-1.5 rotate-45 bg-white shadow-[0_0_8px_#a9cdf5]"
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              animate={{ x: p.dx, y: p.dy + 40, opacity: 0, scale: 0.3 }}
              transition={{ duration: 0.65, ease: "easeOut" }}
            />
          ))}

          {!revealed && (
            <span className="pointer-events-none absolute inset-x-0 bottom-1.5 flex justify-center gap-1 @md:bottom-3 @md:gap-1.5">
              {Array.from({ length: HITS_TO_BREAK }, (_, i) => (
                <span key={i} className={`size-1.5 rotate-45 border border-white/70 transition-colors @md:size-2 ${i < hits ? "bg-gold border-gold" : ""}`} />
              ))}
            </span>
          )}
        </button>
      </motion.div>

      <div className="min-w-0 flex-1 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          {revealed ? (
            <motion.div key="on" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <h3 className="line-clamp-2 font-display text-[0.7rem] font-bold uppercase leading-tight tracking-tight @md:text-base">{album.title}</h3>
              <p className="mt-0.5 font-mono text-[0.55rem] uppercase tracking-[0.14em] text-ice/55 @md:text-[0.62rem]">
                {album.year} · <span className="hidden @md:inline">{album.kind} · </span>
                {album.tracks.length} temas
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={onOpen}
                  aria-label={`Ver tracklist de ${album.title}`}
                  className="inline-flex min-h-9 min-w-9 items-center justify-center gap-1.5 rounded-full bg-gold px-2 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-[#041026] @md:px-4"
                >
                  <Icon.play className="size-3.5" />
                  <span className="hidden @md:inline">Tracklist</span>
                </button>
                <a href={album.apple} target="_blank" rel="noopener noreferrer" className="hidden">
                  Apple Music
                </a>
              </div>
            </motion.div>
          ) : (
            <motion.div key="off" exit={{ opacity: 0 }} className="font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ice/50 @md:text-xs">
              <p>Cristal {String(index + 1).padStart(2, "0")}</p>
              <p className="mt-0.5 text-ice/35">{hits === 0 ? "Toca para picar" : `${HITS_TO_BREAK - hits} golpes más`}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Cursor de lápiz endiamantado (solo con ratón). */
function PencilCursor({ x, y, visible, strikeKey }: { x: MotionValue<number>; y: MotionValue<number>; visible: boolean; strikeKey: number }) {
  const sx = useSpring(x, { stiffness: 900, damping: 50 });
  const sy = useSpring(y, { stiffness: 900, damping: 50 });
  return (
    <motion.div
      className="pointer-events-none fixed left-0 top-0 z-[80] hidden [@media(pointer:fine)]:block"
      style={{ x: sx, y: sy, opacity: visible ? 1 : 0 }}
    >
      <motion.svg
        key={strikeKey}
        width="22"
        height="66"
        viewBox="0 0 20 60"
        style={{ translateX: -10, translateY: -58, transformOrigin: "10px 58px" }}
        initial={{ rotate: 20 }}
        animate={{ rotate: [20, 4, 34] }}
        transition={{ duration: 0.22 }}
      >
        <defs>
          <linearGradient id="pb" x1="0" x2="1">
            <stop offset="0" stopColor="#5b7aa3" />
            <stop offset="0.5" stopColor="#e9f3ff" />
            <stop offset="1" stopColor="#4a6a8f" />
          </linearGradient>
        </defs>
        <rect x="4" y="0" width="12" height="38" rx="1.5" fill="url(#pb)" />
        <rect x="4" y="36" width="12" height="5" fill="#7fb8ff" />
        <polygon points="4,41 16,41 10,58" fill="#ffffff" />
        <path d="M4 41 L10 58 L16 41 M7 41 L10 58 L13 41" stroke="#a9cdf5" strokeWidth="0.6" fill="none" />
      </motion.svg>
    </motion.div>
  );
}

/** Vista 1: carrusel de cristales (un golpe tras otro hasta que el álbum sale a la luz). */
export function Albums() {
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [hover, setHover] = useState(false);
  const [strikeKey, setStrikeKey] = useState(0);
  const [round, setRound] = useState(0);
  const mx = useMotionValue(-100);
  const my = useMotionValue(-100);
  const scroller = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Album | null>(null);

  const reveal = (i: number) => setRevealed((s) => new Set(s).add(i));
  const done = revealed.size === ALBUMS.length;
  const slide = (dir: number) => scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.75, behavior: "smooth" });

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="glass flex items-center gap-2 p-2.5 @md:gap-5 @md:p-4">
        <span className="font-display text-xl font-bold">
          {revealed.size}
          <span className="text-ice/40">/{ALBUMS.length}</span>
        </span>
        {done && <span className="hidden flex-1 truncate text-center font-serif text-lg italic text-frost @md:block">Colección completa. Ya eres endiamantau.</span>}
        <div className={`h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-ice/10 ${done ? "@md:hidden" : ""}`}>
          <motion.div
            className="h-full bg-linear-to-r from-ice to-gold"
            animate={{ width: `${(revealed.size / ALBUMS.length) * 100}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
          />
        </div>
        <button type="button" className="btn btn-ghost min-h-10 px-2 text-[0.52rem] @md:px-3 @md:text-[0.6rem]" onClick={() => setRevealed(new Set(ALBUMS.map((_, i) => i)))}>
          Romper<span className="hidden @md:inline">&nbsp;todos</span>
        </button>
        <button
          type="button"
          className="btn btn-ghost min-h-10 px-2 text-[0.52rem] @md:px-3 @md:text-[0.6rem]"
          onClick={() => {
            setRevealed(new Set());
            setRound((r) => r + 1);
          }}
        >
          Reiniciar
        </button>
      </div>


      <div
        className="relative min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          mx.set(e.clientX);
          my.set(e.clientY);
        }}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
        onPointerLeave={() => setHover(false)}
      >
        <div className="grid min-h-0 grid-cols-2 content-start gap-x-3 gap-y-3 pb-2 @md:gap-x-8 @md:gap-y-4">
          {ALBUMS.map((a, i) => (
            <Crystal key={`${round}-${i}`} album={a} index={i} revealed={revealed.has(i)} onBreak={() => reveal(i)} onStrike={() => setStrikeKey((k) => k + 1)} onOpen={() => setOpen(a)} />
          ))}
        </div>
      </div>
            <AnimatePresence>{open && <Tracklist album={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </div>
  );
}

/** Vista 2: sencillos con su portada real (carrusel en móvil, rejilla en pantallas anchas). */
export function Singles() {
  return (
    <>
      {/* estrecho: carrusel de tarjetas */}
      <div className="flex h-full items-start gap-3 overflow-x-auto pb-2 [scrollbar-width:none] @lg:hidden">
        {SINGLES.map((s) => (
          <article key={s.id} className="w-36 shrink-0">
            <a href={s.apple} target="_blank" rel="noopener noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={art(s.cover, 300)} alt={`Portada de ${s.title}`} loading="lazy" referrerPolicy="no-referrer" className="aspect-square w-full rounded-xl border border-ice/15 object-cover" />
              <h3 className="mt-2 line-clamp-2 font-display text-[0.8rem] font-bold uppercase leading-tight tracking-tight">{s.title}</h3>
            </a>
            <p className="mt-0.5 truncate text-[0.65rem] text-ice/55">{s.feat ? `con ${s.feat}` : fmtDate(s.date)}</p>
            <span className="mt-1 flex">
              {listenLinks(s.title, s.apple).map((l) => {
                const I = l.label === "Spotify" ? Icon.spotify : l.label === "YouTube" ? Icon.youtube : Icon.applemusic;
                return (
                  <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.title} en ${l.label}`} className="grid size-9 place-items-center text-ice/70">
                    <I className="size-4" />
                  </a>
                );
              })}
            </span>
          </article>
        ))}
      </div>

      {/* ancho: rejilla de filas con portada */}
      <ol className="hidden content-start gap-x-8 @lg:grid @lg:grid-cols-2">
        {SINGLES.map((s, i) => (
          <li key={s.id} className="group relative flex items-center gap-3 overflow-hidden border-b border-ice/10 py-1.5">
            <span className="pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-ice/10 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            <span className="w-5 font-mono text-[0.65rem] text-gold">{String(i + 1).padStart(2, "0")}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art(s.cover, 200)} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-11 shrink-0 rounded-md object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-sm font-bold uppercase tracking-tight">{s.title}</span>
              <span className="block truncate text-xs text-ice/55">
                {s.feat ? `con ${s.feat} · ` : ""}
                {fmtDate(s.date)}
              </span>
            </span>
            <span className="flex">
              {listenLinks(s.title, s.apple).map((l) => {
                const I = l.label === "Spotify" ? Icon.spotify : l.label === "YouTube" ? Icon.youtube : Icon.applemusic;
                return (
                  <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.title} en ${l.label}`} className="grid size-9 place-items-center rounded-full text-ice/60 transition-colors hover:bg-gold/20 hover:text-white">
                    <I className="size-4" />
                  </a>
                );
              })}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
