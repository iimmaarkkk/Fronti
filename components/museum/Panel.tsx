"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import Footer from "@/components/Footer";
import { HALLS, neighbours, type Hall } from "@/lib/museum";
import { CartButton } from "@/components/shop/CartDrawer";
import { sound } from "@/lib/sound";
import { stage, useStage } from "@/lib/stage";

export type SlideDef = {
  id: string;
  label: string;
  /** mostrar solo en panel ancho o estrecho (p. ej. el tour junta radar y entrada si hay sitio) */
  when?: "wide" | "narrow";
  node: React.ReactNode;
  /** pestaña bloqueada hasta que se cumpla algo (p. ej. caja sin carrito) */
  disabled?: boolean;
};

type PanelInfo = { wide: boolean; active: string; goTo: (id: string) => void };
const PanelCtx = createContext<PanelInfo>({ wide: false, active: "", goTo: () => {} });
export const usePanel = () => useContext(PanelCtx);

const SIDE_VW = 0.56;
const SIDE_MAX = 900;
/** móvil: la hoja de contenido debe medir ≥ ~470 px; "peek" la baja para ver la vitrina */
const sheetNormal = (h: number) => Math.min(0.3, Math.max(0.1, 1 - Math.max(0.7, 470 / h)));
const SHEET_PEEK = 0.62;
const WIDE_PX = 720;

/**
 * Sala de la web: nada de scroll largo. El contenido se reparte en vistas que caben enteras
 * (pestañas, flechas del teclado) y las listas largas son carruseles horizontales.
 * · Móvil: hoja inferior; el asa la amplía o la reduce para ver más vitrina o más contenido.
 * · Escritorio: panel lateral derecho.
 */
export default function Panel({
  hall: id,
  eyebrow,
  title,
  lead,
  slides,
  onActive,
  request,
}: {
  hall: Hall["id"] | "tienda";
  eyebrow: string;
  title: string;
  lead: string;
  slides: SlideDef[];
  /** avisa de la pestaña activa (la tienda mueve la cámara con ella) */
  onActive?: (id: string) => void;
  /** petición externa de cambio de pestaña */
  request?: { id: string; n: number } | null;
}) {
  const isShop = id === "tienda";
  const hall = isShop ? { id: "tienda", href: "/tienda", n: "—", title: "Tienda" } : HALLS.find((h) => h.id === id)!;
  const { prev, next } = isShop ? { prev: HALLS[0], next: HALLS[0] } : neighbours(id as Hall["id"]);
  const phase = useStage((s) => s.phase);
  const box = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  const [peek, setPeek] = useState(false);
  const [vh, setVh] = useState(800);
  const top = peek ? SHEET_PEEK : sheetNormal(vh);
  const [activeId, setActiveId] = useState(slides[0].id);

  const visible = useMemo(() => slides.filter((s) => !s.when || s.when === (wide ? "wide" : "narrow")), [slides, wide]);
  const index = Math.max(0, visible.findIndex((s) => s.id === activeId));
  const active = visible[index];
  const goTo = useCallback((sid: string) => setActiveId(sid), []);
  useEffect(() => {
    if (request) setActiveId(request.id);
  }, [request]);
  useEffect(() => {
    onActive?.(active.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.id]);
  const step = useCallback(
    (d: number) => {
      let k = index;
      for (let i = 0; i < visible.length; i++) {
        k = (k + d + visible.length) % visible.length;
        if (!visible[k].disabled) break;
      }
      sound.click();
      setActiveId(visible[k].id);
    },
    [visible, index],
  );

  // ancho real del contenido: decide si hay sitio para juntar vistas
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWide(e.contentRect.width >= WIDE_PX));
    ro.observe(el);
    return () => ro.disconnect();
  }, [phase]);

  // la cámara aparta la vitrina según lo que tape el panel
  useEffect(() => {
    const sync = () => {
      const desktop = window.innerWidth >= 768;
      setVh(window.innerHeight);
      stage.mutate({ panelFrac: desktop ? Math.min(window.innerWidth * SIDE_VW, SIDE_MAX) / window.innerWidth : 0, sheetTop: peek ? SHEET_PEEK : sheetNormal(window.innerHeight) });
    };
    sync();
    window.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("resize", sync);
      stage.mutate({ panelFrac: 0, sheetTop: 0.3 });
    };
  }, [peek]);

  useEffect(() => {
    setPeek(false);
  }, [id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t?.matches?.("input,textarea,select")) return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  const ctx = useMemo<PanelInfo>(() => ({ wide, active: active.id, goTo }), [wide, active.id, goTo]);

  if (phase !== "site") return null;

  return (
    <motion.aside
      key={id}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      aria-label={hall.title}
      style={{ "--sheet-top": `${top * 100}dvh` } as React.CSSProperties}
      className="fixed inset-x-0 bottom-0 top-[var(--sheet-top)] z-30 flex flex-col rounded-t-[1.5rem] border-t border-gold/30 bg-[#03060d]/95 transition-[top] duration-500 ease-out md:inset-y-0 md:left-auto md:right-0 md:top-[72px] [@media(max-height:520px)]:!top-12 md:w-[min(56vw,900px)] md:rounded-none md:border-l md:border-t-0 md:bg-[#03060d]/92"
    >
      <PanelCtx.Provider value={ctx}>
        <div ref={box} className="@container flex min-h-0 flex-1 flex-col">
          {/* asa móvil: más vitrina / más contenido */}
          <button
            type="button"
            onClick={() => setPeek((v) => !v)}
            aria-label={peek ? "Ver el contenido" : "Ver la vitrina"}
            aria-pressed={peek}
            className="flex h-5 shrink-0 items-center justify-center md:hidden"
          >
            <span className="h-1 w-12 rounded-full bg-gold/60" />
          </button>

          {/* cabecera: volver, título y salas vecinas */}
          <div className="shrink-0 px-4 md:px-10 md:pt-6 [@media(max-height:520px)]:!pt-1">
            <div className={`flex items-center justify-between gap-2 font-mono text-[0.62rem] uppercase tracking-[0.26em] ${isShop ? "md:hidden" : ""}`}>
              <Link href={isShop ? "/" : "/museo"} onClick={() => sound.click()} className="flex min-h-10 items-center gap-2 text-white/75 transition-colors hover:text-champagne [@media(max-height:520px)]:!min-h-8">
                <span aria-hidden>←</span> {isShop ? "Plaza" : "Museo"}
              </Link>
              <p aria-hidden className="min-w-0 flex-1 truncate text-center font-display text-[0.95rem] font-semibold uppercase tracking-[0.14em] text-champagne md:hidden">
                {title}
              </p>
              {isShop ? (
                <span className="flex items-center gap-2">
                  <span className="hidden px-2 text-gold sm:inline">Fronti Collection</span>
                  <CartButton />
                </span>
              ) : (
              <span className="flex items-center gap-1">
                <Link href={prev.href} onClick={() => sound.click()} aria-label={`Sala anterior: ${prev.title}`} className="grid size-10 place-items-center border border-gold/25 text-champagne transition-colors hover:border-gold [@media(max-height:520px)]:!size-8">
                  ‹
                </Link>
                <span className="hidden px-2 text-gold sm:inline">Sala {hall.n}</span>
                <Link href={next.href} onClick={() => sound.click()} aria-label={`Sala siguiente: ${next.title}`} className="grid size-10 place-items-center border border-gold/25 text-champagne transition-colors hover:border-gold [@media(max-height:520px)]:!size-8">
                  ›
                </Link>
              </span>
              )}
            </div>
            <p className="eyebrow mt-3 hidden items-center gap-3 md:flex [@media(max-height:560px)]:!hidden">
              <span className="h-px w-8 bg-gold" />
              {eyebrow}
            </p>
            <h1 className="h-title mt-1 max-md:sr-only [@media(max-height:520px)]:mt-0">{title}</h1>
            <p className="lead mt-3 hidden md:block [@media(max-height:620px)]:!hidden">{lead}</p>
          </div>

          {/* pestañas de la sala */}
          {visible.length > 1 && (
            <div role="tablist" aria-label={`Vistas de ${hall.title}`} className="flex shrink-0 gap-1 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:px-10 md:py-3 [@media(max-height:520px)]:!py-0.5">
              {visible.map((s, i) => (
                <button
                  key={s.id}
                  role="tab"
                  type="button"
                  disabled={s.disabled}
                  aria-selected={s.id === active.id}
                  onClick={() => {
                    sound.click();
                    setActiveId(s.id);
                  }}
                  className={`relative shrink-0 rounded-full px-4 py-2.5 [@media(max-height:520px)]:!py-1.5 font-mono text-[0.66rem] uppercase tracking-[0.2em] transition-colors ${
                    s.id === active.id ? "text-[#041026]" : s.disabled ? "cursor-not-allowed text-champagne/25" : "text-champagne/75 hover:text-white"
                  }`}
                >
                  {s.id === active.id && <motion.span layoutId={`tab-${id}`} className="absolute inset-0 rounded-full bg-gold" />}
                  <span className="relative">
                    <span className="mr-2 opacity-60">{i + 1}</span>
                    {s.label}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* vistas: todas montadas (conservan su estado), solo una visible */}
          <div className="relative min-h-0 flex-1">
            {visible.map((s) => (
              <div key={s.id} hidden={s.id !== active.id} className="slide-in absolute inset-0 overflow-y-auto overscroll-contain px-4 py-2 [scrollbar-color:rgba(127,184,255,0.4)_transparent] [scrollbar-width:thin] md:px-10 md:py-3">
                {s.node}
              </div>
            ))}
          </div>

          <Footer />
        </div>
      </PanelCtx.Provider>
    </motion.aside>
  );
}
