"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Portal from "@/components/Portal";
import { accountApi, useAccount } from "@/lib/account";
import { toast } from "@/lib/fx";
import { stage } from "@/lib/stage";
import { useCart } from "@/lib/shop";
import { tap } from "./ShopBits";

export function PersonIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20c.9-3.6 3.8-5.4 7.5-5.4s6.6 1.8 7.5 5.4" />
    </svg>
  );
}

/** Botón de cuenta de la cabecera: persona (o inicial si hay sesión). */
export function AccountButton() {
  const { user } = useAccount();
  return (
    <button type="button" aria-label={user ? `Mi cuenta (${user.email})` : "Iniciar sesión"} onClick={() => { tap(); accountApi.setOpen(true); }} className="relative grid size-10 place-items-center text-inherit transition-opacity hover:opacity-60">
      {user ? <span className="keep-round grid size-6 place-items-center rounded-full bg-black text-[0.62rem] font-bold text-[#fff]">{user.name.charAt(0)}</span> : <PersonIcon />}
    </button>
  );
}

/** Cajón de cuenta: "Iniciar sesión con Shop" + correo. Con Shopify conectado redirige al inicio de sesión real de la tienda. */
export default function AccountModal() {
  const { user, open } = useAccount();
  const { count } = useCart();
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && accountApi.setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  const close = () => accountApi.setOpen(false);
  const shopLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Escribe un correo válido.");
    setErr("");
    const url = accountApi.loginUrl();
    if (url) {
      window.location.href = `${url}?login_hint=${encodeURIComponent(email)}`;
      return;
    }
    setBusy(true);
    setTimeout(() => {
      accountApi.signIn(email, "shop");
      setBusy(false);
      setEmail("");
      toast("Sesión iniciada con Shop (modo demo)");
    }, 900);
  };

  if (!mounted) return null;
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <motion.div className="shop-light fixed inset-0 z-[92]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <button type="button" aria-label="Cerrar" className="absolute inset-0 bg-black/40" onClick={close} />
            <motion.aside role="dialog" aria-label="Mi cuenta" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-y-0 right-0 flex w-[min(100vw,26rem)] flex-col bg-[#fff] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
              <div className="flex items-center justify-between border-b border-black/10 px-5 py-4">
                <h2 className="text-[0.8rem] font-bold uppercase tracking-[0.2em]">{user ? "Mi cuenta" : "Iniciar sesión"}</h2>
                <button type="button" onClick={close} aria-label="Cerrar" className="grid size-9 place-items-center text-lg transition-opacity hover:opacity-50">✕</button>
              </div>

              {user ? (
                <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-6">
                  <div className="flex items-center gap-4">
                    <span className="keep-round grid size-14 place-items-center rounded-full bg-black text-xl font-bold text-[#fff]">{user.name.charAt(0)}</span>
                    <div className="min-w-0">
                      <p className="truncate text-lg font-bold">{user.name}</p>
                      <p className="truncate text-[0.82rem] text-black/55">{user.email}</p>
                      <p className="mt-1 text-[0.66rem] font-bold uppercase tracking-[0.16em] text-black/40">Conectado con {user.via === "shop" ? "Shop" : "correo"}</p>
                    </div>
                  </div>
                  <ul className="mt-8 divide-y divide-black/10 border-y border-black/10 text-[0.78rem] font-bold uppercase tracking-[0.14em]">
                    <li>
                      <button type="button" onClick={() => { close(); stage.set({ cartOpen: true }); }} className="flex w-full items-center justify-between py-4 transition-opacity hover:opacity-55">
                        Mi carrito <span className="text-black/45">{count}</span>
                      </button>
                    </li>
                    <li className="flex items-center justify-between py-4 text-black/45">
                      Mis pedidos <span className="text-[0.66rem]">Aún no tienes pedidos</span>
                    </li>
                    <li className="flex items-center justify-between py-4 text-black/45">
                      Avisos de lanzamiento <span className="text-[0.66rem]">Activados</span>
                    </li>
                  </ul>
                  <p className="mt-5 text-[0.78rem] leading-relaxed text-black/55">Tus pedidos y direcciones aparecerán aquí cuando se abra la venta de la colección.</p>
                  <button type="button" onClick={() => { accountApi.signOut(); toast("Sesión cerrada"); }} className="mt-auto h-12 w-full border border-black text-[0.7rem] font-bold uppercase tracking-[0.18em] transition-colors hover:bg-black hover:text-[#fff]">
                    Cerrar sesión
                  </button>
                </div>
              ) : (
                <form onSubmit={shopLogin} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-6">
                  <p className="text-[0.95rem] leading-relaxed">Entra para seguir tus pedidos, guardar tus datos y comprar más rápido cuando salga la colección.</p>
                  <label htmlFor="acc-email" className="mt-6 text-[0.68rem] font-bold uppercase tracking-[0.16em]">Correo electrónico</label>
                  <input id="acc-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" className="mt-2 h-12 border border-black/30 bg-transparent px-3 text-[0.95rem] outline-none transition-colors focus:border-black" />
                  {err && <p role="alert" className="mt-2 text-[0.78rem] text-[#b00020]">{err}</p>}
                  <button type="submit" disabled={busy} className="mt-4 flex h-12 w-full items-center justify-center gap-2 bg-[#5a31f4] text-[0.9rem] font-bold text-[#fff] transition-[filter,transform] hover:brightness-110 active:scale-[0.99] disabled:opacity-70">
                    {busy ? "Conectando…" : <>Iniciar sesión con <span className="text-[1.05rem] font-black tracking-tight">shop</span></>}
                  </button>
                  <p className="mt-3 text-[0.72rem] leading-relaxed text-black/50">Shop te enviará un código a tu correo para confirmar que eres tú. Sin contraseñas.</p>
                  <div className="my-6 flex items-center gap-3 text-[0.62rem] font-bold uppercase tracking-[0.2em] text-black/35">
                    <span className="h-px flex-1 bg-black/15" /> o <span className="h-px flex-1 bg-black/15" />
                  </div>
                  <button type="button" onClick={() => { close(); stage.set({ cartOpen: true }); }} className="h-12 w-full border border-black text-[0.7rem] font-bold uppercase tracking-[0.18em] transition-colors hover:bg-black hover:text-[#fff]">
                    Continuar como invitado
                  </button>
                  <p className="mt-auto pt-8 text-[0.66rem] leading-relaxed text-black/40">
                    {accountApi.loginUrl() ? "Al continuar irás al inicio de sesión seguro de la tienda." : "Modo demo: la sesión se guarda solo en tu navegador. Con la tienda de Shopify conectada, este botón lleva al inicio de sesión real de Shop."}
                  </p>
                </form>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
