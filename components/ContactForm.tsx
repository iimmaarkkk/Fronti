"use client";

import { useState } from "react";
import { CONTACT, MANAGER } from "@/lib/data";
import { Icon } from "./Icons";

const TOPICS = ["Booking / shows", "Prensa", "Colaboración", "Otro"];

export default function ContactForm() {
  // Sin backend: abre el correo del usuario con el mensaje armado.
  // TODO: cambiar por un endpoint (Resend, Formspree, etc.) si se quiere envío directo.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const topic = String(f.get("topic"));
    const to = topic === "Prensa" ? CONTACT.prensa : CONTACT.booking;
    const body = `${f.get("message")}\n\n— ${f.get("name")} (${f.get("email")})`;
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(`[${topic}] ${f.get("name")}`)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form onSubmit={onSubmit} className="glass flex min-h-full flex-col gap-3 p-4 @md:gap-4 @md:p-6">
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="eyebrow mb-1 block [@media(max-height:640px)]:hidden">Nombre</span>
          <input name="name" required autoComplete="name" className="field" placeholder="Tu nombre" />
        </label>
        <label className="block">
          <span className="eyebrow mb-1 block [@media(max-height:640px)]:hidden">Email</span>
          <input name="email" type="email" required autoComplete="email" className="field" placeholder="tu@email.com" />
        </label>
      </div>
      <label className="block">
        <span className="eyebrow mb-1 block">Asunto</span>
        <select name="topic" className="field appearance-none">
          {TOPICS.map((t) => (
            <option key={t} className="bg-abyss">
              {t}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-h-0 flex-1 flex-col">
        <span className="eyebrow mb-1 block [@media(max-height:640px)]:hidden">Mensaje</span>
        <textarea name="message" required rows={2} className="field min-h-16 flex-1 resize-none" placeholder="Cuéntanos qué tienes en mente" />
      </label>
      <button type="submit" className="btn btn-solid w-full @md:w-auto @md:self-start">
        Enviar mensaje <Icon.arrow className="size-4" />
      </button>
    </form>
  );
}

/** Vista 2: ficha del management (El Parce MGMT) con contactos que se copian con un toque. */
export function ContactDirect() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (v: string) => {
    try {
      await navigator.clipboard.writeText(v);
    } catch {
      /* sin portapapeles */
    }
    navigator.vibrate?.(8);
    setCopied(v);
    setTimeout(() => setCopied(null), 1800);
  };
  const emails = [
    { label: "Booking y management", value: CONTACT.booking },
    { label: "Prensa", value: CONTACT.prensa },
  ];
  return (
    <div className="flex h-full min-h-0 flex-col [justify-content:safe_center] gap-3">
      <div className="relative flex min-h-0 flex-1 flex-col justify-center overflow-hidden rounded-2xl border border-gold/30 bg-linear-to-br from-gold/15 via-transparent to-transparent p-4 @lg:p-8">
        <span className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-gold/15 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full border border-gold/50 bg-black/40 font-display text-lg font-bold tracking-[0.08em] text-champagne @lg:size-20 @lg:text-2xl">EP</span>
          <div className="min-w-0">
            <p className="eyebrow">Management oficial</p>
            <p className="truncate font-display text-lg font-bold uppercase tracking-[0.08em] text-champagne @lg:text-3xl">{MANAGER.name}</p>
            <p className="truncate text-xs text-ice/65">
              {MANAGER.person} · {MANAGER.city}
            </p>
          </div>
        </div>
        <p className="relative mt-4 hidden max-w-md text-sm leading-relaxed text-ice/70 @lg:block">
          Representación oficial de FRONTI para shows, festivales, prensa, entrevistas y colaboraciones. Escríbeles y te responden directamente.
        </p>
        <ul className="relative mt-3 flex flex-wrap gap-1.5 @lg:mt-5">
          {["Booking", "Prensa", "Colaboraciones", "Entrevistas"].map((t) => (
            <li key={t} className="rounded-full border border-gold/30 px-2.5 py-1 font-mono text-[0.55rem] uppercase tracking-[0.16em] text-ice/75">
              {t}
            </li>
          ))}
        </ul>
      </div>

      <ul className="grid gap-2 @lg:grid-cols-2">
        {emails.map((d) => (
          <li key={d.label} className="glass flex items-center gap-2 p-2 pl-3.5 @lg:py-3">
            <a href={`mailto:${d.value}`} className="flex min-w-0 flex-1 items-center gap-3 py-1">
              <Icon.mail className="size-5 shrink-0 text-ice" />
              <span className="min-w-0">
                <span className="eyebrow block text-[0.55rem]!">{d.label}</span>
                <span className="block truncate text-[0.8rem] text-frost/90">{d.value}</span>
              </span>
            </a>
            <button
              type="button"
              onClick={() => copy(d.value)}
              aria-label={`Copiar ${d.value}`}
              className={`grid h-10 min-w-10 shrink-0 place-items-center rounded-full border px-2 font-mono text-[0.55rem] uppercase tracking-[0.12em] transition-colors ${copied === d.value ? "border-gold bg-gold text-[#041026]" : "border-ice/25 text-ice/80 hover:border-gold"}`}
            >
              {copied === d.value ? "✓ Copiado" : "Copiar"}
            </button>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-2 gap-2">
        <a href={MANAGER.instagram} target="_blank" rel="noopener noreferrer" className="btn btn-ghost min-h-12 gap-2 px-3!">
          <Icon.instagram className="size-4" /> Instagram
        </a>
        <a href={MANAGER.site} target="_blank" rel="noopener noreferrer" className="btn btn-solid min-h-12 gap-2 px-3!">
          Su web <Icon.arrow className="size-4" />
        </a>
      </div>
    </div>
  );
}
