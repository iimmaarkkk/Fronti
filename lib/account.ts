"use client";

import { useSyncExternalStore } from "react";

/* ---------------------------------------------------------------
   Cuenta del cliente. Con Shopify conectado, "Iniciar sesión con Shop" lleva al inicio de sesión real de la tienda
   (/account/login, donde Shopify ofrece Shop). Sin Shopify (modo demo) se guarda una sesión local para probar el flujo.
---------------------------------------------------------------- */
export type User = { email: string; name: string; via: "shop" | "email" };
const KEY = "fronti-cuenta";

let user: User | null = null;
let open = false;
let hydrated = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

const persist = () => {
  try {
    if (user) localStorage.setItem(KEY, JSON.stringify(user));
    else localStorage.removeItem(KEY);
  } catch {
    /* sin almacenamiento */
  }
};

export const SHOP_DOMAIN = process.env.NEXT_PUBLIC_SHOPIFY_DOMAIN || "";

export const accountApi = {
  signIn(email: string, via: User["via"] = "shop") {
    const name = email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    user = { email, name, via };
    persist();
    emit();
  },
  signOut() {
    user = null;
    persist();
    emit();
  },
  setOpen(v: boolean) {
    open = v;
    emit();
  },
  /** URL de inicio de sesión real cuando hay tienda Shopify */
  loginUrl: () => (SHOP_DOMAIN ? `https://${SHOP_DOMAIN}/account/login` : null),
};

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

export function useAccount() {
  if (!hydrated && typeof window !== "undefined") {
    hydrated = true;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) user = JSON.parse(raw) as User;
    } catch {
      /* ignora */
    }
  }
  const u = useSyncExternalStore(subscribe, () => user, () => null);
  const o = useSyncExternalStore(subscribe, () => open, () => false);
  return { user: u, open: o };
}

/** Suscripciones (avísame / newsletter): se guardan en el navegador en modo demo. */
export function saveEmail(email: string, source: string) {
  try {
    const raw = localStorage.getItem("fronti-avisos");
    const list: { email: string; source: string; at: number }[] = raw ? JSON.parse(raw) : [];
    if (!list.some((x) => x.email === email)) list.push({ email, source, at: Date.now() });
    localStorage.setItem("fronti-avisos", JSON.stringify(list));
  } catch {
    /* ignora */
  }
}
