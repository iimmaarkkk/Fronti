"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CONTACT, NAV, SOCIALS } from "@/lib/data";
import { Icon } from "./Icons";
import Credit from "./Credit";
import GuideLink from "./museum/GuideLink";

/** Pie compacto: menú, redes, contacto y crédito. Vive al final de cada sala. */
export default function Footer() {
  const shop = usePathname().startsWith("/tienda");
  const items = shop ? [{ href: "/", label: "Plaza" }, { href: "/museo", label: "Museo" }, { href: "/tienda", label: "Tienda" }] : NAV;
  return (
    <footer className="shrink-0 border-t border-gold/15 bg-black/40 px-3 py-0.5 md:px-10 md:py-3 [@media(max-height:520px)]:!py-0">
      <div className="flex items-center justify-between gap-x-6 gap-y-1">
        <nav aria-label="Menú del pie" className="hidden flex-wrap gap-x-4 gap-y-1 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-white/60 md:flex [@media(max-height:560px)]:!hidden">
          {items.map((l) => (
            <Link key={l.href} href={l.href} className={`transition-colors hover:text-champagne ${l.label === "Tienda" ? "text-[#ffd166]" : ""}`}>
              {l.label}
            </Link>
          ))}
        </nav>
        <span className="flex items-center">
          {SOCIALS.map((s) => {
            const I = Icon[s.name];
            return (
              <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid size-8 place-items-center text-champagne/80 transition-colors hover:text-white md:size-10 [@media(max-height:520px)]:!size-8">
                <I className="size-4.5" />
              </a>
            );
          })}
        </span>
        <Credit compact />
      </div>
      <p className="mt-1 hidden font-mono text-[0.56rem] uppercase tracking-[0.18em] text-white/35 md:block [@media(max-height:560px)]:!hidden">
        © {new Date().getFullYear()} Fronti · Booking {CONTACT.booking} · Prensa {CONTACT.prensa} ·{" "}
        <GuideLink className="transition-colors hover:text-white" />
      </p>
    </footer>
  );
}
