"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { sound } from "@/lib/sound";
import { useStage } from "@/lib/stage";
import ShopShell from "./ShopShell";
import MuseumLink from "./MuseumLink";
import { seq } from "./HeroPaper";

const HeroPaper = dynamic(() => import("./HeroPaper"), { ssr: false });

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const sm = (x: number) => x * x * (3 - 2 * x);

const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const STEPS = ["Fronti", "El lápiz", "Drop 001"];

/**
 * Portada (referencia: ortezclothing.es) convertida en una secuencia al hacer scroll, como las webs modernas:
 * 1) una foto de Fronti, 2) un lápiz sale disparado hacia arriba, da una vuelta en el aire y cae sobre un bloc,
 * 3) escribe a mano "DROP 001" con sombra, trazo de grafito y luz cálida. El hero queda fijo mientras dura la escena.
 */
export default function StoreHome() {
  const sec = useRef<HTMLElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const hint = useRef<HTMLDivElement>(null);
  const phase = useStage((st) => st.phase);
  const [step, setStep] = useState(0);
  const [show3d, setShow3d] = useState(false);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    if (phase !== "site") return;
    const el = document.querySelector<HTMLElement>("[data-shop-scroll]");
    if (!el) return;
    el.scrollTo({ top: 0 });
    seq.p = 0;
    let raf = 0;
    let last = -1;
    const update = () => {
      const s = sec.current;
      if (!s) return;
      const total = Math.max(1, s.offsetHeight - window.innerHeight);
      const p = clamp((el.scrollTop - s.offsetTop) / total);
      seq.p = p;
      if (photo.current) {
        const o = 1 - sm(seg(p, 0.05, 0.22));
        photo.current.style.opacity = String(o);
        photo.current.style.transform = `scale(${1 + p * 0.5}) translate3d(0, ${p * -8}%, 0)`;
        photo.current.style.filter = `blur(${seg(p, 0.04, 0.2) * 14}px)`;
      }
      if (copy.current) {
        copy.current.style.opacity = String(1 - seg(p, 0, 0.09));
        copy.current.style.transform = `translate3d(0, ${-seg(p, 0, 0.1) * 90}px, 0)`;
      }
      if (stage.current) stage.current.style.opacity = String(sm(seg(p, 0.1, 0.24)));
      if (cta.current) {
        const k = sm(seg(p, 0.9, 0.99));
        cta.current.style.opacity = String(k);
        cta.current.style.transform = `translate3d(0, ${(1 - k) * 40}px, 0)`;
        cta.current.style.pointerEvents = k > 0.5 ? "auto" : "none";
      }
      if (bar.current) bar.current.style.transform = `scaleY(${p})`;
      if (hint.current) hint.current.style.opacity = String(1 - seg(p, 0, 0.05));
      const st = p < 0.14 ? 0 : p < 0.5 ? 1 : 2;
      if (st !== last) {
        last = st;
        setStep(st);
      }
      if (p > 0.04) setShow3d(true);
    };
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    el.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    update();
    // el 3D solo dibuja mientras el hero está en pantalla
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "100px" });
    if (sec.current) io.observe(sec.current);
    // se monta la escena 3D poco después, para que la primera pantalla cargue al instante
    const t = setTimeout(() => setShow3d(true), 1500);
    return () => {
      el.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
      clearTimeout(t);
      io.disconnect();
      seq.p = 0;
    };
  }, [phase]);

  return (
    <ShopShell bare>
      <section ref={sec} className="relative bg-[#050505] text-[#fff]" style={{ height: "560svh" }}>
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          {/* 1 · la foto de Fronti */}
          <div ref={photo} aria-hidden className="absolute inset-0 will-change-transform">
            <div className="absolute inset-y-0 right-0 w-full sm:w-[62%]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/fronti/foto-1.jpg" alt="" className="h-full w-full object-cover object-[50%_28%] [filter:grayscale(0.2)_contrast(1.12)_brightness(0.82)_saturate(0.9)]" fetchPriority="high" />
              <div className="absolute inset-0 bg-[linear-gradient(to_left,transparent_35%,#050505_100%)] sm:bg-[linear-gradient(to_left,transparent_45%,#050505_100%)]" />
              <div className="absolute inset-0 bg-[linear-gradient(to_top,#050505_4%,transparent_45%)]" />
              <div className="absolute inset-0 mix-blend-soft-light [background:radial-gradient(ellipse_at_60%_35%,rgba(90,140,255,0.55),transparent_60%)]" />
            </div>
            <div className="pointer-events-none absolute inset-0 opacity-[0.1] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
          </div>

          {/* 2 y 3 · la escena del lápiz y el papel (3D) */}
          <div ref={stage} className="absolute inset-0" style={{ opacity: 0 }}>
            {show3d && <HeroPaper active={inView} />}
            <div aria-hidden className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_at_50%_45%,transparent_52%,rgba(0,0,0,0.72)_100%)]" />
            <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
          </div>

          {/* texto inicial */}
          <div ref={copy} className="absolute inset-x-0 bottom-0 z-10 px-4 pb-12 will-change-transform sm:px-7 sm:pb-16">
            <p className="mask-line text-[0.78rem] font-bold uppercase tracking-[0.18em]">
              <span style={{ animationDelay: "0.5s" }}>Fronti Collection · El Lápiz Endiamantau</span>
            </p>
            <h1 className="mt-3 text-[clamp(3.4rem,13.5vw,13rem)] font-bold uppercase leading-[0.86] tracking-[-0.04em]">
              <span className="mask-line">
                <span style={{ animationDelay: "0.7s" }}>Drop 001</span>
              </span>
            </h1>
            <p className="mask-line mt-4 max-w-md text-[0.95rem] leading-relaxed text-white/75">
              <span style={{ animationDelay: "1s" }}>Un lápiz, un diamante y una idea. Desliza: así se escribe el Drop 001.</span>
            </p>
          </div>

          {/* llamada final */}
          <div ref={cta} className="absolute inset-x-0 bottom-0 z-20 px-4 pb-10 sm:px-7 sm:pb-14" style={{ opacity: 0, pointerEvents: "none" }}>
            <p className="text-[0.78rem] font-bold uppercase tracking-[0.18em]">Fronti Collection · Colección 001</p>
            <h2 className="mt-3 text-[clamp(2.4rem,8vw,6.5rem)] font-bold uppercase leading-[0.9] tracking-[-0.03em]">Drop 001</h2>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/tienda/catalogo" onClick={() => sound.click()} className="inline-flex h-12 items-center bg-[#fff] px-9 text-[0.8rem] font-bold uppercase tracking-[0.12em] text-[#0a0a0a] transition-[background-color,color,transform] duration-300 hover:bg-[#0a0a0a] hover:text-[#fff] active:scale-95">
                Ver colección
              </Link>
              <MuseumLink className="inline-flex h-12 items-center border border-[#fff] px-9 text-[0.8rem] font-bold uppercase tracking-[0.12em] text-[#fff] transition-[background-color,color,transform] duration-300 hover:bg-[#fff] hover:text-[#0a0a0a] active:scale-95">
                Entrar al museo
              </MuseumLink>
            </div>
          </div>

          {/* progreso + pasos */}
          <div className="pointer-events-none absolute right-4 top-1/2 z-20 hidden -translate-y-1/2 items-center gap-3 sm:flex">
            <ol className="text-right text-[0.62rem] font-bold uppercase tracking-[0.2em]">
              {STEPS.map((s, i) => (
                <li key={s} className={`py-1.5 transition-opacity duration-500 ${step === i ? "opacity-100" : "opacity-35"}`}>
                  0{i + 1} · {s}
                </li>
              ))}
            </ol>
            <span className="relative h-24 w-px bg-white/25">
              <span ref={bar} className="absolute inset-0 origin-top bg-white" style={{ transform: "scaleY(0)" }} />
            </span>
          </div>
          <div ref={hint} className="pointer-events-none absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2 text-center text-[0.62rem] font-bold uppercase tracking-[0.3em] sm:bottom-6">
            <span className="[animation:hintBob_2.4s_ease-in-out_infinite]">Desliza para descubrir</span>
            <span aria-hidden className="relative block h-9 w-[22px] rounded-full border-[1.5px] border-white/80 [animation:hintBob_2.4s_ease-in-out_infinite]">
              <span className="absolute left-1/2 top-1.5 h-2 w-[2px] -translate-x-1/2 rounded-full bg-white [animation:hintWheel_1.8s_ease-in-out_infinite]" />
            </span>
          </div>
        </div>
      </section>
    </ShopShell>
  );
}
