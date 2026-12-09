"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLang } from "@/lib/i18n";
import { sound } from "@/lib/sound";
import { AccountButton, PersonIcon } from "./AccountModal";
import { CartButton } from "./CartDrawer";
import { SearchButton, SearchIcon } from "./Search";
import { accountApi } from "@/lib/account";
import Logo from "./Logo";
import MuseumLink from "./MuseumLink";

export function Wordmark({ small = false }: { small?: boolean }) {
  return (
    <Link href="/tienda" onClick={() => sound.click()} aria-label="Fronti Collection" className={`font-bold uppercase leading-none tracking-[0.28em] ${small ? "text-sm" : "text-2xl"}`}>
      Fronti Collection
    </Link>
  );
}

/** Selector de idioma ES / EN incrustado en la cabecera. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, set } = useLang();
  return (
    <div role="group" aria-label="Idioma / Language" className={`flex items-center text-[0.72rem] font-bold tracking-[0.14em] ${className}`}>
      {(["es", "en"] as const).map((l, i) => (
        <button key={l} type="button" onClick={() => { sound.click(); set(l); }} aria-pressed={lang === l} aria-label={l === "es" ? "Español" : "English"} className={`min-h-9 min-w-8 px-1.5 uppercase transition-opacity ${lang === l ? "underline decoration-[1.5px] underline-offset-[6px]" : "opacity-45 hover:opacity-100"} ${i ? "border-l border-current/30" : ""}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

/**
 * Cabecera (referencia: ortezclothing.es): enlaces a la izquierda, logotipo centrado y a la derecha idioma, búsqueda, cuenta y carrito.
 * Siempre visible (no se esconde al hacer scroll). Sobre el hero es transparente con texto blanco; después pasa a fondo blanco.
 */
export default function ShopHeader() {
  const path = usePathname();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [hero, setHero] = useState(true);
  const home = path === "/tienda";

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const el = document.querySelector<HTMLElement>("[data-shop-scroll]");
    if (!el) return;
    const on = () => setHero((h) => {
      const v = el.scrollTop < window.innerHeight * 5.35;
      return h === v ? h : v;
    });
    on();
    el.addEventListener("scroll", on, { passive: true });
    return () => el.removeEventListener("scroll", on);
  }, [path]);

  const MENU = [
    { label: t("Inicio", "Home"), href: "/tienda" },
    { label: "Shop", href: "/tienda/catalogo" },
    { label: t("Contacto", "Contact"), href: "/tienda/contacto" },
  ];
  const clear = home && hero && !open;
  const active = (href: string) => (href === "/tienda" ? path === "/tienda" : href === "/tienda/catalogo" ? path.startsWith("/tienda/catalogo") || /^\/tienda\/(?!nosotros|contacto|faq|politicas|caja|gracias)/.test(path) : path.startsWith(href) || path.startsWith("/tienda/faq") || path.startsWith("/tienda/politicas"));
  const link = "text-[0.95rem] font-medium leading-none transition-opacity hover:opacity-55";

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] transition-[background-color,color,border-color,backdrop-filter] duration-500 ${clear ? "border-b border-transparent bg-transparent text-[#fff]" : "border-b border-black/10 bg-[#fff]/95 text-[#0a0a0a] backdrop-blur-md"}`}>
        <div className="relative mx-auto flex h-[60px] w-full max-w-[1900px] items-center justify-between gap-2 px-2 sm:h-[65px] sm:px-7">
          {/* izquierda: hamburguesa (móvil) o enlaces (escritorio) */}
          <div className="flex min-w-0 items-center">
            <button type="button" aria-label={open ? t("Cerrar menú", "Close menu") : t("Abrir menú", "Open menu")} aria-expanded={open} aria-controls="shop-menu" onClick={() => setOpen((v) => !v)} className="grid size-11 shrink-0 place-items-center md:hidden">
              <span className="relative block h-3 w-6">
                <span className={`absolute left-0 h-[1.5px] w-full bg-current transition-all duration-300 ${open ? "top-1.5 rotate-45" : "top-0"}`} />
                <span className={`absolute left-0 h-[1.5px] w-full bg-current transition-all duration-300 ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
              </span>
            </button>
            <nav aria-label={t("Principal", "Main")} className="hidden items-center gap-5 lg:gap-7 md:flex">
              {MENU.map((m) => (
                <Link key={m.href} href={m.href} onClick={() => sound.click()} aria-current={active(m.href) ? "page" : undefined} className={`${link} ${active(m.href) ? "underline decoration-[1.5px] underline-offset-[7px]" : ""}`}>
                  {m.label}
                </Link>
              ))}
              <MuseumLink className={link}>{t("Museo", "Museum")}</MuseumLink>
            </nav>
          </div>

          <Link href="/tienda" onClick={() => sound.click()} aria-label="Fronti Collection" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform duration-500 hover:scale-[1.05]">
            <Logo className="h-7 w-auto min-[400px]:h-8 sm:h-10" />
          </Link>

          {/* derecha: idioma (≥sm), búsqueda y cuenta (≥400 px), carrito */}
          <div className="flex shrink-0 items-center sm:gap-1">
            <LangSwitch className="hidden sm:flex" />
            <span className="hidden min-[400px]:contents">
              <SearchButton />
              <AccountButton />
            </span>
            <CartButton />
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div id="shop-menu" className="shop-light fixed inset-0 z-[39] flex flex-col overflow-y-auto overscroll-contain bg-[#fff] px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[calc(76px+env(safe-area-inset-top))] text-[#0a0a0a] md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <ul className="flex flex-col">
              {MENU.map((m, i) => (
                <motion.li key={m.href} className="border-b border-black/10" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i, duration: 0.4 }}>
                  <Link href={m.href} onClick={() => sound.click()} className="flex min-h-14 items-center text-[clamp(1.7rem,9vw,2.4rem)] font-bold uppercase leading-none tracking-tight">
                    {m.label}
                  </Link>
                </motion.li>
              ))}
              <motion.li className="border-b border-black/10" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.4 }}>
                <MuseumLink className="flex min-h-14 items-center text-[clamp(1.7rem,9vw,2.4rem)] font-bold uppercase leading-none tracking-tight">{t("Museo", "Museum")}</MuseumLink>
              </motion.li>
            </ul>
            <div className="mt-6 grid grid-cols-2 gap-2 min-[400px]:hidden">
              <button type="button" onClick={() => { setOpen(false); accountApi.setOpen(true); }} className="flex h-12 items-center justify-center gap-2 border border-black text-[0.7rem] font-bold uppercase tracking-[0.14em]">
                <PersonIcon className="size-4" /> {t("Cuenta", "Account")}
              </button>
              <button type="button" onClick={() => { setOpen(false); window.dispatchEvent(new Event("fronti:search")); }} className="flex h-12 items-center justify-center gap-2 border border-black text-[0.7rem] font-bold uppercase tracking-[0.14em]">
                <SearchIcon className="size-4" /> {t("Buscar", "Search")}
              </button>
            </div>
            <div className="mt-auto flex items-center justify-between pt-8">
              <span className="text-[0.66rem] font-bold uppercase tracking-[0.2em] text-black/45">{t("Idioma", "Language")}</span>
              <LangSwitch />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
