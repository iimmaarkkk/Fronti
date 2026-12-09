"use client";

import { useCallback, useSyncExternalStore } from "react";

/* ---------------------------------------------------------------
   Idioma de la web (ES / EN). Se recuerda en el navegador; por defecto, el del navegador.
   Uso: const { t } = useLang();  t("Hola", "Hello")
---------------------------------------------------------------- */
export type Lang = "es" | "en";
const KEY = "fronti-lang";

let lang: Lang = "es";
let hydrated = false;
const subs = new Set<() => void>();

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const saved = localStorage.getItem(KEY) as Lang | null;
    if (saved === "es" || saved === "en") lang = saved;
    else if (/^en/i.test(navigator.language)) lang = "en";
  } catch {
    /* sin almacenamiento */
  }
  document.documentElement.lang = lang;
}

export const langApi = {
  get: () => lang,
  init: hydrate,
  subscribe(f: () => void) {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  },
  set(l: Lang) {
    lang = l;
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* ignora */
    }
    document.documentElement.lang = l;
    subs.forEach((f) => f());
  },
};

const subscribe = (f: () => void) => {
  hydrate();
  subs.add(f);
  // tras hidratar, avisa por si el idioma guardado difiere del de servidor
  queueMicrotask(f);
  return () => {
    subs.delete(f);
  };
};

export function useLang() {
  const l = useSyncExternalStore(subscribe, () => lang, () => "es" as Lang);
  const t = useCallback((es: string, en: string) => (l === "en" ? en : es), [l]);
  return { lang: l, t, set: langApi.set };
}
