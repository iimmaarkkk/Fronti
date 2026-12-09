"use client";

import { useEffect } from "react";
import { FAQ, POLICIES } from "@/lib/legal";
import { LOCAL_PRODUCTS } from "@/lib/catalog";
import { FAQ_EN, POLICIES_EN, PRODUCT_EN, UI_EN } from "@/lib/en";
import { langApi } from "@/lib/i18n";

/* ---------------------------------------------------------------
   Traductor ES → EN del DOM de la tienda. Reemplaza en el navegador los textos en español por su
   traducción (y los restaura al volver a ES), incluidos los que aparecen después (cajones, ventanas, rutas nuevas).
   El diccionario sale de lib/en.ts; políticas, preguntas y productos se emparejan por posición con los originales.
---------------------------------------------------------------- */
const norm = (s: string) => s.replace(/\s+/g, " ").trim();
let DICT: Map<string, string> | null = null;

function dict() {
  if (DICT) return DICT;
  const m = new Map<string, string>();
  for (const [k, v] of Object.entries(UI_EN)) m.set(norm(k), v);
  POLICIES.forEach((p, i) => {
    const e = POLICIES_EN[i];
    if (!e) return;
    m.set(norm(p.title), e.title);
    m.set(norm(p.short), e.short);
    m.set(norm(p.intro), e.intro);
    p.sections.forEach((s, j) => {
      const es = e.sections[j];
      if (!es) return;
      m.set(norm(s.h), es.h);
      s.p.forEach((t, k) => es.p[k] && m.set(norm(t), es.p[k]));
    });
  });
  FAQ.forEach((g, i) => {
    const e = FAQ_EN[i];
    if (!e) return;
    m.set(norm(g.group), e.group);
    g.items.forEach((it, j) => {
      if (!e.items[j]) return;
      m.set(norm(it.q), e.items[j].q);
      m.set(norm(it.a), e.items[j].a);
    });
  });
  for (const p of LOCAL_PRODUCTS) {
    const e = PRODUCT_EN[p.handle];
    if (!e) continue;
    m.set(norm(p.title), e.title.toUpperCase() === e.title ? e.title : e.title);
    m.set(norm(p.desc), e.desc);
  }
  [["Nuevo", "New"], ["Edición limitada", "Limited edition"], ["Coleccionista", "Collector"], ["Solo +21", "21+ only"], ["Única", "One size"]].forEach(([a, b]) => m.set(a, b));
  return (DICT = m);
}

const PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^\((\d+) productos?\)$/, (m) => `(${m[1]} product${m[1] === "1" ? "" : "s"})`],
  [/^(\d+) resultados?$/, (m) => `${m[1]} result${m[1] === "1" ? "" : "s"}`],
  [/^Resultados para «(.+)»$/, (m) => `Results for “${m[1]}”`],
  [/^Nada para «(.+)»$/, (m) => `Nothing for “${m[1]}”`],
  [/^Ver todos los resultados de «(.+)»$/, (m) => `See all results for “${m[1]}”`],
  [/^(\d+) trazos?$/, (m) => `${m[1]} stroke${m[1] === "1" ? "" : "s"}`],
  [/^Carrito \((\d+)\)$/, (m) => `Cart (${m[1]})`],
  [/^Te faltan (.+) para el envío gratis$/, (m) => `You're ${m[1]} away from free shipping`],
  [/^Última actualización: 10 de noviembre de 2026$/, () => "Last updated: November 10, 2026"],
  [/^© (\d+) Fronti Collection\. Todos los derechos reservados\.$/, (m) => `© ${m[1]} Fronti Collection. All rights reserved.`],
  [/^© (\d+) Fronti Collection · (.+)\. Todos los derechos reservados\.$/, (m) => `© ${m[1]} Fronti Collection · ${m[2]}. All rights reserved.`],
  [/^Mi cuenta \((.+)\)$/, (m) => `My account (${m[1]})`],
  [/^Conectado con (.+)$/, (m) => `Connected with ${m[1]}`],
  [/^Talla: (.+)$/, (m) => `Size: ${m[1]}`],
  [/^Ver (.+), próximamente$/, (m) => `${m[1]}, coming soon`],
  [/^(.+), próximamente$/, (m) => `${m[1]}, coming soon`],
  [/^Vista (.+)$/, (m) => `View ${m[1]}`],
  [/^Elegir opciones de (.+)$/, (m) => `Choose options for ${m[1]}`],
];

function translate(src: string): string | null {
  const core = norm(src);
  if (!core) return null;
  const d = dict();
  let out = d.get(core) ?? null;
  if (out == null) for (const [re, fn] of PATTERNS) {
    const mm = core.match(re);
    if (mm) {
      out = fn(mm);
      break;
    }
  }
  if (out == null) return null;
  const lead = src.match(/^\s*/)?.[0] ?? "";
  const trail = src.match(/\s*$/)?.[0] ?? "";
  return lead + out + trail;
}

const ATTRS = ["placeholder", "aria-label", "title", "alt"] as const;
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CANVAS", "TEXTAREA"]);
const textState = new WeakMap<Node, { orig: string; tr: string }>();
const attrState = new WeakMap<Element, Map<string, { orig: string; tr: string }>>();

function processText(n: Text, en: boolean) {
  const p = n.parentElement;
  if (!p || SKIP.has(p.tagName) || p.closest("[data-no-translate]")) return;
  const s = textState.get(n);
  const cur = n.data;
  if (en) {
    if (s && cur === s.tr) return;
    const tr = translate(cur);
    if (tr != null && tr !== cur) {
      textState.set(n, { orig: cur, tr });
      n.data = tr;
    } else if (s) textState.delete(n);
  } else if (s && cur === s.tr) {
    n.data = s.orig;
    textState.delete(n);
  }
}

function processEl(el: Element, en: boolean) {
  if (el.closest("[data-no-translate]")) return;
  let st = attrState.get(el);
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v == null) continue;
    const s = st?.get(a);
    if (en) {
      if (s && v === s.tr) continue;
      const tr = translate(v);
      if (tr != null && tr !== v) {
        if (!st) attrState.set(el, (st = new Map()));
        st.set(a, { orig: v, tr });
        el.setAttribute(a, tr);
      }
    } else if (s && v === s.tr) {
      el.setAttribute(a, s.orig);
      st!.delete(a);
    }
  }
}

function walk(root: Node, en: boolean) {
  if (root.nodeType === Node.TEXT_NODE) return processText(root as Text, en);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (SKIP.has(el.tagName)) return;
  processEl(el, en);
  el.childNodes.forEach((c) => walk(c, en));
}

export default function Translator() {
  useEffect(() => {
    langApi.init();
    let en = langApi.get() === "en";
    let raf = 0;
    const pending = new Set<Node>();
    const flush = () => {
      raf = 0;
      pending.forEach((n) => n.isConnected && walk(n, en));
      pending.clear();
    };
    const queue = (n: Node) => {
      pending.add(n);
      if (!raf) raf = requestAnimationFrame(flush);
    };
    const mo = new MutationObserver((list) => {
      if (!en) return;
      for (const r of list) {
        if (r.type === "childList") r.addedNodes.forEach(queue);
        else if (r.type === "characterData") queue(r.target);
        else if (r.type === "attributes") queue(r.target);
      }
    });
    const start = () => {
      mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
      if (en) queue(document.body);
    };
    start();
    // cambio de idioma: recorre todo y restaura o traduce
    const onLang = () => {
      const now = langApi.get() === "en";
      if (now === en) return;
      en = now;
      walk(document.body, en);
    };
    const unsub = langApi.subscribe(onLang);
    const t = setTimeout(() => {
      en = langApi.get() === "en";
      if (en) walk(document.body, true);
    }, 400);
    return () => {
      mo.disconnect();
      unsub();
      clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
