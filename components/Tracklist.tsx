"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { art, fmtDate, fmtTime, listenLinks, type Album } from "@/lib/data";
import { Icon } from "./Icons";
import Portal from "./Portal";

const Pause = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
    <rect x="6" y="5" width="4.2" height="14" rx="1" />
    <rect x="13.8" y="5" width="4.2" height="14" rx="1" />
  </svg>
);

/** Tracklist real del álbum, con previews de 30 s de Apple Music. */
export default function Tracklist({ album, onClose }: { album: Album; onClose: () => void }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const long = album.tracks.length > 10;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      audio.current?.pause();
    };
  }, [onClose]);

  const toggle = (i: number) => {
    if (!audio.current) audio.current = new Audio();
    const a = audio.current;
    if (playing === i) {
      a.pause();
      setPlaying(null);
      return;
    }
    a.src = album.tracks[i].preview;
    a.onended = () => (i + 1 < album.tracks.length ? toggle(i + 1) : setPlaying(null));
    void a.play().catch(() => setPlaying(null));
    setPlaying(i);
  };

  return (
    <Portal>
    <motion.div
      className="fixed inset-0 z-[90] grid place-items-center bg-black/90 p-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Tracklist de ${album.title}`}
    >
      <motion.div
        initial={{ scale: 0.95, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-2xl border border-gold/30 bg-[#04070e] md:flex-row ${long ? "max-w-5xl" : "max-w-3xl"}`}
      >
        <div className="flex shrink-0 gap-4 border-b border-gold/15 p-4 md:w-72 md:flex-col md:border-b-0 md:border-r md:p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art(album.cover)} alt={`Portada de ${album.title}`} referrerPolicy="no-referrer" className="size-24 shrink-0 rounded-lg object-cover shadow-[0_20px_50px_-20px_rgba(127,184,255,0.6)] md:size-auto md:w-full" />
          <div className="min-w-0">
            <p className="eyebrow">{album.kind}</p>
            <h3 className="mt-1 font-display text-lg font-bold uppercase leading-tight tracking-tight md:text-xl">{album.title}</h3>
            <p className="mt-1 font-mono text-[0.66rem] uppercase tracking-[0.18em] text-ice/60">
              {fmtDate(album.date)} · {album.tracks.length} temas
            </p>
            <div className="mt-3 hidden flex-wrap gap-2 md:flex">
              {listenLinks(album.title, album.apple).map((l) => (
                <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="rounded-full border border-ice/25 px-3 py-2 font-mono text-[0.6rem] uppercase tracking-[0.14em] text-ice transition-colors hover:border-gold hover:text-white">
                  {l.label}
                </a>
              ))}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="ml-auto grid size-10 shrink-0 place-items-center rounded-full border border-ice/25 md:hidden">
            <Icon.close className="size-4" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="hidden items-center justify-between px-6 pt-5 md:flex">
            <p className="eyebrow">Tracklist · preview 30 s</p>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="grid size-9 place-items-center rounded-full border border-ice/25 transition-colors hover:border-gold">
              <Icon.close className="size-4" />
            </button>
          </div>
          <ol className={`min-h-0 flex-1 overflow-y-auto p-2 md:p-4 ${long ? "md:grid md:auto-rows-min md:grid-cols-2 md:gap-x-4" : ""}`}>
            {album.tracks.map((t, i) => {
              const on = playing === i;
              const feat = t.artist?.replace(/^Fronti(,| &)? ?/, "");
              return (
                <li key={t.n}>
                  <button
                    type="button"
                    onClick={() => toggle(i)}
                    aria-label={`${on ? "Pausar" : "Escuchar"} ${t.title}`}
                    className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-lg px-2 py-1.5 text-left transition-colors ${on ? "bg-gold/15" : "hover:bg-white/5"}`}
                  >
                    <span className={`grid size-9 shrink-0 place-items-center rounded-full border transition-colors ${on ? "border-gold bg-gold text-[#041026]" : "border-ice/25 text-ice/80 group-hover:border-gold"}`}>
                      {on ? <Pause className="size-3.5" /> : <Icon.play className="size-3.5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-frost">
                        <span className="mr-2 font-mono text-[0.65rem] text-gold">{String(t.n).padStart(2, "0")}</span>
                        {t.title}
                      </span>
                      {feat && <span className="block truncate text-[0.7rem] text-ice/55">con {feat}</span>}
                    </span>
                    <span className="font-mono text-[0.65rem] text-ice/45">{fmtTime(t.ms)}</span>
                    {on && <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gold" style={{ animation: "preview 30s linear forwards" }} />}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </motion.div>
    </motion.div>
    </Portal>
  );
}
