"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cartApi, isSoon, money, type Product } from "@/lib/shop";
import { saveEmail } from "@/lib/account";
import { toast } from "@/lib/fx";
import { sound } from "@/lib/sound";
import { flyToCart } from "@/lib/fx";
import ProductArt from "./ProductArt";
import SketchPad from "./SketchPad";

export function ProductImage({ p, className = "" }: { p: Pick<Product, "kind" | "color" | "image" | "title">; className?: string }) {
  if (p.image)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={p.image} alt={p.title} loading="lazy" decoding="async" className={`object-contain ${className}`} />;
  return <ProductArt kind={p.kind} color={p.color} className={className} />;
}

export const tap = () => {
  sound.click();
  navigator.vibrate?.(8);
};

/** Etiqueta negra "COMING SOON". */
export function SoonTag({ className = "" }: { className?: string }) {
  return <span className={`bg-black px-2.5 py-1.5 text-[0.62rem] font-bold uppercase tracking-[0.12em] text-[#fff] ${className}`}>Coming soon</span>;
}

export const KIND_WORD: Record<string, string> = { tee: "CAMISA", hoodie: "HOODIE", cap: "GORRA", vinyl: "VINILO", poster: "PÓSTER", pencil: "LÁPIZ", key: "LLAVERO", tote: "TOTE", box: "CAJA", lighter: "ENCENDEDOR", papers: "PAPELILLOS" };
const GLYPHS = "▮▯◇◆✦/\\|+#";

/** Palabra en contorno que se "descifra" letra a letra al pasar el cursor. */
export function ScrambleWord({ text, on, className = "" }: { text: string; on: boolean; className?: string }) {
  const [out, setOut] = useState(text);
  useEffect(() => {
    if (!on) {
      setOut(text);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const k = Math.min(1, (now - t0) / 700);
      setOut(text.split("").map((c, i) => (c === " " || i < k * text.length ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""));
      if (k < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [on, text]);
  return <span aria-hidden className={className}>{out}</span>;
}

/** Hoja de boceto de un producto que aún no sale: sin imagen, con palabra en contorno y lápiz interactivo. */
export function SoonSheet({ p, big = false, className = "" }: { p: Pick<Product, "kind" | "title">; big?: boolean; className?: string }) {
  const [hov, setHov] = useState(false);
  const word = KIND_WORD[p.kind] ?? p.kind.toUpperCase();
  return (
    <div onPointerEnter={() => setHov(true)} onPointerLeave={() => setHov(false)} className={`overflow-hidden ${className}`}>
      <SketchPad className="absolute inset-0" hint={big} />
      <span className="pointer-events-none absolute inset-0 grid place-items-center px-2">
        <ScrambleWord text={word} on={hov} className={`font-bold uppercase leading-none tracking-[-0.02em] text-transparent [-webkit-text-stroke:1.2px_rgba(10,10,10,0.28)] ${big ? "text-[clamp(3rem,12vw,9rem)]" : "text-[clamp(1.8rem,5.4vw,3.6rem)]"}`} />
      </span>
      <SoonTag className="pointer-events-none absolute left-2.5 top-2.5 z-10" />
    </div>
  );
}

/** "Avísame cuando salga": guarda el correo (modo demo: en el navegador; con Shopify, conéctalo a tu lista de correo). */
export function NotifyForm({ source, label = "Avísame cuando salga" }: { source: string; label?: string }) {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  return done ? (
    <p className="border border-black/15 px-4 py-4 text-[0.82rem] leading-relaxed">
      <span className="font-bold uppercase tracking-[0.14em]">Apuntado.</span> Te escribiremos el día del lanzamiento. Puedes darte de baja cuando quieras.
    </p>
  ) : (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(email)) return toast("Escribe un correo válido");
        saveEmail(email, source);
        tap();
        setDone(true);
        toast("Te avisaremos del lanzamiento");
      }}
      className="space-y-2"
    >
      <label className="block text-[0.7rem] font-bold uppercase tracking-[0.16em]" htmlFor={`n-${source}`}>
        {label}
      </label>
      <div className="flex border border-black">
        <input id={`n-${source}`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" autoComplete="email" className="min-w-0 flex-1 bg-transparent px-3 py-3.5 text-[0.9rem] outline-none placeholder:text-black/35" />
        <button type="submit" className="bg-black px-5 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-[#fff] transition-colors hover:bg-[#222]">
          Avisarme
        </button>
      </div>
    </form>
  );
}

/** Tarjeta de producto: hoja de boceto interactiva (sin imagen), nombre en mayúsculas espaciadas y "Coming soon" a la derecha. */
export function ProductCard({ p, index = 0 }: { p: Product; index?: number; big?: boolean }) {
  const soon = isSoon(p);
  const n = String(index + 1).padStart(2, "0");
  return (
    <article className="group relative h-full min-w-0">
      <div className="relative aspect-[4/5]">
        <SoonSheet p={p} className="absolute inset-0" />
        <span className="pointer-events-none absolute right-2.5 top-3 z-10 text-[0.58rem] font-bold uppercase tracking-[0.2em] text-black/40">N° {n}</span>
        <Link href={`/tienda/${p.handle}`} onClick={tap} aria-label={`Ver ${p.title}`} className="absolute inset-x-0 bottom-0 z-20 bg-black py-3.5 text-center text-[0.64rem] font-bold uppercase tracking-[0.2em] text-[#fff] transition-transform duration-300 sm:translate-y-full sm:group-hover:translate-y-0 sm:focus-visible:translate-y-0">
          Ver ficha · avísame →
        </Link>
      </div>
      <Link href={`/tienda/${p.handle}`} onClick={tap} className="mt-3 flex items-baseline justify-between gap-3">
        <span className="min-w-0 text-[0.72rem] font-bold uppercase leading-snug tracking-[0.14em]">{p.title}</span>
        <span className={`shrink-0 text-[0.72rem] font-bold ${soon ? "uppercase tracking-[0.12em] text-black/40" : ""}`}>{soon ? "Coming soon" : money(p.price, p.currency)}</span>
      </Link>
    </article>
  );
}

export function Section({ id, eyebrow, title, children, className = "" }: { id?: string; eyebrow?: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={`mx-auto w-full max-w-[1400px] px-4 py-10 sm:px-6 md:py-16 lg:px-10 ${className}`}>
      <header className="mb-6 md:mb-9">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="font-display text-[clamp(1.5rem,5vw,2.6rem)] font-black uppercase leading-tight tracking-tight">{title}</h2>
      </header>
      {children}
    </section>
  );
}
