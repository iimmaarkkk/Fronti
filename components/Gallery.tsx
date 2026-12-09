"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GALLERY, type GalleryItem } from "@/lib/data";
import { Icon } from "./Icons";
import Portal from "./Portal";

// duración y sentido de cada columna: alternan arriba/abajo a ritmos distintos
const LANES = [
  { dir: "up", dur: 48 },
  { dir: "down", dur: 62 },
  { dir: "up", dur: 55 },
  { dir: "down", dur: 70 },
];

/** Pieza del collage: sigue al cursor con inclinación 3D y brillo, y ofrece ampliarla. */
function Tile({ g, onOpen }: { g: GalleryItem; onOpen: (g: GalleryItem) => void }) {
  const ref = useRef<HTMLButtonElement>(null);

  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(700px) rotateY(${(x - 0.5) * 16}deg) rotateX(${(0.5 - y) * 16}deg) scale(1.06)`;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };
  const leave = () => {
    if (ref.current) ref.current.style.transform = "";
  };

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onOpen(g)}
      onPointerMove={move}
      onPointerLeave={leave}
      aria-label={`Ampliar ${g.type}: ${g.title}`}
      className="group relative z-0 mb-3 block w-full overflow-hidden rounded-2xl border border-ice/15 bg-abyss text-left transition-[transform,box-shadow] duration-150 ease-out will-change-transform hover:z-10 hover:border-gold/60 hover:shadow-[0_24px_50px_-20px_rgba(127,184,255,0.55)] md:mb-4"
      style={{ aspectRatio: "1/1" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={g.src} alt={g.title} loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-110" />
      <div className="absolute inset-0 bg-linear-to-t from-void/85 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-100" />
      {/* reflejo que sigue al cursor */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        style={{ background: "radial-gradient(circle at var(--mx,50%) var(--my,50%), rgba(255,255,255,0.28), transparent 55%)" }}
      />
      {g.type === "video" && (
        <span className="absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-void/50 transition-colors group-hover:bg-gold/70">
          <Icon.play className="size-4 text-white" />
        </span>
      )}
      {/* aviso de ampliar */}
      <span className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/40 bg-void/70 px-3 py-1.5 font-mono text-[0.58rem] uppercase tracking-[0.2em] text-white opacity-0 transition-all duration-200 group-hover:opacity-100 max-md:hidden" aria-hidden>
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
        Ampliar
      </span>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3">
        <span className="truncate font-display text-[0.7rem] font-bold uppercase tracking-tight sm:text-xs">{g.title}</span>
        <span className="font-mono text-[0.55rem] uppercase tracking-[0.2em] text-ice/70">{g.type}</span>
      </div>
    </button>
  );
}

export default function Gallery() {
  const [open, setOpen] = useState<number | null>(null);
  const [cols, setCols] = useState(2);
  const lanes = LANES.slice(0, cols);
  const columns = lanes.map((_, k) => GALLERY.filter((_, i) => i % cols === k));
  const item = open != null ? GALLERY[open] : null;

  // reparte todas las fotos entre las columnas que caben en el panel
  const wrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width;
      setCols(w < 520 ? 2 : w < 760 ? 3 : 4);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const step = useCallback((d: number) => setOpen((i) => (i == null ? i : (i + d + GALLERY.length) % GALLERY.length)), []);

  useEffect(() => {
    if (open == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, step]);

  const openItem = (g: GalleryItem) => setOpen(GALLERY.findIndex((x) => x.id === g.id));

  return (
    <>
      <div
        ref={wrapRef}
        className="collage-wrap relative h-full min-h-[16rem] overflow-hidden"
        style={{ maskImage: "linear-gradient(transparent, #000 12%, #000 88%, transparent)", WebkitMaskImage: "linear-gradient(transparent, #000 12%, #000 88%, transparent)" }}
      >
        <div className="grid h-full gap-3 md:gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {lanes.map((lane, k) => (
            <div key={k} className="min-w-0">
              <div className="collage-col" data-dir={lane.dir} style={{ "--dur": `${lane.dur}s` } as React.CSSProperties}>
                {/* 4 copias: la animación recorre la mitad y vuelve sin salto */}
                {[0, 1, 2, 3].map((copy) =>
                  columns[k].map((g) => (
                    <div key={`${copy}-${g.id}`} aria-hidden={copy > 0 || undefined} inert={copy > 0 || undefined}>
                      <Tile g={g} onOpen={openItem} />
                    </div>
                  )),
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {item && (
          <Portal>
            <motion.div
              className="fixed inset-0 z-[90] grid place-items-center bg-void/92 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(null)}
              role="dialog"
              aria-modal="true"
              aria-label={item.title}
            >
              <button className="absolute right-4 top-4 grid size-12 place-items-center rounded-full border border-ice/25 bg-void/60" onClick={() => setOpen(null)} aria-label="Cerrar">
                <Icon.close className="size-5" />
              </button>
              {[-1, 1].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(d);
                  }}
                  aria-label={d < 0 ? "Anterior" : "Siguiente"}
                  className={`absolute top-1/2 z-10 grid size-12 -translate-y-1/2 place-items-center rounded-full border border-ice/25 bg-void/70 text-lg text-champagne transition-colors hover:border-gold ${d < 0 ? "left-2 sm:left-6" : "right-2 sm:right-6"}`}
                >
                  {d < 0 ? "‹" : "›"}
                </button>
              ))}
              <motion.div key={item.id} initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.3 }} className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.src} alt={item.title} referrerPolicy="no-referrer" className="mx-auto max-h-[66dvh] w-auto max-w-full rounded-2xl border border-ice/15 object-contain shadow-[0_40px_100px_-30px_rgba(127,184,255,0.45)]" />
                <p className="mt-4 text-center font-display text-sm font-bold uppercase tracking-[0.12em] text-champagne">{item.title}</p>
                <p className="mt-1 text-center font-mono text-[0.6rem] uppercase tracking-[0.25em] text-ice/55">
                  {(open ?? 0) + 1} / {GALLERY.length}
                </p>
                <div className="mt-4 flex justify-center">
                  <a href={item.href} target="_blank" rel="noopener noreferrer" className="btn btn-solid">
                    {item.type === "video" ? <Icon.youtube className="size-4" /> : <Icon.arrow className="size-4" />} {item.hrefLabel}
                  </a>
                </div>
              </motion.div>
            </motion.div>
          </Portal>
        )}
      </AnimatePresence>
    </>
  );
}
