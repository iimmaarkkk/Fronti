"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { motion } from "framer-motion";
import { CATEGORIES } from "@/lib/shop";
import { CONTACT, SOCIALS } from "@/lib/data";
import { POLICIES, STORE } from "@/lib/legal";
import { saveEmail } from "@/lib/account";
import { toast } from "@/lib/fx";
import { stage, useStage } from "@/lib/stage";
import { Icon } from "@/components/Icons";
import Credit from "@/components/Credit";
import ShopHeader from "./ShopHeader";
import AccountModal from "./AccountModal";
import CookieBanner, { openCookiePrefs } from "./CookieBanner";
import NewsletterPopup from "./NewsletterPopup";

/**
 * Contenedor de la tienda (referencia: ortezclothing.es): cabecera fija, scroll suave con Lenis, contenido y pie completo.
 * Cubre el 3D, así que el render 3D se detiene mientras estás aquí.
 */
export default function ShopShell({ children, bare = false }: { children: React.ReactNode; hero?: boolean; bare?: boolean }) {
  const phase = useStage((s) => s.phase);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase !== "site") return;
    stage.set({ covered: true });
    document.body.dataset.shop = "1";
    return () => {
      stage.set({ covered: false });
      delete document.body.dataset.shop;
    };
  }, [phase]);

  // scroll suave (Lenis) sobre el contenedor de la tienda; se respeta "reducir movimiento"
  useEffect(() => {
    if (phase !== "site") return;
    const el = root.current;
    const content = el?.firstElementChild as HTMLElement | null;
    if (!el || !content || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ wrapper: el, content, duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    let raf = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, [phase]);

  if (phase !== "site") return null;

  return (
    <div ref={root} data-shop-scroll className="shop-light fixed inset-0 z-20 overflow-y-auto overflow-x-hidden overscroll-contain bg-[#fff] [scrollbar-color:#0a0a0a55_transparent] [scrollbar-width:thin]">
      <div className="flex min-h-full flex-col">
        <ShopHeader />
        <motion.main className={`flex-1 ${bare ? "" : "pt-[65px]"}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
          {children}
        </motion.main>
        <StoreFooter />
      </div>
      <AccountModal />
      <CookieBanner />
      <NewsletterPopup />
    </div>
  );
}

const nav = "text-[0.82rem] uppercase tracking-[0.16em] text-black/55 transition-colors hover:text-black";
const legal = "text-[0.7rem] uppercase tracking-[0.14em] text-black/50 transition-colors hover:text-black";

/** Pie idéntico en estructura al de ortezclothing.es: marca a la izquierda, enlaces a la derecha, línea fina y legales en dos filas. */
function StoreFooter() {
  return (
    <footer className="mt-24 bg-[#fff] px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-10 sm:px-9">
      <div className="mx-auto flex w-full max-w-[1900px] flex-wrap items-center justify-between gap-x-10 gap-y-5 sm:pl-12">
        <Link href="/tienda" className="text-[0.95rem] font-medium uppercase tracking-[0.32em]">Fronti Collection</Link>
        <nav aria-label="Pie" className="flex flex-wrap gap-x-7 gap-y-2">
          <Link href="/tienda/catalogo?nuevo=1" className={nav}>Novedades</Link>
          <Link href="/tienda/catalogo" className={nav}>Shop</Link>
          <Link href="/tienda/contacto" className={nav}>Contacto</Link>
        </nav>
      </div>
      <div className="mx-auto mt-8 w-full max-w-[1900px] border-t border-black/10 pt-6">
        <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
          <div className="space-y-3">
            <p className="text-[0.7rem] tracking-[0.1em] text-black/50">© {new Date().getFullYear()} Fronti Collection. Todos los derechos reservados.</p>
            <Credit compact light />
          </div>
          <nav aria-label="Legal" className="flex max-w-[34rem] flex-wrap justify-end gap-x-5 gap-y-2">
            <Link href="/tienda/politicas/privacidad" className={legal}>Política de privacidad</Link>
            <Link href="/tienda/politicas/devoluciones" className={legal}>Devoluciones y reembolsos</Link>
            <Link href="/tienda/politicas/terminos" className={legal}>Términos y condiciones</Link>
            <button type="button" onClick={openCookiePrefs} className={legal}>Preferencias de cookies</button>
            <Link href="/tienda/politicas/envios" className={legal}>Envíos y política</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
