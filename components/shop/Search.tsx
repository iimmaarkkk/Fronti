"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Portal from "@/components/Portal";
import { CATEGORIES, catStore, isSoon, money, useProducts, type Product } from "@/lib/shop";
import { sound } from "@/lib/sound";
import { KIND_WORD } from "./ShopBits";

export function SearchIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  );
}

const RECENT = "fronti-busquedas";
const POPULAR = ["Hoodie", "Camisa", "Gorra", "Vinilo", "Póster", "Diamante"];
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Puntúa un producto frente a la búsqueda: título > categoría > descripción; todas las palabras deben aparecer. */
function score(p: Product, words: string[]) {
  const t = norm(p.title), c = norm(p.category), d = norm(p.desc), k = norm(p.kind);
  let total = 0;
  for (const w of words) {
    let s = 0;
    if (t.startsWith(w)) s = 6;
    else if (t.includes(w)) s = 4;
    else if (k.includes(w) || c.includes(w)) s = 3;
    else if (d.includes(w)) s = 1;
    if (!s) return 0;
    total += s;
  }
  return total;
}

function Mark({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const n = norm(text);
  const marks: [number, number][] = [];
  for (const w of words) {
    const i = n.indexOf(w);
    if (i >= 0) marks.push([i, i + w.length]);
  }
  if (!marks.length) return <>{text}</>;
  marks.sort((a, b) => a[0] - b[0]);
  const out: React.ReactNode[] = [];
  let at = 0;
  marks.forEach(([a, b], i) => {
    if (a < at) return;
    out.push(<Fragment key={`t${i}`}>{text.slice(at, a)}</Fragment>, <mark key={`m${i}`} className="bg-black text-[#fff]">{text.slice(a, b)}</mark>);
    at = b;
  });
  out.push(<Fragment key="end">{text.slice(at)}</Fragment>);
  return <>{out}</>;
}

/** Lupa de la cabecera: abre un panel de búsqueda desde arriba con resultados al instante, recientes, populares y teclado. */
export function SearchButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const products = useProducts();

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem(RECENT) || "[]"));
    } catch {
      /* ignora */
    }
  }, [open]);

  // abrir desde el menú móvil
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener("fronti:search", on);
    return () => window.removeEventListener("fronti:search", on);
  }, []);

  // atajo "/" para abrir
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key === "/" && !open && el && !/INPUT|TEXTAREA|SELECT/.test(el.tagName) && !el.isContentEditable) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => input.current?.focus(), 80);
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", k);
    };
  }, [open]);

  const words = useMemo(() => norm(q).split(/\s+/).filter(Boolean), [q]);
  const results = useMemo(() => {
    if (!words.length) return [] as Product[];
    return products
      .map((p) => ({ p, s: score(p, words) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.p);
  }, [products, words]);
  const shown = words.length ? results : products.slice(0, 4);
  useEffect(() => setSel(0), [q]);

  const remember = (term: string) => {
    const t = term.trim();
    if (!t) return;
    const next = [t, ...recent.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 5);
    setRecent(next);
    try {
      localStorage.setItem(RECENT, JSON.stringify(next));
    } catch {
      /* ignora */
    }
  };
  const goProduct = (p: Product) => {
    remember(q);
    sound.click();
    setOpen(false);
    router.push(`/tienda/${p.handle}`);
  };
  const goAll = () => {
    remember(q);
    sound.click();
    setOpen(false);
    router.push(q.trim() ? `/tienda/catalogo?q=${encodeURIComponent(q.trim())}` : "/tienda/catalogo");
  };
  const goCat = (c: string) => {
    sound.click();
    setOpen(false);
    catStore.set({ cat: c as never });
    router.push(c === "Todo" ? "/tienda/catalogo" : `/tienda/catalogo?cat=${encodeURIComponent(c)}`);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((i) => Math.min(shown.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (words.length && shown[sel]) goProduct(shown[sel]);
      else goAll();
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label="Buscar (atajo: /)"
        onClick={() => {
          sound.click();
          setOpen(true);
        }}
        className="grid size-10 place-items-center text-inherit transition-opacity hover:opacity-60"
      >
        <SearchIcon className="size-5" />
      </button>
      {mounted && (
        <Portal>
          <AnimatePresence>
            {open && (
              <motion.div className="shop-light fixed inset-0 z-[95]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} role="dialog" aria-label="Buscar en la tienda">
                <button type="button" aria-label="Cerrar búsqueda" className="absolute inset-0 bg-black/45" onClick={() => setOpen(false)} />
                <motion.div initial={{ y: "-100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-x-0 top-0 max-h-[92dvh] overflow-y-auto bg-[#fff] pt-[env(safe-area-inset-top)] shadow-2xl">
                  <div className="mx-auto w-full max-w-[1100px] px-4 pb-8 pt-4 sm:px-7">
                    <div className="flex items-center gap-3 border-b-2 border-black py-3">
                      <SearchIcon className="size-6 shrink-0" />
                      <input
                        ref={input}
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        onKeyDown={onKey}
                        placeholder="Busca camisas, hoodies, vinilo…"
                        aria-label="Buscar"
                        autoComplete="off"
                        spellCheck={false}
                        className="min-w-0 flex-1 bg-transparent text-[1.25rem] font-medium outline-none placeholder:text-black/30 sm:text-[1.7rem]"
                      />
                      {q && (
                        <button type="button" onClick={() => { setQ(""); input.current?.focus(); }} className="text-[0.66rem] font-bold uppercase tracking-[0.16em] text-black/50 hover:text-black">
                          Borrar
                        </button>
                      )}
                      <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar búsqueda" className="grid size-10 shrink-0 place-items-center text-xl transition-opacity hover:opacity-50">
                        ✕
                      </button>
                    </div>

                    {!words.length && (
                      <div className="mt-5 grid gap-6 md:grid-cols-[1fr_1fr]">
                        <div>
                          {recent.length > 0 && (
                            <>
                              <p className="mb-2 text-[0.64rem] font-bold uppercase tracking-[0.2em] text-black/45">Recientes</p>
                              <div className="mb-5 flex flex-wrap gap-2">
                                {recent.map((r) => (
                                  <button key={r} type="button" onClick={() => setQ(r)} className="border border-black/25 px-3 py-1.5 text-[0.78rem] font-medium transition-colors hover:border-black hover:bg-black hover:text-[#fff]">
                                    {r}
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                          <p className="mb-2 text-[0.64rem] font-bold uppercase tracking-[0.2em] text-black/45">Populares</p>
                          <div className="flex flex-wrap gap-2">
                            {POPULAR.map((r) => (
                              <button key={r} type="button" onClick={() => setQ(r)} className="border border-black/25 px-3 py-1.5 text-[0.78rem] font-medium transition-colors hover:border-black hover:bg-black hover:text-[#fff]">
                                {r}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="mb-2 text-[0.64rem] font-bold uppercase tracking-[0.2em] text-black/45">Categorías</p>
                          <ul className="grid grid-cols-2 gap-x-6">
                            {CATEGORIES.map((c) => (
                              <li key={c}>
                                <button type="button" onClick={() => goCat(c)} className="flex w-full items-center justify-between border-b border-black/10 py-2.5 text-left text-[0.8rem] font-bold uppercase tracking-[0.12em] transition-opacity hover:opacity-55">
                                  {c === "Todo" ? "Todos" : c}
                                  <span aria-hidden>→</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    <div className="mt-6">
                      <p className="mb-3 flex items-center justify-between text-[0.64rem] font-bold uppercase tracking-[0.2em] text-black/45">
                        <span>{words.length ? `${results.length} resultado${results.length === 1 ? "" : "s"}` : "Lo próximo"}</span>
                        {words.length > 0 && results.length > 0 && <span className="hidden sm:inline">↑ ↓ para moverte · Enter para abrir</span>}
                      </p>
                      {shown.length > 0 ? (
                        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          {shown.map((p, i) => (
                            <li key={p.id}>
                              <Link
                                href={`/tienda/${p.handle}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  goProduct(p);
                                }}
                                onMouseEnter={() => setSel(i)}
                                className={`block border p-2 transition-colors ${words.length && i === sel ? "border-black" : "border-transparent hover:border-black/30"}`}
                              >
                                <span className="grid aspect-square place-items-center overflow-hidden bg-[#f5f5f5]">
                                  <span className="px-1 text-center text-[0.95rem] font-bold uppercase tracking-[-0.01em] text-transparent [-webkit-text-stroke:1px_rgba(10,10,10,0.35)]">{KIND_WORD[p.kind] ?? p.kind}</span>
                                </span>
                                <span className="mt-2 block text-[0.72rem] font-bold uppercase leading-snug tracking-[0.12em]">
                                  <Mark text={p.title} words={words} />
                                </span>
                                <span className="block text-[0.7rem] text-black/50">{isSoon(p) ? "Coming soon" : money(p.price, p.currency)}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="py-8 text-center">
                          <p className="text-[1.05rem] font-bold">Nada para «{q}»</p>
                          <p className="mt-1 text-[0.85rem] text-black/55">Prueba con otra palabra (por ejemplo «hoodie») o mira toda la colección.</p>
                        </div>
                      )}
                      {words.length > 0 && (
                        <button type="button" onClick={goAll} className="mt-5 h-12 w-full border border-black text-[0.7rem] font-bold uppercase tracking-[0.18em] transition-colors hover:bg-black hover:text-[#fff]">
                          Ver todos los resultados de «{q}»
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </Portal>
      )}
    </>
  );
}
