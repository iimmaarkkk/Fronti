"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePanel } from "./museum/Panel";
import { AnimatePresence, motion } from "framer-motion";
import { CONTACT, TAGLINE } from "@/lib/data";
import { Gem, Icon } from "./Icons";
import Portal from "./Portal";
import dynamic from "next/dynamic";

// el globo 3D se descarga aparte: no pesa en el primer pintado del panel
const TourGlobe = dynamic(() => import("./TourGlobe"), {
  ssr: false,
  loading: () => <div aria-hidden className="mx-auto aspect-square w-full max-w-[min(100cqw,100cqh,30rem)] animate-pulse rounded-full border border-ice/10 bg-[radial-gradient(circle,rgba(30,60,120,0.35),transparent_70%)]" />,
});

// "country" = código ISO en minúsculas (bandera de flagcdn.com); lat/lon = centro aproximado del país.
type City = { name: string; country: string; lat: number; lon: number };

const HOME = { lat: 18.2, lon: -66.5 };

// Países que se pueden "pedir". Puerto Rico es el centro del radar.
const CITIES: City[] = [
  { name: "Puerto Rico", country: "pr", lat: 18.2, lon: -66.5 },
  { name: "República Dominicana", country: "do", lat: 18.9, lon: -70.2 },
  { name: "Venezuela", country: "ve", lat: 7.5, lon: -66 },
  { name: "Colombia", country: "co", lat: 4.5, lon: -73 },
  { name: "Estados Unidos", country: "us", lat: 39, lon: -98 },
  { name: "México", country: "mx", lat: 23.5, lon: -102 },
  { name: "España", country: "es", lat: 40, lon: -3.7 },
  { name: "Argentina", country: "ar", lat: -34, lon: -64 },
  { name: "Chile", country: "cl", lat: -33, lon: -71 },
  { name: "Perú", country: "pe", lat: -9.2, lon: -75 },
  { name: "Ecuador", country: "ec", lat: -1.8, lon: -78.4 },
  { name: "Panamá", country: "pa", lat: 8.5, lon: -80 },
  { name: "Costa Rica", country: "cr", lat: 9.9, lon: -84 },
  { name: "Guatemala", country: "gt", lat: 15.5, lon: -90.3 },
  { name: "Italia", country: "it", lat: 42.5, lon: 12.5 },
];

/** Bandera (Windows no dibuja los emoji de bandera, así que va como imagen). */
function Flag({ code, className = "" }: { code: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://flagcdn.com/w40/${code}.png`}
      srcSet={`https://flagcdn.com/w80/${code}.png 2x`}
      alt=""
      width={24}
      height={18}
      loading="lazy"
      className={`inline-block h-[0.95em] w-auto shrink-0 rounded-[3px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.18)] ${className}`}
    />
  );
}

const SWEEP_S = 4;

function useBlips() {
  return useMemo(() => {
    const raw = CITIES.map((c) => {
      const dx = c.lon - HOME.lon;
      const dy = c.lat - HOME.lat;
      return { c, d: Math.hypot(dx, dy), a: Math.atan2(dx, dy) };
    });
    const max = Math.max(...raw.map((r) => r.d));
    return raw.map(({ c, d, a }) => {
      const r = Math.sqrt(d / max) * 42;
      const deg = ((a * 180) / Math.PI + 360) % 360;
      return { city: c, x: 50 + r * Math.sin(a), y: 50 - r * Math.cos(a), delay: (deg / 360) * SWEEP_S };
    });
  }, []);
}

function hash(s: string) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function useScramble(text: string) {
  const [out, setOut] = useState(text);
  useEffect(() => {
    const chars = "◆ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const total = 18;
    let f = 0;
    const id = setInterval(() => {
      f++;
      setOut(
        text
          .split("")
          .map((c, i) => (c === " " || i < (f / total) * text.length ? c : chars[Math.floor(Math.random() * chars.length)]))
          .join(""),
      );
      if (f >= total) clearInterval(id);
    }, 32);
    return () => clearInterval(id);
  }, [text]);
  return out;
}

function Radar({ selected, onSelect }: { selected: string; onSelect: (c: City) => void }) {
  const blips = useBlips();
  return (
    <div className="relative mx-auto aspect-square" style={{ width: "min(100cqw, 100cqh, 30rem)" }}>
      <div className="absolute inset-0 overflow-hidden rounded-full border border-ice/20 bg-[radial-gradient(circle,rgba(20,34,53,0.9),rgba(4,6,10,0.9)_70%)] shadow-[0_0_80px_-20px_rgba(169,205,245,0.35),inset_0_0_60px_rgba(0,0,0,0.8)]">
        {[0.25, 0.5, 0.75].map((s) => (
          <span key={s} className="absolute rounded-full border border-ice/10" style={{ inset: `${(1 - s) * 50}%` }} />
        ))}
        <span className="absolute inset-y-0 left-1/2 w-px bg-ice/10" />
        <span className="absolute inset-x-0 top-1/2 h-px bg-ice/10" />
        <span
          className="radar-sweep absolute inset-0 rounded-full"
          style={{
            background: "conic-gradient(from 0deg, transparent 0deg, transparent 290deg, rgba(169,205,245,0.05) 300deg, rgba(169,205,245,0.4) 360deg)",
            animationDuration: `${SWEEP_S}s`,
          }}
        />
      </div>

      {blips.map((b) => {
        const active = b.city.name === selected;
        const home = b.city.name === "Puerto Rico";
        return (
          <button
            key={b.city.name}
            type="button"
            onClick={() => onSelect(b.city)}
            className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 p-2"
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
            aria-label={`Pedir show en ${b.city.name}`}
            aria-pressed={active}
          >
            <span className="relative grid size-3 place-items-center">
              <span
                className="radar-ping absolute size-6 rounded-full border border-ice/70"
                style={{ animationDelay: `${b.delay}s`, animationDuration: `${SWEEP_S}s` }}
              />
              <span
                className={`size-2.5 rotate-45 transition-all duration-300 ${
                  active ? "scale-150 bg-gold shadow-[0_0_14px_#7fb8ff]" : home ? "bg-white" : "bg-ice/80 group-hover:bg-white"
                }`}
              />
            </span>
            <span
              className={`pointer-events-none absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap font-mono text-[0.55rem] uppercase tracking-[0.15em] transition-opacity sm:text-[0.6rem] ${
                active ? "text-white opacity-100" : "text-ice/60 opacity-0 group-hover:opacity-100 max-sm:hidden"
              }`}
            >
              <Flag code={b.city.country} className="mr-1 align-[-1px]" />
              {b.city.name}
            </span>
          </button>
        );
      })}

      <p className="absolute bottom-[3%] left-0 right-0 text-center font-mono text-[0.62rem] uppercase tracking-[0.3em] text-ice/45">
        <span className="mr-2 inline-block size-1.5 animate-pulse rounded-full bg-gold align-middle" />
        Escaneando ciudades
      </p>
    </div>
  );
}

function Ticket({ city }: { city: City }) {
  const ref = useRef<HTMLDivElement>(null);
  const name = useScramble(city.name.toUpperCase());
  const h = hash(city.name);
  const bars = useMemo(() => Array.from({ length: 26 }, (_, i) => 1 + ((h >>> (i % 24)) & 3)), [h]);
  const code = "FRT-??-????";

  const set = (px: number, py: number) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", `${(0.5 - py) * 16}deg`);
    el.style.setProperty("--ry", `${(px - 0.5) * 20}deg`);
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
  };

  // inclinación con el giroscopio del móvil (Android; iOS exige permiso y se queda con el toque)
  useEffect(() => {
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      set(Math.min(1, Math.max(0, 0.5 + e.gamma / 60)), Math.min(1, Math.max(0, 0.5 + (e.beta - 45) / 60)));
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, []);

  return (
    <div className="[perspective:1200px]">
      <div
        ref={ref}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => set(0.5, 0.5)}
        className="ticket relative overflow-hidden rounded-[1.6rem] border border-ice/25 bg-[linear-gradient(140deg,#101a29,#05080d_60%,#16070b)] shadow-[0_40px_100px_-40px_rgba(169,205,245,0.45)] transition-transform duration-200 ease-out"
        style={{ transform: "rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))", touchAction: "pan-y" }}
      >
        <div className="grid @md:grid-cols-[1fr_auto]">
          <div className="p-4 @md:p-8">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Gem className="size-5 text-ice" />
                <span className="font-display text-sm font-bold tracking-[0.2em]">FRONTI</span>
              </span>
              <span className="rounded-full border border-gold/60 px-3 py-1 font-mono text-[0.58rem] uppercase tracking-[0.25em] text-gold">
                Admit one
              </span>
            </div>
            <p className="eyebrow mt-4">{TAGLINE} Tour</p>
            <p className="mt-1.5 flex items-center gap-2.5 break-words font-display text-[clamp(1.15rem,5.2vw,2.4rem)] font-bold leading-[1.05] tracking-tight"><Flag code={city.country} className="text-[0.8em]" /><span className="min-w-0">{name}</span></p>
            
            <dl className="mt-4 grid grid-cols-3 [&>div:nth-child(n+4)]:[@media(max-height:640px)]:hidden gap-4 font-mono text-[0.6rem] uppercase tracking-[0.18em]">
              <div className="col-span-2">
                <dt className="text-ice/45">Fecha</dt>
                <dd className="mt-1 text-sm text-frost">??</dd>
              </div>
              <div>
                <dt className="text-ice/45">Recinto</dt>
                <dd className="mt-1 text-sm text-frost">??</dd>
              </div>
              <div>
                <dt className="text-ice/45">Puerta</dt>
                <dd className="mt-1 text-sm text-frost">??</dd>
              </div>
              <div>
                <dt className="text-ice/45">Fila</dt>
                <dd className="mt-1 text-sm text-frost">??</dd>
              </div>
              <div>
                <dt className="text-ice/45">Asiento</dt>
                <dd className="mt-1 text-sm text-frost">??</dd>
              </div>
            </dl>
          </div>

          {/* talón */}
          <div className="relative flex items-center justify-between gap-4 [@media(max-height:640px)]:hidden border-t border-dashed border-ice/25 px-4 py-2.5 @md:w-44 @md:flex-col @md:justify-center @md:border-l @md:border-t-0 @md:px-5">
            <div className="flex h-12 items-stretch gap-[2px]">
              {bars.map((w, i) => (
                <span key={i} className="bg-frost/85" style={{ width: w }} />
              ))}
            </div>
            <span className="font-mono text-[0.6rem] tracking-[0.2em] text-ice/60 @md:mt-3">{code}</span>
          </div>
        </div>

        {/* capas holográficas */}
        <div
          className="pointer-events-none absolute inset-0 opacity-50 mix-blend-color-dodge"
          style={{
            background:
              "linear-gradient(115deg, transparent 20%, rgba(255,0,90,0.35) 36%, rgba(0,210,255,0.35) 48%, rgba(255,255,255,0.45) 52%, rgba(120,255,200,0.3) 60%, transparent 76%)",
            backgroundSize: "250% 250%",
            backgroundPosition: "var(--mx,50%) var(--my,50%)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(circle at var(--mx,50%) var(--my,50%), rgba(255,255,255,0.18), transparent 45%)" }}
        />
      </div>
    </div>
  );
}

type TourCtx = {
  city: City;
  setCity: (c: City) => void;
  toast: string;
  share: () => void;
  notified: string[];
  notify: (name: string) => void;
  unnotify: (name: string) => void;
};
const TourContext = createContext<TourCtx | null>(null);
const useTour = () => useContext(TourContext)!;
const KEY = "fronti-avisos";

/** Estado compartido entre las vistas del tour (ciudad elegida y avisos pedidos). */
export function TourProvider({ children }: { children: React.ReactNode }) {
  const [city, setCity] = useState<City>(CITIES[0]);
  const [toast, setToast] = useState("");
  const [notified, setNotified] = useState<string[]>([]);

  useEffect(() => {
    try {
      setNotified(JSON.parse(localStorage.getItem(KEY) || "[]"));
    } catch {
      /* sin almacenamiento */
    }
  }, []);
  const save = (l: string[]) => {
    setNotified(l);
    try {
      localStorage.setItem(KEY, JSON.stringify(l));
    } catch {
      /* sin almacenamiento */
    }
  };

  const share = async () => {
    const text = `Quiero a FRONTI en ${city.name}. ${TAGLINE} Tour — próximamente.`;
    try {
      if (navigator.share) await navigator.share({ title: "FRONTI Tour", text, url: location.href });
      else {
        await navigator.clipboard.writeText(`${text} ${location.href}`);
        setToast("Copiado. Pégalo donde quieras.");
        setTimeout(() => setToast(""), 2200);
      }
    } catch {
      /* el usuario canceló */
    }
  };
  return (
    <TourContext.Provider
      value={{
        city,
        setCity,
        toast,
        share,
        notified,
        notify: (n) => save([...new Set([...notified, n])]),
        unnotify: (n) => save(notified.filter((x) => x !== n)),
      }}
    >
      {children}
    </TourContext.Provider>
  );
}

/** Selector de país con banderas (lista propia, abre hacia arriba si no hay sitio debajo). */
function CityPicker({ compact = false }: { compact?: boolean }) {
  const { city, setCity, notified } = useTour();
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<{ left: number; width: number; top?: number; bottom?: number; max: number }>({ left: 0, width: 0, max: 280 });
  const btn = useRef<HTMLButtonElement>(null);

  const toggle = () => {
    if (!open && btn.current) {
      const r = btn.current.getBoundingClientRect();
      const below = window.innerHeight - r.bottom - 12;
      const above = r.top - 12;
      if (below >= 220 || below >= above) setBox({ left: r.left, width: r.width, top: r.bottom + 6, max: Math.min(320, below - 6) });
      else setBox({ left: r.left, width: r.width, bottom: window.innerHeight - r.top + 6, max: Math.min(320, above - 6) });
    }
    setOpen((v) => !v);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="shrink-0 rounded-2xl border border-gold/30 bg-gold/5 p-2.5 @lg:p-3">
      <p className={`mb-1.5 items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-gold ${compact ? "hidden" : "flex"}`}>
        <span className="inline-block animate-bounce">↓</span> Sugiere tu país
        {notified.length > 0 && <span className="ml-auto text-ice/60">{notified.length} aviso{notified.length > 1 ? "s" : ""} pedido{notified.length > 1 ? "s" : ""}</span>}
      </p>
      <button
        ref={btn}
        type="button"
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="País donde quieres ver a FRONTI"
        className="field flex w-full items-center gap-3 text-left"
      >
        <Flag code={city.country} className="text-lg" />
        <span className="min-w-0 flex-1 truncate font-display text-sm font-semibold uppercase tracking-[0.1em]">{city.name}</span>
        {notified.includes(city.name) && <span className="text-gold">✓</span>}
        <span className={`text-gold transition-transform ${open ? "rotate-180" : ""}`}>⌄</span>
      </button>

      {open && (
        <Portal>
          <div className="fixed inset-0 z-[120]" onClick={() => setOpen(false)}>
            <ul
              role="listbox"
              aria-label="Países"
              onClick={(e) => e.stopPropagation()}
              className="absolute overflow-y-auto overscroll-contain rounded-2xl border border-gold/40 bg-[#050a16] p-1.5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95)] [scrollbar-color:rgba(127,184,255,0.4)_transparent] [scrollbar-width:thin]"
              style={{ left: box.left, width: box.width, top: box.top, bottom: box.bottom, maxHeight: box.max }}
            >
              {CITIES.map((c) => (
                <li key={c.name} role="option" aria-selected={c.name === city.name}>
                  <button
                    type="button"
                    onClick={() => {
                      setCity(c);
                      setOpen(false);
                    }}
                    className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left transition-colors ${c.name === city.name ? "bg-gold/20 text-white" : "text-frost/85 hover:bg-white/5"}`}
                  >
                    <Flag code={c.country} className="text-lg" />
                    <span className="min-w-0 flex-1 truncate font-display text-[0.8rem] font-semibold uppercase tracking-[0.08em]">{c.name}</span>
                    {notified.includes(c.name) && <span className="text-gold">✓</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Portal>
      )}
    </div>
  );
}

/** Botón "Avísame": estado animado (sin enviar nada); queda guardado en el navegador. */
function NotifyButton() {
  const { city, notified, notify, unnotify } = useTour();
  const [loading, setLoading] = useState(false);
  const [burst, setBurst] = useState(0);
  const done = notified.includes(city.name);

  const click = () => {
    if (loading) return;
    if (done) return unnotify(city.name);
    setLoading(true);
    navigator.vibrate?.(10);
    setTimeout(() => {
      setLoading(false);
      notify(city.name);
      setBurst((b) => b + 1);
      navigator.vibrate?.([14, 30, 20]);
    }, 900);
  };

  return (
    <span className="relative flex-1">
      <button type="button" onClick={click} aria-pressed={done} className={`btn w-full ${done ? "btn-ghost border-gold! text-white" : "btn-solid"}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={loading ? "l" : done ? "d" : "i"}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-2"
          >
            {loading ? (
              <>
                <svg viewBox="0 0 24 24" className="size-4 animate-spin" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                  <path d="M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
                </svg>
                Anotando
              </>
            ) : done ? (
              <>
                <motion.svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35 }} />
                </motion.svg>
                Avisado
              </>
            ) : (
              <>
                Avísame <Icon.arrow className="size-4" />
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </button>
      {/* lluvia de diamantes al confirmar */}
      {burst > 0 && done && (
        <span key={burst} className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            const r = 46 + (i % 3) * 22;
            return (
              <motion.span
                key={i}
                className="absolute -ml-1 -mt-1 size-2 rotate-45 bg-gold shadow-[0_0_10px_#7fb8ff]"
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7 - 10, opacity: 0, scale: 0.3, rotate: 180 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            );
          })}
        </span>
      )}
    </span>
  );
}

/** Vista: radar de ciudades. */
export function TourRadar() {
  const { city, setCity } = useTour();
  const panel = usePanel();
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <p className="flex shrink-0 items-center gap-3 font-mono text-[0.64rem] uppercase tracking-[0.2em] text-ice/60">
        <span className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/15 px-3 py-1.5 text-white">
          <span className="size-1.5 animate-pulse rounded-full bg-gold" /> Fechas: ??
        </span>
        <span className="hidden @sm:inline">Arrastra el globo · toca un país</span>
      </p>
      <div className="flex min-h-0 flex-1 items-center justify-center [container-type:size]">
        <TourGlobe
          cities={CITIES}
          selected={city.name}
          onSelect={(name) => {
            const c = CITIES.find((x) => x.name === name);
            if (!c) return;
            setCity(c);
            if (!panel.wide) panel.goTo("ticket");
          }}
        />
      </div>
      <CityPicker />
    </div>
  );
}

/** Vista: entrada holográfica de la ciudad elegida. */
export function TourTicket() {
  const { city, toast, share, notified } = useTour();
  const panel = usePanel();
  return (
    <div className="flex h-full min-h-0 flex-col [justify-content:safe_center] gap-3">
      <AnimatePresence mode="wait">
        <motion.div
          key={city.name}
          className="@container"
          initial={{ opacity: 0, y: 24, rotateX: -25 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          exit={{ opacity: 0, y: -16, rotateX: 20 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <Ticket city={city} />
        </motion.div>
      </AnimatePresence>
      <div className="flex shrink-0 gap-3">
        <NotifyButton />
        <button type="button" onClick={share} className="btn btn-ghost flex-1">
          Compartir
        </button>
      </div>
      <AnimatePresence>
        {notified.includes(city.name) && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="hidden shrink-0 text-center font-serif text-base italic text-frost @lg:block">
            Te avisaremos cuando haya fecha en {city.name}.
          </motion.p>
        )}
      </AnimatePresence>
      {toast && <p className="shrink-0 text-center font-mono text-xs text-ice/70">{toast}</p>}
      {!panel.wide && (
        <button type="button" onClick={() => panel.goTo("radar")} className="shrink-0 self-center py-2 font-mono text-[0.62rem] uppercase tracking-[0.2em] text-gold transition-colors hover:text-white">
          ↺ Cambiar de país
        </button>
      )}
    </div>
  );
}

/** Vista única en pantallas anchas: radar y entrada lado a lado. */
export function TourBoth() {
  return (
    <div className="grid h-full grid-cols-2 gap-10">
      <TourRadar />
      <TourTicket />
    </div>
  );
}
