"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { stage } from "@/lib/stage";
import { useLang } from "@/lib/i18n";
import { SOCIALS } from "@/lib/data";
import { SHOP_LAUNCH, SHOP_PASSWORD_HASH } from "@/lib/flags";

const KEY = "fronti-shop-pass";

// el diamante 3D se carga aparte (three.js) para no frenar el primer pintado de la pantalla
const RealGem = dynamic(() => import("./RealGem"), { ssr: false, loading: () => <div style={{ width: 190, height: 190 }} /> });

/** SHA-256 en hexadecimal (la contraseña se compara siempre en minúsculas y sin espacios). */
async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text.trim().toLowerCase()));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function pad(n: number) {
  return String(Math.max(0, n)).padStart(2, "0");
}

/** Cuenta atrás hasta el lanzamiento. Arranca en blanco para no romper la hidratación. */
function Countdown() {
  const { t } = useLang();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    // sin fecha confirmada no hay cuenta atrás: se queda en "??"
    if (!SHOP_LAUNCH) return;
    const target = new Date(SHOP_LAUNCH).getTime();
    if (Number.isNaN(target)) return;
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const s = left == null ? null : Math.floor(left / 1000);
  const q = "??";
  const cells: [string, string, string][] = [
    [s == null ? q : pad(Math.floor(s / 86400)), t("Días", "Days"), "d"],
    [s == null ? q : pad(Math.floor((s % 86400) / 3600)), t("Horas", "Hours"), "h"],
    [s == null ? q : pad(Math.floor((s % 3600) / 60)), t("Min", "Min"), "m"],
    [s == null ? q : pad(s % 60), t("Seg", "Sec"), "s"],
  ];
  return (
    <div className="mt-7 flex items-start justify-center gap-2 sm:gap-4" role="timer" aria-label={s == null ? t("Fecha de apertura por confirmar", "Opening date to be announced") : t("Cuenta atrás para la apertura de la tienda", "Countdown to the store opening")}>
      {cells.map(([v, label, k], i) => (
        <div key={k} className="flex items-start gap-2 sm:gap-4">
          <div className="min-w-[3.6rem] text-center sm:min-w-[5rem]">
            <div className="glass rounded-md px-2 py-2.5 font-display text-[clamp(1.6rem,7.4vw,2.7rem)] font-normal leading-none tabular-nums text-champagne sm:py-3.5">{v}</div>
            <div className="mt-2 font-mono text-[0.5rem] uppercase tracking-[0.28em] text-ice/60 sm:text-[0.58rem]">{label}</div>
          </div>
          {i < cells.length - 1 && <span aria-hidden className="pt-2.5 font-display text-2xl text-gold/50 sm:pt-3.5 sm:text-4xl">·</span>}
        </div>
      ))}
    </div>
  );
}

/** Diamante que gira como una moneda (solo transform: va fluido en cualquier móvil). */
function SpinGem() {
  return (
    <span className="relative inline-block" style={{ perspective: 700, width: 92, height: 82 }} aria-hidden>
      <svg viewBox="0 0 100 90" width="92" height="82" className="[animation:diamondSpin_7s_linear_infinite]" style={{ transformStyle: "preserve-3d", filter: "drop-shadow(0 10px 22px rgba(70,130,255,0.45))" }}>
        <g stroke="#dff0ff" strokeOpacity="0.85" strokeWidth="0.9" strokeLinejoin="round">
          <path d="M2 30 20 4 36 30z" fill="#7fb8ff" />
          <path d="M20 4h30L36 30z" fill="#cfe6ff" />
          <path d="M50 4 36 30h28z" fill="#9ccaff" />
          <path d="M50 4h30L64 30z" fill="#b6d7ff" />
          <path d="M80 4 98 30H64z" fill="#6aa4f0" />
          <path d="M2 30h34L50 88z" fill="#3f78d6" />
          <path d="M36 30h28L50 88z" fill="#2a56ad" />
          <path d="M64 30h34L50 88z" fill="#3569c4" />
        </g>
        <path d="M24 9 36 9 30 21z" fill="#fff" opacity="0.4" />
      </svg>
    </span>
  );
}

/** Tienda en "Próximamente": cuenta atrás + contraseña (como la página de contraseña de Shopify) con la estética de Fronti.
 *  Con la contraseña correcta se ve la tienda real, para que el equipo pueda trabajar en ella antes del lanzamiento. */
export default function ShopSealed({ children }: { children: ReactNode }) {
  const { t } = useLang();
  const ig = SOCIALS.find((s) => s.name === "instagram");
  const [unlocked, setUnlocked] = useState<boolean | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);

  // ¿ya entró antes en este navegador?
  useEffect(() => {
    let ok = false;
    try {
      ok = localStorage.getItem(KEY) === SHOP_PASSWORD_HASH;
    } catch {
      /* modo privado */
    }
    setUnlocked(ok);
  }, []);

  // el museo 3D se pausa mientras esta pantalla lo tapa
  useEffect(() => {
    if (unlocked !== false) return;
    stage.set({ covered: true });
    return () => stage.set({ covered: false });
  }, [unlocked]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !value.trim()) return;
    setBusy(true);
    let ok = false;
    try {
      ok = (await sha256(value)) === SHOP_PASSWORD_HASH;
    } catch {
      ok = false;
    }
    setBusy(false);
    if (ok) {
      try {
        localStorage.setItem(KEY, SHOP_PASSWORD_HASH);
      } catch {
        /* modo privado */
      }
      setUnlocked(true);
    } else {
      setError(true);
      setShake((k) => k + 1);
    }
  };

  if (unlocked) return <>{children}</>;
  if (unlocked === null) return <div className="fixed inset-0 z-[60] bg-[#02040a]" />;

  return (
    <div className="fixed inset-0 z-[60] flex h-dvh flex-col overflow-y-auto bg-[#02040a] text-ice">
      {/* resplandor, retícula y haz de luz */}
      <div aria-hidden className="pointer-events-none fixed inset-0" style={{ background: "radial-gradient(ellipse at 50% 38%, rgba(60,110,220,0.3), transparent 62%)" }} />
      <div aria-hidden className="pointer-events-none fixed inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(127,184,255,.7)_1px,transparent_1px),linear-gradient(90deg,rgba(127,184,255,.7)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_50%_40%,#000,transparent_70%)]" />
      <div aria-hidden className="pointer-events-none fixed left-1/2 top-0 h-[70vh] w-[min(60vw,30rem)] -translate-x-1/2 bg-linear-to-b from-[#9cc8ff]/20 via-[#4a84f0]/8 to-transparent [clip-path:polygon(40%_0,60%_0,100%_100%,0_100%)]" />

      <header className="relative z-10 flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] sm:px-10">
        <Link href="/" className="group inline-flex min-h-11 items-center gap-2 font-mono text-[0.66rem] uppercase tracking-[0.28em] text-ice/80 transition-colors hover:text-champagne">
          <span aria-hidden className="transition-transform group-hover:-translate-x-1">←</span> {t("Volver al museo", "Back to the museum")}
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-8 text-center">
        <RealGem size={190} />
        <p className="eyebrow mt-6">Fronti Collection · Souvenir Shop</p>
        <h1 className="-mb-[0.1em] mt-3 bg-linear-to-b from-white via-champagne to-gold bg-clip-text pb-[0.1em] pt-[0.25em] font-display text-[clamp(2.1rem,9.4vw,4.6rem)] font-medium uppercase leading-[0.95] tracking-[0.08em] text-transparent">
          {t("Próximamente", "Coming soon")}
        </h1>
        <p className="mt-3 font-serif text-[clamp(1rem,3.4vw,1.3rem)] italic text-ice/80">{t("Entra con la contraseña.", "Enter using the password.")}</p>

        <Countdown />

        <form onSubmit={submit} className="mt-8 w-full max-w-sm" noValidate>
          <div key={shake} className={`glass flex items-stretch overflow-hidden rounded-md ${error ? "border-[#ff6b7a]/70" : ""} ${shake ? "[animation:sealShake_0.45s_both]" : ""}`}>
            <label htmlFor="shop-pass" className="sr-only">
              {t("Contraseña", "Password")}
            </label>
            <input
              id="shop-pass"
              type="password"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(false);
              }}
              autoComplete="current-password"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={t("Contraseña", "Password")}
              aria-invalid={error}
              className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-base text-champagne outline-none placeholder:text-ice/40"
            />
            <button type="submit" disabled={busy} className="shrink-0 border-l border-ice/20 px-5 font-mono text-[0.68rem] uppercase tracking-[0.3em] text-champagne transition-colors hover:bg-ice/10 disabled:opacity-60">
              {t("Entrar", "Enter")}
            </button>
          </div>
          <p className="mt-2 min-h-[1.25rem] font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[#ff8f9b]" role="alert">
            {error ? t("Contraseña incorrecta", "Wrong password") : ""}
          </p>
        </form>
      </main>

      <footer className="relative z-10 border-t border-ice/10 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-5 sm:px-10">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 sm:flex-row">
          <span className="font-display text-xs uppercase tracking-[0.3em] text-champagne">Fronti Collection</span>
          <nav aria-label="Enlaces" className="flex items-center gap-5 font-mono text-[0.6rem] uppercase tracking-[0.24em] text-ice/70">
            <Link href="/" className="transition-colors hover:text-champagne">{t("Museo", "Museum")}</Link>
            <Link href="/contacto" className="transition-colors hover:text-champagne">{t("Contacto", "Contact")}</Link>
            {ig && (
              <a href={ig.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-champagne">
                Instagram
              </a>
            )}
          </nav>
        </div>
        <p className="mt-3 text-center font-mono text-[0.55rem] uppercase tracking-[0.22em] text-ice/40">© {new Date().getFullYear()} Fronti Collection</p>
      </footer>
    </div>
  );
}
