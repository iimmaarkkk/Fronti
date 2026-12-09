"use client";

import { useEffect, useRef, useState } from "react";
import { TOP, art } from "@/lib/data";
import { Icon } from "@/components/Icons";

const Pause = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
    <rect x="6" y="5" width="4.2" height="14" rx="1" />
    <rect x="13.8" y="5" width="4.2" height="14" rx="1" />
  </svg>
);

/** Reproductor de la tienda: tres temas con vista previa de 30 s (misma idea que el de la tienda de referencia). */
export default function ShopPlayer() {
  const tracks = TOP.filter((t) => t.preview).slice(0, 3);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState<number | null>(null);

  useEffect(
    () => () => {
      audio.current?.pause();
    },
    [],
  );

  const toggle = (rank: number, url?: string) => {
    if (!url) return;
    if (!audio.current) audio.current = new Audio();
    const a = audio.current;
    if (on === rank) {
      a.pause();
      setOn(null);
      return;
    }
    a.src = url;
    a.onended = () => setOn(null);
    void a.play().catch(() => setOn(null));
    setOn(rank);
  };

  if (!tracks.length) return null;
  const cover = tracks[0];

  return (
    <div className="overflow-hidden rounded-2xl bg-linear-to-br from-[#2447ff] to-[#0b1fa8] p-3 shadow-[0_20px_60px_-20px_rgba(20,50,255,0.8)] sm:p-4">
      <div className="flex items-stretch gap-3 sm:gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art(cover.cover, 300)} alt="Portada" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="size-20 shrink-0 rounded-lg object-cover sm:size-28" />
        <ol className="min-w-0 flex-1 divide-y divide-white/15">
          {tracks.map((t, i) => {
            const active = on === t.rank;
            return (
              <li key={t.rank} className="flex min-h-12 items-center gap-2 py-1 sm:min-h-[3.1rem]">
                <span className="w-4 shrink-0 text-center font-mono text-[0.65rem] text-white/70">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-body text-[0.78rem] font-bold text-white">{t.title}</span>
                  <span className="block truncate font-body text-[0.65rem] text-white/70">{t.artist}</span>
                </span>
                <button
                  type="button"
                  onClick={() => toggle(t.rank, t.preview)}
                  aria-label={`${active ? "Pausar" : "Escuchar"} ${t.title}`}
                  className={`grid size-10 shrink-0 place-items-center rounded-full transition-colors ${active ? "bg-white text-[#0b1fa8]" : "border border-white/50 text-white hover:bg-white/15"}`}
                >
                  {active ? <Pause className="size-3.5" /> : <Icon.play className="size-3.5" />}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="mt-2 text-center font-mono text-[0.52rem] uppercase tracking-[0.22em] text-white/70">Vista previa de 30 s · El Lápiz Endiamantau</p>
    </div>
  );
}
