"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Portal from "@/components/Portal";
import { toast } from "@/lib/fx";

const KEY = "fronti-cookies";
type Prefs = { analytics: boolean; marketing: boolean; decided: boolean };

const read = (): Prefs => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Prefs;
  } catch {
    /* ignora */
  }
  return { analytics: false, marketing: false, decided: false };
};
const write = (p: Prefs) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignora */
  }
};

export const openCookiePrefs = () => window.dispatchEvent(new Event("fronti:cookies"));

function Toggle({ on, onChange, label, locked = false }: { on: boolean; onChange?: (v: boolean) => void; label: string; locked?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={locked} onClick={() => onChange?.(!on)} className={`keep-round relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-black" : "bg-black/25"} ${locked ? "opacity-60" : ""}`}>
      <span className={`keep-round absolute top-0.5 size-5 rounded-full bg-[#fff] transition-all ${on ? "left-[1.375rem]" : "left-0.5"}`} />
    </button>
  );
}

/** Aviso de cookies (privacidad por defecto: nada opcional hasta que aceptes) y panel de preferencias. */
export default function CookieBanner() {
  const [mounted, setMounted] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>({ analytics: false, marketing: false, decided: true });
  const [panel, setPanel] = useState(false);

  useEffect(() => {
    setMounted(true);
    setPrefs(read());
    const on = () => {
      setPrefs(read());
      setPanel(true);
    };
    window.addEventListener("fronti:cookies", on);
    return () => window.removeEventListener("fronti:cookies", on);
  }, []);

  const save = (p: Partial<Prefs>, msg = "Preferencias guardadas") => {
    const next = { ...prefs, ...p, decided: true };
    setPrefs(next);
    write(next);
    setPanel(false);
    toast(msg);
  };

  if (!mounted) return null;
  return (
    <Portal>
      <AnimatePresence>
        {!prefs.decided && !panel && (
          <motion.div key="banner" role="dialog" aria-label="Cookies" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.5, delay: 1.2, ease: [0.22, 1, 0.36, 1] }} className="shop-light fixed bottom-3 left-3 z-[80] w-[min(calc(100vw-1.5rem),24rem)] border border-black bg-[#fff] p-4 text-[#0a0a0a] shadow-2xl">
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em]">Cookies</p>
            <p className="mt-2 text-[0.8rem] leading-relaxed text-black/70">
              Usamos cookies necesarias para que la tienda funcione y, si nos dejas, otras para medir el uso y mejorar la web. Más en la{" "}
              <Link href="/tienda/politicas/cookies" className="underline underline-offset-2">política de cookies</Link>.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => save({ analytics: true, marketing: true }, "Cookies aceptadas")} className="h-10 bg-black text-[0.66rem] font-bold uppercase tracking-[0.14em] text-[#fff] transition-opacity hover:opacity-85">Aceptar todo</button>
              <button type="button" onClick={() => save({ analytics: false, marketing: false }, "Solo cookies necesarias")} className="h-10 border border-black text-[0.66rem] font-bold uppercase tracking-[0.14em] transition-colors hover:bg-black hover:text-[#fff]">Rechazar</button>
            </div>
            <button type="button" onClick={() => setPanel(true)} className="mt-2 w-full py-1.5 text-[0.66rem] font-bold uppercase tracking-[0.16em] underline underline-offset-4 transition-opacity hover:opacity-55">Personalizar</button>
          </motion.div>
        )}
        {panel && (
          <motion.div key="panel" className="shop-light fixed inset-0 z-[96] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <button type="button" aria-label="Cerrar" className="absolute inset-0 bg-black/50" onClick={() => setPanel(false)} />
            <motion.div role="dialog" aria-label="Preferencias de cookies" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto bg-[#fff] p-6 text-[#0a0a0a]">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-[0.9rem] font-bold uppercase tracking-[0.18em]">Preferencias de cookies</h2>
                <button type="button" onClick={() => setPanel(false)} aria-label="Cerrar" className="text-lg transition-opacity hover:opacity-50">✕</button>
              </div>
              <ul className="mt-5 divide-y divide-black/10 border-y border-black/10">
                {[
                  { k: "necessary", t: "Necesarias", d: "Carrito, sesión y seguridad. Siempre activas.", on: true, locked: true },
                  { k: "analytics", t: "Analíticas", d: "Estadísticas anónimas para mejorar la web.", on: prefs.analytics },
                  { k: "marketing", t: "Marketing", d: "Medir campañas y mostrar contenido relevante.", on: prefs.marketing },
                ].map((c) => (
                  <li key={c.k} className="flex items-center justify-between gap-4 py-4">
                    <div>
                      <p className="text-[0.82rem] font-bold uppercase tracking-[0.12em]">{c.t}</p>
                      <p className="mt-0.5 text-[0.78rem] text-black/55">{c.d}</p>
                    </div>
                    <Toggle on={c.on} locked={c.locked} label={c.t} onChange={(v) => setPrefs((p) => ({ ...p, [c.k]: v }))} />
                  </li>
                ))}
              </ul>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => save({})} className="h-11 bg-black text-[0.68rem] font-bold uppercase tracking-[0.16em] text-[#fff] transition-opacity hover:opacity-85">Guardar</button>
                <button type="button" onClick={() => save({ analytics: true, marketing: true }, "Cookies aceptadas")} className="h-11 border border-black text-[0.68rem] font-bold uppercase tracking-[0.16em] transition-colors hover:bg-black hover:text-[#fff]">Aceptar todo</button>
              </div>
              <p className="mt-4 text-[0.72rem] text-black/45">
                Más información en la <Link href="/tienda/politicas/cookies" onClick={() => setPanel(false)} className="underline underline-offset-2">política de cookies</Link> y la <Link href="/tienda/politicas/privacidad" onClick={() => setPanel(false)} className="underline underline-offset-2">política de privacidad</Link>.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
