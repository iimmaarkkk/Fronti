"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CODES, FREE_SHIP, SHIPPING, cartApi, checkoutStore, money, placeDemoOrder, shopifyOn, totals, useCart, type BuyerInfo, type CartLine } from "@/lib/shop";
import ShopShell from "./ShopShell";
import { ProductImage, tap } from "./ShopBits";

/* ---------- resumen del pedido (columna derecha / desplegable en móvil) ---------- */
function Lines({ lines }: { lines: CartLine[] }) {
  return (
    <ul className="space-y-3">
      {lines.map((l) => (
        <li key={l.variantId} className="flex items-center gap-3">
          <span className="relative grid size-16 shrink-0 place-items-center rounded-xl border border-gold/20 bg-black/5 p-1.5">
            <ProductImage p={l} className="max-h-full w-auto max-w-full" />
            <span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-black font-mono text-[0.6rem] font-semibold text-[#fff]">{l.qty}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-display text-[0.8rem] font-semibold uppercase tracking-tight text-champagne">{l.title}</span>
            <span className="block font-mono text-[0.56rem] uppercase tracking-[0.14em] text-ice/55">{l.variant}</span>
          </span>
          <span className="shrink-0 font-mono text-sm text-champagne">{money(l.price * l.qty, l.currency)}</span>
        </li>
      ))}
    </ul>
  );
}

function CodeBox() {
  const { code } = checkoutStore.use();
  const [v, setV] = useState("");
  const [err, setErr] = useState(false);
  if (code)
    return (
      <p className="flex items-center justify-between rounded-xl border border-gold/40 bg-black/5 px-3 py-2.5 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-champagne">
        <span>
          {code} {CODES[code] ? `· −${Math.round(CODES[code] * 100)} %` : ""}
        </span>
        <button type="button" onClick={() => checkoutStore.set({ code: null })} className="text-ice/60 hover:text-white">
          Quitar
        </button>
      </p>
    );
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const c = v.trim().toUpperCase();
        if (CODES[c] || (shopifyOn && c)) {
          checkoutStore.set({ code: c });
          setErr(false);
          tap();
        } else setErr(true);
      }}
    >
      <input value={v} onChange={(e) => { setV(e.target.value); setErr(false); }} placeholder="Código de descuento" aria-label="Código de descuento" className={`field min-w-0 flex-1 ${err ? "!border-red-400/70" : ""}`} />
      <button type="submit" className="btn btn-ghost min-h-[3.2rem] shrink-0 px-5">
        Aplicar
      </button>
    </form>
  );
}

function Summary({ lines, shipChosen }: { lines: CartLine[]; shipChosen: boolean }) {
  const ck = checkoutStore.use();
  const t = totals(lines, ck.code, ck.shipping);
  return (
    <div className="space-y-4">
      <Lines lines={lines} />
      <CodeBox />
      <dl className="space-y-1.5 border-t border-gold/15 pt-4 text-sm">
        <div className="flex justify-between text-ice/75">
          <dt>Subtotal · {lines.reduce((n, l) => n + l.qty, 0)} artículos</dt>
          <dd>{money(t.subtotal)}</dd>
        </div>
        {t.discount > 0 && (
          <div className="flex justify-between text-gold">
            <dt>Descuento</dt>
            <dd>−{money(t.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between text-ice/75">
          <dt>Envío</dt>
          <dd>{shipChosen ? (t.ship ? money(t.ship) : "Gratis") : "Se calcula en el siguiente paso"}</dd>
        </div>
        <div className="flex items-baseline justify-between pt-2 font-display text-lg uppercase tracking-[0.06em] text-champagne">
          <dt>Total</dt>
          <dd>
            <span className="mr-2 font-mono text-[0.6rem] text-ice/50">USD</span>
            {money(shipChosen ? t.total : t.subtotal - t.discount)}
          </dd>
        </div>
      </dl>
      {t.missing > 0 && <p className="text-xs text-ice/55">Añade {money(t.missing)} más para el envío estándar gratis (desde {money(FREE_SHIP)}).</p>}
    </div>
  );
}

/* ---------- campos ---------- */
function Field({ name, label, value, onChange, error, type = "text", auto, className = "", optional }: { name: string; label: string; value: string; onChange: (v: string) => void; error?: string; type?: string; auto?: string; className?: string; optional?: boolean }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ice/65">
        {label}
        {optional && <span className="ml-1 text-ice/35">(opcional)</span>}
      </span>
      <input name={name} type={type} autoComplete={auto} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(error)} className={`field ${error ? "!border-red-400/70" : ""}`} />
      {error && <span className="mt-1 block text-xs text-red-300">{error}</span>}
    </label>
  );
}

const STEPS = ["Información", "Envío", "Pago"] as const;

export default function Checkout() {
  const router = useRouter();
  const { lines } = useCart();
  const ck = checkoutStore.use();
  const info = ck.info;
  const [step, setStep] = useState(0);
  const [errs, setErrs] = useState<Partial<Record<keyof BuyerInfo, string>>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [method, setMethod] = useState("card");
  const [news, setNews] = useState(true);
  const pickup = ck.shipping === "pickup";
  const t = totals(lines, ck.code, ck.shipping);
  const set = (p: Partial<BuyerInfo>) => checkoutStore.set({ info: { ...info, ...p } });

  const validate = () => {
    const e: Partial<Record<keyof BuyerInfo, string>> = {};
    if (!/\S+@\S+\.\S+/.test(info.email)) e.email = "Escribe un email válido";
    if (info.name.trim().length < 2) e.name = "Escribe tu nombre";
    if (!pickup) {
      if (info.address.trim().length < 4) e.address = "Escribe tu dirección";
      if (info.city.trim().length < 2) e.city = "Escribe tu ciudad";
      if (info.zip.trim().length < 3) e.zip = "Código postal";
    }
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (step === 0 && !validate()) return;
    tap();
    setStep(step + 1);
    document.querySelector("[data-shop-scroll]")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pay = async () => {
    setBusy(true);
    setErr("");
    try {
      const r = await cartApi.checkout(info);
      if (r.url) {
        window.location.href = r.url;
        return;
      }
      placeDemoOrder(lines, info);
      tap();
      router.push("/tienda/gracias");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "No se pudo abrir el pago. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  if (!lines.length)
    return (
      <ShopShell>
        <div className="mx-auto grid min-h-[60dvh] max-w-xl place-items-center px-6 text-center">
          <div>
            <p className="font-display text-2xl uppercase tracking-[0.1em] text-champagne">Tu carrito está vacío</p>
            <p className="mt-2 text-ice/65">Añade algo de la colección para pasar por caja.</p>
            <Link href="/tienda" className="btn btn-solid mt-5 min-h-12">
              Ir a la tienda
            </Link>
          </div>
        </div>
      </ShopShell>
    );

  return (
    <ShopShell>
      {/* resumen desplegable (móvil) */}
      <details className="border-b border-white/10 bg-[#f4f4f4] lg:hidden">
        <summary className="mx-auto flex max-w-2xl cursor-pointer select-none items-center justify-between px-4 py-4 font-mono text-[0.62rem] uppercase tracking-[0.16em] text-champagne">
          <span>Resumen del pedido ▾</span>
          <span className="font-display text-base tracking-normal text-gold">{money(step === 2 || step === 1 ? t.total : t.subtotal - t.discount)}</span>
        </summary>
        <div className="mx-auto max-w-2xl px-4 pb-5">
          <Summary lines={lines} shipChosen={step > 0} />
        </div>
      </details>

      <div className="mx-auto grid w-full max-w-[1200px] gap-0 overflow-hidden bg-[#f8f8f8] sm:rounded-3xl lg:my-6 lg:grid-cols-[1fr_26rem]">
        <div className="min-w-0 px-4 pb-16 pt-6 sm:px-6 md:pt-10 lg:px-10 lg:pr-12">
          {/* pasos */}
          <nav aria-label="Pasos de la compra" className="mb-6 flex flex-wrap items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.16em]">
            <Link href="/tienda" className="text-ice/60 hover:text-champagne">
              Tienda
            </Link>
            {STEPS.map((s, i) => (
              <span key={s} className="flex items-center gap-2">
                <span aria-hidden className="text-ice/30">›</span>
                <button type="button" disabled={i > step} onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined} className={i === step ? "text-champagne" : i < step ? "text-gold hover:text-champagne" : "text-ice/35"}>
                  {s}
                </button>
              </span>
            ))}
          </nav>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28 }}>
              {step === 0 && (
                <div className="space-y-7">
                  <section>
                    <h2 className="mb-3 font-display text-xl font-semibold uppercase tracking-[0.08em] text-champagne">Contacto</h2>
                    <Field name="email" label="Email" type="email" auto="email" value={info.email} onChange={(v) => set({ email: v })} error={errs.email} />
                    <label className="mt-3 flex cursor-pointer items-center gap-3 text-sm text-ice/75">
                      <input type="checkbox" checked={news} onChange={(e) => setNews(e.target.checked)} className="size-5 accent-[#7fb8ff]" />
                      Quiero recibir novedades y próximas colecciones
                    </label>
                  </section>
                  <section>
                    <h2 className="mb-3 font-display text-xl font-semibold uppercase tracking-[0.08em] text-champagne">Entrega</h2>
                    <div className="mb-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="País o región">
                      {[
                        ["PR", "Puerto Rico"],
                        ["US", "EE. UU."],
                      ].map(([c, n]) => (
                        <button key={c} type="button" role="radio" aria-checked={info.country === c} onClick={() => { tap(); set({ country: c, state: c === "PR" ? "PR" : "" }); }} className={`min-h-12 rounded-xl border px-3 font-mono text-[0.62rem] uppercase tracking-[0.16em] transition-colors ${info.country === c ? "border-gold bg-black/5 text-champagne" : "border-ice/20 text-ice/70 hover:border-gold/60"}`}>
                          {n}
                        </button>
                      ))}
                    </div>
                    <div className="grid gap-3">
                      <Field name="name" label="Nombre y apellidos" auto="name" value={info.name} onChange={(v) => set({ name: v })} error={errs.name} />
                      <Field name="address" label="Dirección" auto="street-address" value={info.address} onChange={(v) => set({ address: v })} error={errs.address} optional={pickup} />
                      <div className="grid gap-3 sm:grid-cols-3">
                        <Field name="city" label="Ciudad" auto="address-level2" value={info.city} onChange={(v) => set({ city: v })} error={errs.city} optional={pickup} />
                        <Field name="state" label={info.country === "PR" ? "Estado" : "Estado / región"} auto="address-level1" value={info.state} onChange={(v) => set({ state: v })} optional />
                        <Field name="zip" label="Código postal" auto="postal-code" value={info.zip} onChange={(v) => set({ zip: v })} error={errs.zip} optional={pickup} />
                      </div>
                      <Field name="tel" label="Teléfono" type="tel" auto="tel" value={info.phone} onChange={(v) => set({ phone: v })} optional />
                    </div>
                  </section>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <ul className="divide-y divide-ice/10 rounded-2xl border border-gold/20 text-sm">
                    <li className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="min-w-0 truncate"><span className="mr-3 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ice/50">Contacto</span>{info.email}</span>
                      <button type="button" onClick={() => setStep(0)} className="shrink-0 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-gold">Cambiar</button>
                    </li>
                    <li className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="min-w-0 truncate"><span className="mr-3 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ice/50">Enviar a</span>{pickup ? "Recogida en San Juan" : `${info.address}, ${info.city}`}</span>
                      <button type="button" onClick={() => setStep(0)} className="shrink-0 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-gold">Cambiar</button>
                    </li>
                  </ul>
                  <section>
                    <h2 className="mb-3 font-display text-xl font-semibold uppercase tracking-[0.08em] text-champagne">Método de envío</h2>
                    <div role="radiogroup" aria-label="Método de envío" className="grid gap-2">
                      {SHIPPING.map((s) => {
                        const free = s.id === "std" && t.subtotal - t.discount >= FREE_SHIP;
                        return (
                          <button key={s.id} type="button" role="radio" aria-checked={ck.shipping === s.id} onClick={() => { tap(); checkoutStore.set({ shipping: s.id }); }} className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors ${ck.shipping === s.id ? "border-gold bg-black/5" : "border-ice/20 hover:border-gold/60"}`}>
                            <span className="flex items-center gap-3">
                              <span aria-hidden className={`grid size-5 place-items-center rounded-full border ${ck.shipping === s.id ? "border-gold" : "border-ice/40"}`}>{ck.shipping === s.id && <span className="size-2.5 rounded-full bg-gold" />}</span>
                              <span>
                                <span className="block font-display text-sm font-semibold uppercase tracking-[0.06em] text-champagne">{s.label}</span>
                                <span className="block text-xs text-ice/60">{s.detail}</span>
                              </span>
                            </span>
                            <span className="font-mono text-sm text-champagne">{free || s.price === 0 ? "Gratis" : money(s.price)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <ul className="divide-y divide-ice/10 rounded-2xl border border-gold/20 text-sm">
                    <li className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="min-w-0 truncate"><span className="mr-3 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ice/50">Contacto</span>{info.email}</span>
                      <button type="button" onClick={() => setStep(0)} className="shrink-0 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-gold">Cambiar</button>
                    </li>
                    <li className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="min-w-0 truncate"><span className="mr-3 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ice/50">Enviar a</span>{pickup ? "Recogida en San Juan" : `${info.address}, ${info.city}`}</span>
                      <button type="button" onClick={() => setStep(0)} className="shrink-0 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-gold">Cambiar</button>
                    </li>
                    <li className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="min-w-0 truncate"><span className="mr-3 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ice/50">Envío</span>{SHIPPING.find((x) => x.id === ck.shipping)?.label} · {t.ship ? money(t.ship) : "Gratis"}</span>
                      <button type="button" onClick={() => setStep(1)} className="shrink-0 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-gold">Cambiar</button>
                    </li>
                  </ul>
                  <section>
                    <h2 className="mb-1 font-display text-xl font-semibold uppercase tracking-[0.08em] text-champagne">Pago</h2>
                    <p className="mb-3 text-sm text-ice/60">Todas las transacciones son seguras y están cifradas.</p>
                    <div role="radiogroup" aria-label="Método de pago" className="grid gap-2">
                      {[
                        ["card", "Tarjeta de crédito o débito", "Visa · Mastercard · American Express"],
                        ["wallet", "Apple Pay / Google Pay", "Pago en un toque"],
                      ].map(([id, n, d]) => (
                        <button key={id} type="button" role="radio" aria-checked={method === id} onClick={() => { tap(); setMethod(id); }} className={`flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors ${method === id ? "border-gold bg-black/5" : "border-ice/20 hover:border-gold/60"}`}>
                          <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full border ${method === id ? "border-gold" : "border-ice/40"}`}>{method === id && <span className="size-2.5 rounded-full bg-gold" />}</span>
                          <span>
                            <span className="block font-display text-sm font-semibold uppercase tracking-[0.06em] text-champagne">{n}</span>
                            <span className="block text-xs text-ice/60">{d}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-3 rounded-2xl border border-gold/20 bg-[#f4f4f4] p-3 text-sm leading-snug text-ice/70">
                      {shopifyOn ? "Al pulsar pagar te llevamos al pago seguro de Shopify para introducir tu método de pago." : "Modo demostración: no se pide ninguna tarjeta ni se cobra nada. Con Shopify conectado, aquí se abre su pago seguro."}
                    </p>
                  </section>
                  {err && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">{err}</p>}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            {step === 0 ? (
              <Link href="/tienda" className="py-3 text-center font-mono text-[0.62rem] uppercase tracking-[0.16em] text-ice/60 hover:text-champagne sm:text-left">
                ← Seguir comprando
              </Link>
            ) : (
              <button type="button" onClick={() => setStep(step - 1)} className="py-3 text-center font-mono text-[0.62rem] uppercase tracking-[0.16em] text-ice/60 hover:text-champagne sm:text-left">
                ← Volver
              </button>
            )}
            {step < 2 ? (
              <button type="button" onClick={next} className="btn btn-solid min-h-14 sm:min-w-[16rem]">
                {step === 0 ? "Continuar con los envíos" : "Continuar con el pago"}
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={pay} className="btn btn-solid min-h-14 disabled:opacity-60 sm:min-w-[16rem]">
                {busy ? "Procesando…" : shopifyOn ? `Pagar ${money(t.total)}` : `Finalizar pedido · ${money(t.total)}`}
              </button>
            )}
          </div>
        </div>

        {/* resumen fijo (escritorio) */}
        <aside className="hidden border-l border-white/10 bg-[#f8f8f8] px-8 py-10 lg:block">
          <div className="sticky top-24">
            <Summary lines={lines} shipChosen={step > 0} />
          </div>
        </aside>
      </div>
    </ShopShell>
  );
}
