"use client";

import { motion } from "framer-motion";
import { MANAGER, SOCIALS, TAGLINE, type SocialName } from "@/lib/data";
import { Icon } from "./Icons";

const MILESTONES = [
  { year: "2024", title: "Leche con Quik", text: "Su primera canción viral. Con ella empieza a sonar fuera de su barrio." },
  { year: "ENE 2025", title: "El Lápiz Endiamantau", text: "Su primer álbum, 8 temas. Nace el apodo y la forma de escribir: a presión." },
  { year: "JUL 2025", title: "V2 Real Life Shit", text: "Versión alternativa del debut, 7 temas más crudos y más reales." },
  { year: "OCT 2025", title: "El Diamond", text: "15 temas con Jon Z, Hanzel La H, Miky Woodz, White Bear y más." },
  { year: "ENE 2026", title: "Un Kiss (Remix) con Ozuna", text: "Su primera colaboración grande, con videoclip incluido." },
  { year: "JUN 2026", title: "EL DIAMOND FOREVER", text: "Su proyecto más grande: 26 temas con Myke Towers, De La Ghetto, Ñengo Flow y Casper Mágico." },
  { year: "AGO 2026", title: "IN GOD'S HANDS", text: "EP de 5 temas. Después, el remix de “La Gerencia” con Arcángel y Wisin." },
];

const FACTS = [
  { k: "Nombre", v: "Rafael Omar Madero López" },
  { k: "Origen", v: "Caguas, Puerto Rico" },
  { k: "Género", v: "Trap · Urbano" },
  { k: "Debut", v: "El Lápiz Endiamantau · ene 2025" },
];

/** Vista 1: foto y biografía juntas (como en Luar): retrato a la izquierda, texto a la derecha. */
export function BioMain() {
  return (
    <div className="grid h-full min-h-0 grid-cols-[6.5rem_1fr] gap-x-4 gap-y-3 @lg:grid-cols-[15rem_1fr] @lg:gap-x-10 [align-content:safe_center]">
      <div className="glass relative aspect-4/5 self-start overflow-hidden @lg:row-span-2 @lg:aspect-auto @lg:min-h-[18rem] @lg:self-stretch">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/fronti-bio.png" alt="FRONTI" className="absolute inset-0 size-full object-cover object-[50%_18%]" />
        <div className="absolute inset-0 bg-linear-to-t from-void/70 to-transparent" />
        <p className="absolute inset-x-0 bottom-2 hidden text-center font-mono text-[0.58rem] uppercase tracking-[0.22em] text-ice/80 @lg:block">Caguas · Puerto Rico</p>
      </div>

      <div className="min-w-0">
        <p className="eyebrow mb-1">El autor</p>
        <p className="bg-linear-to-r from-white via-champagne to-gold bg-clip-text pb-1 font-serif text-[clamp(1.7rem,7cqi,3.2rem)] italic leading-[0.95] text-transparent">{TAGLINE}</p>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 @lg:mt-4 @lg:gap-y-3">
          {FACTS.map((f) => (
            <div key={f.k} className="min-w-0 border-b border-ice/10 pb-1">
              <dt className="eyebrow text-[0.52rem]! @lg:text-[0.58rem]!">{f.k}</dt>
              <dd className="mt-0.5 truncate text-[0.75rem] text-frost @lg:text-sm">{f.v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="col-span-2 min-w-0 @lg:col-span-1 @lg:col-start-2">
        {/* estrecho: versión corta */}
        <p className="text-[0.82rem] leading-relaxed text-ice/75 @lg:hidden">
          Rapero, cantante y compositor de Caguas. Le dicen <em className="font-serif text-base text-frost">El Lápiz Endiamantau</em>: cada barra sale afilada y convierte lo vivido en diamante. De <strong className="text-frost">Leche con Quik</strong> (2024) y el álbum debut de 2025 a{" "}<strong className="text-frost">EL DIAMOND FOREVER</strong> (26 temas), el EP <strong className="text-frost">IN GOD&apos;S HANDS</strong> y el remix de <strong className="text-frost">“Un Kiss”</strong> con Ozuna.
        </p>
        {/* ancho: biografía completa */}
        <div className="hidden space-y-3 text-[0.92rem] leading-relaxed text-ice/75 @lg:block">
          <p>
            Rafael Omar Madero —FRONTI— es rapero, cantante y compositor de Caguas, Puerto Rico. Le dicen <em className="font-serif text-lg text-frost">El Lápiz Endiamantau</em> porque cada barra sale afilada y convierte lo vivido en diamante.
          </p>
          <p>
            Su primera canción en viralizarse fue <strong className="text-frost">Leche con Quik</strong>, en 2024. En 2025 soltó su primer álbum, <strong className="text-frost">El Lápiz Endiamantau</strong>, y su versión{" "}<strong className="text-frost">V2 Real Life Shit</strong>; ese año llegó <strong className="text-frost">El Diamond</strong>, que lo colocó entre los talentos emergentes de la música urbana en la isla.
          </p>
          <p>
            En 2026 sube de nivel: el remix de <strong className="text-frost">“Un Kiss”</strong> con Ozuna, <strong className="text-frost">EL DIAMOND FOREVER</strong> (26 temas), el EP <strong className="text-frost">IN GOD&apos;S HANDS</strong> y sencillos como MÁKINA, La Pureza o La Gerencia (Remix).
          </p>
        </div>
      </div>
    </div>
  );
}

/** Vista 2: trayectoria. */
export function BioTimeline() {
  return (
    <ol className="grid h-full min-h-[14rem] grid-cols-2 auto-rows-fr gap-x-3 gap-y-1 @lg:gap-x-8 @lg:gap-y-3">
      {MILESTONES.map((m, i) => (
        <motion.li
          key={m.title}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.05 * i, duration: 0.5 }}
          className="relative flex flex-col justify-center border-l border-gold/30 py-1 pl-4 @lg:rounded-r-xl @lg:bg-white/[0.02] @lg:py-3 @lg:pl-6"
        >
          <span className="absolute -left-[0.4rem] top-1/2 size-3 -translate-y-1/2 rotate-45 border border-ice bg-void" />
          <p className="font-mono text-[0.6rem] text-gold @lg:text-xs">{m.year}</p>
          <h3 className="font-display text-[0.72rem] font-bold uppercase leading-tight tracking-tight @lg:text-lg">{m.title}</h3>
          <p className="mt-0.5 text-[0.68rem] leading-snug text-ice/60 @lg:mt-1 @lg:text-sm [@media(max-height:640px)]:hidden">{m.text}</p>
        </motion.li>
      ))}
    </ol>
  );
}

const COPY: Record<SocialName, string> = {
  instagram: "Día a día y backstage",
  youtube: "Videoclips y directos",
  spotify: "Todo el catálogo",
  tiktok: "Clips y tendencias",
  applemusic: "Álbumes y sencillos",
};

/** Vista 3: redes como tarjetas grandes que llenan el panel. */
export function BioSocials() {
  const cards = [
    ...SOCIALS.map((s) => ({ key: s.name as string, label: s.label, sub: COPY[s.name], href: s.href, Ico: Icon[s.name] })),
    { key: "mgmt", label: "Management", sub: MANAGER.name, href: MANAGER.site, Ico: Icon.mail },
  ];
  return (
    <ul className="grid h-full min-h-[15rem] auto-rows-fr grid-cols-2 gap-3 @lg:grid-cols-3 @lg:gap-4">
      {cards.map((c, i) => (
        <motion.li key={c.key} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * i, duration: 0.5 }}>
          <a
            href={c.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-gold/25 bg-linear-to-br from-gold/10 via-transparent to-transparent p-4 transition-colors hover:border-gold @lg:p-5"
          >
            <span className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-gold/20 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
            <span className="grid size-11 place-items-center rounded-full border border-gold/40 bg-black/30 text-champagne transition-transform duration-300 group-hover:scale-110 @lg:size-14">
              <c.Ico className="size-5 @lg:size-6" />
            </span>
            <span className="flex items-end justify-between gap-2">
              <span className="min-w-0">
                <span className="block truncate font-display text-[0.95rem] font-bold uppercase tracking-[0.08em] text-champagne @lg:text-lg">{c.label}</span>
                <span className="block truncate text-[0.7rem] text-ice/60 @lg:text-xs">{c.sub}</span>
              </span>
              <span className="text-gold transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden>
                ↗
              </span>
            </span>
          </a>
        </motion.li>
      ))}
    </ul>
  );
}
