"use client";

import { useEffect, useRef, useState } from "react";
import { art, TOP } from "@/lib/data";
import { Icon } from "./Icons";

const Pause = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
    <rect x="6" y="5" width="4.2" height="14" rx="1" />
    <rect x="13.8" y="5" width="4.2" height="14" rx="1" />
  </svg>
);

/** Vista 2 de la discografía: los temas que más han sonado, con preview de 30 s. */
export default function TopPerformance() {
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

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <p className="hidden shrink-0 items-center gap-3 font-mono text-[0.62rem] uppercase tracking-[0.22em] text-ice/55 @lg:flex">
        <span className="h-px w-6 bg-gold" /> Los temas que más suenan
      </p>
      <ol className="grid min-h-0 flex-1 auto-rows-fr gap-x-10 @lg:grid-flow-col @lg:grid-cols-2 @lg:grid-rows-5">
        {TOP.map((t) => {
          const active = on === t.rank;
          return (
            <li key={t.rank} className={`${t.rank > 7 ? "[@media(max-height:640px)]:hidden " : ""}group relative flex items-center gap-2.5 overflow-hidden border-b border-ice/10 py-0.5 @lg:gap-4 @lg:py-2`}>
              <span className={`w-6 shrink-0 text-center font-display text-base font-bold @lg:w-9 @lg:text-2xl ${t.rank === 1 ? "text-gold" : "text-ice/50"}`}>{t.rank}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={art(t.cover, 200)} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-9 shrink-0 rounded-md object-cover @lg:size-14 @lg:rounded-lg" />
              <a href={t.apple} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1">
                <span className="block truncate font-display text-[0.82rem] font-bold uppercase leading-tight tracking-tight @lg:text-base">{t.title}</span>
                <span className="block truncate text-[0.7rem] text-ice/55 @lg:text-sm">{t.artist}</span>
              </a>
              {t.preview ? (
                <button
                  type="button"
                  onClick={() => toggle(t.rank, t.preview)}
                  aria-label={`${active ? "Pausar" : "Escuchar"} ${t.title}`}
                  className={`grid size-9 shrink-0 place-items-center rounded-full border transition-colors @lg:size-11 ${active ? "border-gold bg-gold text-[#041026]" : "border-ice/25 text-ice/80 hover:border-gold"}`}
                >
                  {active ? <Pause className="size-3.5" /> : <Icon.play className="size-3.5" />}
                </button>
              ) : (
                <a href={t.apple} target="_blank" rel="noopener noreferrer" aria-label={`${t.title} en Apple Music`} className="grid size-9 shrink-0 place-items-center rounded-full border border-ice/25 text-ice/80 hover:border-gold">
                  <Icon.applemusic className="size-4" />
                </a>
              )}
              {active && <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gold" style={{ animation: "preview 30s linear forwards" }} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
