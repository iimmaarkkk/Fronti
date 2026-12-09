"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CONTACT, SOCIALS } from "@/lib/data";
import { FAQ, POLICIES, STORE, policyBySlug } from "@/lib/legal";
import { toast } from "@/lib/fx";
import { Icon } from "@/components/Icons";
import ShopShell from "./ShopShell";
import { NotifyForm } from "./ShopBits";

const rise = { initial: { opacity: 0, y: 22 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-40px" }, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } };

function PageHead({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: string }) {
  return (
    <motion.header initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="border-b border-black/10 pb-8 pt-10 sm:pt-14">
      <p className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-black/45">{eyebrow}</p>
      <h1 className="mt-3 max-w-4xl text-[clamp(2rem,6vw,4.4rem)] font-bold uppercase leading-[0.98] tracking-[-0.02em]">{title}</h1>
      {lead && <p className="mt-5 max-w-2xl text-[1rem] leading-relaxed text-black/65">{lead}</p>}
    </motion.header>
  );
}

const wrap = "mx-auto w-full max-w-[1400px] px-4 pb-6 sm:px-7";

/* ---------------- Contacto ---------------- */
const TOPICS = ["Un pedido", "Envíos", "Devoluciones y cambios", "Producto y tallas", "Prensa o booking", "Otro"];

export function ContactPage() {
  const [f, setF] = useState({ name: "", email: "", topic: TOPICS[0], order: "", msg: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  useEffect(() => {
    document.querySelector("[data-shop-scroll]")?.scrollTo({ top: 0 });
  }, []);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 2) er.name = "Dinos tu nombre.";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = "Escribe un correo válido.";
    if (f.msg.trim().length < 10) er.msg = "Cuéntanos un poco más (mínimo 10 caracteres).";
    setErr(er);
    if (Object.keys(er).length) return;
    // sin servidor propio: abre el correo del usuario con el mensaje preparado
    const body = `${f.msg}\n\n— ${f.name}${f.order ? `\nPedido: ${f.order}` : ""}\nCorreo: ${f.email}`;
    const to = f.topic === "Prensa o booking" ? CONTACT.prensa : CONTACT.booking;
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(`[${f.topic}] Fronti Collection`)}&body=${encodeURIComponent(body)}`;
    setSent(true);
    toast("Se ha abierto tu correo con el mensaje preparado");
  };
  const inp = "mt-2 h-12 w-full border border-black/30 bg-transparent px-3 text-[0.95rem] outline-none transition-colors focus:border-black";
  const lab = "text-[0.68rem] font-bold uppercase tracking-[0.16em]";
  return (
    <ShopShell>
      <div className={wrap}>
        <PageHead eyebrow="Contacto" title="Hablemos" lead="Pedidos, envíos, tallas, prensa o simplemente decirnos hola. Respondemos en 24–48 horas hábiles." />
        <div className="grid gap-12 py-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
          {sent ? (
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="self-start border border-black p-8">
              <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em]">Mensaje preparado</p>
              <p className="mt-3 text-2xl font-bold leading-tight">Gracias, {f.name.split(" ")[0]}.</p>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-black/65">Se ha abierto tu aplicación de correo con el mensaje listo para enviar a {CONTACT.booking}. Pulsa «enviar» allí y te respondemos pronto. Si no se abrió, escríbenos directamente a ese correo.</p>
              <button type="button" onClick={() => setSent(false)} className="mt-6 h-11 border border-black px-6 text-[0.68rem] font-bold uppercase tracking-[0.18em] transition-colors hover:bg-black hover:text-[#fff]">Escribir otro mensaje</button>
            </motion.div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="c-name" className={lab}>Nombre</label>
                <input id="c-name" value={f.name} onChange={set("name")} autoComplete="name" className={inp} aria-invalid={!!err.name} />
                {err.name && <p role="alert" className="mt-1 text-[0.78rem] text-[#b00020]">{err.name}</p>}
              </div>
              <div>
                <label htmlFor="c-mail" className={lab}>Correo</label>
                <input id="c-mail" type="email" value={f.email} onChange={set("email")} autoComplete="email" className={inp} aria-invalid={!!err.email} />
                {err.email && <p role="alert" className="mt-1 text-[0.78rem] text-[#b00020]">{err.email}</p>}
              </div>
              <div>
                <label htmlFor="c-topic" className={lab}>Tema</label>
                <select id="c-topic" value={f.topic} onChange={set("topic")} className={inp}>
                  {TOPICS.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="c-order" className={lab}>Nº de pedido <span className="font-normal normal-case tracking-normal text-black/40">(opcional)</span></label>
                <input id="c-order" value={f.order} onChange={set("order")} placeholder="#1001" className={inp} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="c-msg" className={lab}>Mensaje</label>
                <textarea id="c-msg" rows={6} value={f.msg} onChange={set("msg")} className={`${inp} h-auto py-3`} aria-invalid={!!err.msg} />
                {err.msg && <p role="alert" className="mt-1 text-[0.78rem] text-[#b00020]">{err.msg}</p>}
              </div>
              <div className="sm:col-span-2">
                <button type="submit" className="h-12 w-full bg-black text-[0.72rem] font-bold uppercase tracking-[0.2em] text-[#fff] transition-colors hover:bg-[#222] sm:w-auto sm:px-12">Enviar mensaje</button>
                <p className="mt-3 text-[0.72rem] text-black/45">Usamos tus datos solo para responderte. Mira la <Link href="/tienda/politicas/privacidad" className="underline underline-offset-2">política de privacidad</Link>.</p>
              </div>
            </form>
          )}

          <aside className="space-y-8">
            <div>
              <p className={lab}>Correo</p>
              <a href={`mailto:${CONTACT.booking}`} className="mt-2 block text-[1.15rem] font-bold underline-offset-4 hover:underline">{CONTACT.booking}</a>
              <p className="mt-1 text-[0.8rem] text-black/55">Prensa: <a href={`mailto:${CONTACT.prensa}`} className="underline underline-offset-2">{CONTACT.prensa}</a></p>
            </div>
            <div>
              <p className={lab}>Dónde estamos</p>
              <p className="mt-2 text-[0.95rem]">{STORE.place}</p>
              <p className="mt-1 text-[0.8rem] text-black/55">Recogida en San Juan según disponibilidad.</p>
            </div>
            <div>
              <p className={lab}>Respuesta</p>
              <p className="mt-2 text-[0.95rem]">Lunes a viernes, en 24–48 horas hábiles.</p>
            </div>
            <div>
              <p className={lab}>Redes</p>
              <span className="mt-1 flex">
                {SOCIALS.map((s) => {
                  const I = Icon[s.name];
                  return (
                    <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid size-11 place-items-center transition-opacity hover:opacity-55">
                      <I className="size-5" />
                    </a>
                  );
                })}
              </span>
            </div>
            <div className="grid gap-2 text-[0.8rem] font-bold uppercase tracking-[0.12em]">
              {[
                ["Preguntas frecuentes", "/tienda/faq"],
                ["Envíos", "/tienda/politicas/envios"],
                ["Devoluciones y reembolsos", "/tienda/politicas/devoluciones"],
                ["Booking y prensa del museo", "/contacto"],
              ].map(([t, h]) => (
                <Link key={h} href={h} className="flex items-center justify-between border-b border-black/10 py-3 transition-opacity hover:opacity-55">
                  {t} <span aria-hidden>→</span>
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </ShopShell>
  );
}

/* ---------------- Sobre Fronti ---------------- */
export function AboutPage() {
  useEffect(() => {
    document.querySelector("[data-shop-scroll]")?.scrollTo({ top: 0 });
  }, []);
  const vals = [
    ["Pieza a pieza", "Cada diseño nace de lo que se expone en el museo: el diamante, el lápiz, la sala."],
    ["Tiradas cortas", "Preferimos pocas unidades bien hechas a mucho stock. Algunas piezas serán numeradas."],
    ["Hecho para durar", "Algodón pesado, bordados firmes y acabados cuidados."],
    ["Cerca de ti", "Enviamos a Puerto Rico y EE. UU., con recogida en San Juan."],
  ];
  return (
    <ShopShell>
      <div className={wrap}>
        <PageHead eyebrow="Sobre Fronti" title="La tienda del museo" lead="Fronti Collection es la tienda oficial del museo de El Lápiz Endiamantau: la forma de llevarte a casa un pedazo de lo que se ve en las vitrinas." />
        <div className="grid gap-12 py-12 lg:grid-cols-2 lg:gap-20">
          <motion.div {...rise} className="space-y-5 text-[1.02rem] leading-[1.75] text-black/75">
            <p>El museo reúne la música, los directos, las fotos y la historia de FRONTI en cinco salas. La tienda es la sexta: allí viven las piezas que puedes tocar, ponerte y regalar.</p>
            <p>La colección 001 reúne camisas, hoodies, accesorios, un vinilo y arte. Mientras llega el día del lanzamiento, todo aparece como «Coming soon»: deja tu correo y serás de los primeros en enterarte.</p>
            <p>Si tienes cualquier duda, estamos a un mensaje de distancia.</p>
            <div className="flex flex-wrap gap-3 pt-3">
              <Link href="/tienda/catalogo" className="inline-flex h-12 items-center bg-black px-8 text-[0.72rem] font-bold uppercase tracking-[0.18em] text-[#fff] transition-opacity hover:opacity-85">Ver la colección</Link>
              <Link href="/museo" className="inline-flex h-12 items-center border border-black px-8 text-[0.72rem] font-bold uppercase tracking-[0.18em] transition-colors hover:bg-black hover:text-[#fff]">Visitar el museo</Link>
            </div>
          </motion.div>
          <motion.div {...rise} className="relative aspect-[4/3] overflow-hidden bg-[#0b1a3a]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hero-b.jpg" alt="Interior de la tienda Fronti Collection" className="h-full w-full object-cover" loading="lazy" />
          </motion.div>
        </div>
        <ul className="grid gap-px border-y border-black/10 bg-black/10 sm:grid-cols-2 lg:grid-cols-4">
          {vals.map(([t, d], i) => (
            <motion.li key={t} {...rise} transition={{ ...rise.transition, delay: i * 0.07 }} className="bg-[#fff] p-6">
              <p className="text-[0.66rem] font-bold uppercase tracking-[0.2em] text-black/35">0{i + 1}</p>
              <p className="mt-3 text-[1.05rem] font-bold uppercase tracking-[0.06em]">{t}</p>
              <p className="mt-2 text-[0.85rem] leading-relaxed text-black/60">{d}</p>
            </motion.li>
          ))}
        </ul>
        <div className="mx-auto my-16 max-w-xl text-center">
          <p className="text-[1.6rem] font-bold uppercase leading-tight tracking-tight">Entérate del lanzamiento</p>
          <div className="mt-5 text-left"><NotifyForm source="about" label="Tu correo" /></div>
        </div>
      </div>
    </ShopShell>
  );
}

/* ---------------- Preguntas frecuentes ---------------- */
export function FaqPage() {
  const [q, setQ] = useState("");
  useEffect(() => {
    document.querySelector("[data-shop-scroll]")?.scrollTo({ top: 0 });
  }, []);
  const n = q.trim().toLowerCase();
  const groups = FAQ.map((g) => ({ ...g, items: g.items.filter((i) => !n || `${i.q} ${i.a}`.toLowerCase().includes(n)) })).filter((g) => g.items.length);
  return (
    <ShopShell>
      <div className={wrap}>
        <PageHead eyebrow="Ayuda" title="Preguntas frecuentes" lead="Lo que más nos preguntan sobre pedidos, envíos, devoluciones y la colección." />
        <div className="mx-auto max-w-3xl py-10">
          <label htmlFor="faq-q" className="sr-only">Buscar en las preguntas</label>
          <input id="faq-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca una pregunta…" className="h-12 w-full border border-black/30 bg-transparent px-4 text-[0.95rem] outline-none focus:border-black" />
          {groups.map((g) => (
            <section key={g.group} className="mt-10">
              <h2 className="text-[0.72rem] font-bold uppercase tracking-[0.22em] text-black/45">{g.group}</h2>
              <div className="mt-2 divide-y divide-black/10 border-y border-black/10">
                {g.items.map((i) => (
                  <details key={i.q} className="group">
                    <summary className="flex cursor-pointer select-none items-center justify-between gap-4 py-4 text-[0.95rem] font-bold">
                      {i.q}
                      <span aria-hidden className="text-xl font-normal transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="pb-5 pr-8 text-[0.9rem] leading-relaxed text-black/65">{i.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
          {groups.length === 0 && <p className="py-14 text-center text-black/55">No hay preguntas que coincidan. <Link href="/tienda/contacto" className="underline underline-offset-2">Escríbenos</Link> y te ayudamos.</p>}
          <div className="mt-12 border border-black p-6 text-center">
            <p className="text-lg font-bold">¿No encuentras lo que buscas?</p>
            <Link href="/tienda/contacto" className="mt-4 inline-flex h-11 items-center bg-black px-8 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-[#fff]">Contactar</Link>
          </div>
        </div>
      </div>
    </ShopShell>
  );
}

/* ---------------- Políticas ---------------- */
export function PolicyPage({ slug }: { slug: string }) {
  const p = policyBySlug(slug);
  useEffect(() => {
    document.querySelector("[data-shop-scroll]")?.scrollTo({ top: 0 });
  }, [slug]);
  if (!p)
    return (
      <ShopShell>
        <div className={wrap}>
          <PageHead eyebrow="Legal" title="Página no encontrada" />
          <Link href="/tienda" className="mt-8 inline-flex h-12 items-center bg-black px-8 text-[0.72rem] font-bold uppercase tracking-[0.18em] text-[#fff]">Volver a la tienda</Link>
        </div>
      </ShopShell>
    );
  return (
    <ShopShell>
      <div className={wrap}>
        <PageHead eyebrow="Legal" title={p.title} lead={p.intro} />
        <div className="grid gap-12 py-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="Políticas" className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-[0.66rem] font-bold uppercase tracking-[0.2em] text-black/40">Políticas</p>
            <ul className="mt-2">
              {POLICIES.map((x) => (
                <li key={x.slug}>
                  <Link href={`/tienda/politicas/${x.slug}`} aria-current={x.slug === p.slug ? "page" : undefined} className={`block border-b border-black/10 py-2.5 text-[0.82rem] font-bold uppercase tracking-[0.08em] transition-opacity ${x.slug === p.slug ? "" : "opacity-45 hover:opacity-100"}`}>
                    {x.title}
                  </Link>
                </li>
              ))}
              <li><Link href="/tienda/faq" className="block border-b border-black/10 py-2.5 text-[0.82rem] font-bold uppercase tracking-[0.08em] opacity-45 transition-opacity hover:opacity-100">Preguntas frecuentes</Link></li>
            </ul>
          </nav>
          <article className="max-w-3xl">
            <p className="text-[0.72rem] font-bold uppercase tracking-[0.16em] text-black/40">Última actualización: {STORE.updated}</p>
            {p.sections.map((s) => (
              <section key={s.h} className="mt-9">
                <h2 className="text-[1.1rem] font-bold tracking-tight">{s.h}</h2>
                {s.p.map((t, i) => (
                  <p key={i} className="mt-3 text-[0.95rem] leading-[1.75] text-black/70">{t}</p>
                ))}
              </section>
            ))}
            <div className="mt-12 border-t border-black/10 pt-6 text-[0.85rem] text-black/60">
              ¿Dudas sobre este documento? <Link href="/tienda/contacto" className="font-bold underline underline-offset-2">Escríbenos</Link> o a <a href={`mailto:${CONTACT.booking}`} className="font-bold underline underline-offset-2">{CONTACT.booking}</a>.
            </div>
          </article>
        </div>
      </div>
    </ShopShell>
  );
}
