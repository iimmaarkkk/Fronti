"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Portal from "@/components/Portal";
import { saveEmail } from "@/lib/account";
import { toast } from "@/lib/fx";
import { sound } from "@/lib/sound";
import Logo from "./Logo";

const KEY = "fronti-boletin";

/** Ventana de bienvenida igual que la de ortezclothing.es: logo, "Únete a la familia", correo y botón negro. Sale una vez, unos segundos después de entrar. */
export default function NewsletterPopup() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    let seen = false;
    try {
      seen = localStorage.getItem(KEY) === "1";
    } catch {
      /* ignora */
    }
    if (seen) return;
    const id = setTimeout(() => setOpen(true), 9000);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", k);
    const f = setTimeout(() => box.current?.querySelector<HTMLInputElement>("input")?.focus(), 500);
    return () => {
      window.removeEventListener("keydown", k);
      clearTimeout(f);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* ignora */
    }
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Escribe un correo válido.");
    saveEmail(email, "popup");
    sound.click();
    setDone(true);
    toast("Te avisaremos del lanzamiento");
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* ignora */
    }
    setTimeout(() => setOpen(false), 2600);
  };

  if (!mounted) return null;
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <motion.div className="shop-light fixed inset-0 z-[97] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <button type="button" aria-label="Cerrar" className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-[2px]" onClick={close} />
            <motion.div ref={box} role="dialog" aria-modal="true" aria-label="Únete a la familia" initial={{ opacity: 0, y: 28, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.97 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="relative max-h-[92dvh] w-full max-w-[23.75rem] overflow-y-auto bg-[#fff] px-6 pb-7 pt-9 text-center text-[#0a0a0a] shadow-2xl">
              <button type="button" onClick={close} aria-label="Cerrar" className="absolute right-2 top-2 grid size-11 place-items-center text-xl transition-opacity hover:opacity-50">✕</button>
              <Logo className="mx-auto h-14 w-auto" />
              <h2 className="mt-5 text-[0.95rem] font-bold uppercase tracking-[0.2em]">Únete a la familia</h2>
              {done ? (
                <p className="mt-5 text-[0.9rem] leading-relaxed text-black/70">¡Listo! Te escribiremos el día del lanzamiento de la colección 001.</p>
              ) : (
                <form onSubmit={submit} noValidate>
                  <p className="mx-auto mt-3 max-w-[18rem] text-[0.82rem] leading-relaxed text-black/65">Sé el primero en enterarte de lanzamientos, restocks y ediciones exclusivas.</p>
                  <label htmlFor="pop-mail" className="sr-only">Correo electrónico</label>
                  <input id="pop-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Tu correo" autoComplete="email" aria-invalid={!!err} className="mt-5 h-11 w-full border border-black/25 bg-transparent px-3 text-[0.9rem] outline-none transition-colors placeholder:text-black/40 focus:border-black" />
                  {err && <p role="alert" className="mt-1.5 text-left text-[0.76rem] text-[#b00020]">{err}</p>}
                  <button type="submit" className="mt-3 h-11 w-full bg-[#111] text-[0.72rem] font-bold uppercase tracking-[0.16em] text-[#fff] transition-colors hover:bg-[#333] active:scale-[0.99]">Suscribirme</button>
                  <p className="mt-4 text-[0.68rem] leading-relaxed text-black/50">
                    Al suscribirte aceptas recibir correos sobre nuestros lanzamientos. Puedes darte de baja cuando quieras. Consulta nuestra{" "}
                    <Link href="/tienda/politicas/privacidad" onClick={close} className="underline underline-offset-2">política de privacidad</Link>.
                  </p>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
