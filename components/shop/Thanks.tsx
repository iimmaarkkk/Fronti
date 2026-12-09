"use client";

import Link from "next/link";
import { useMemo } from "react";
import { motion } from "framer-motion";
import { SHIPPING, money, orderStore, shopifyOn } from "@/lib/shop";
import { CONTACT } from "@/lib/data";
import ShopShell from "./ShopShell";
import { ProductImage, tap } from "./ShopBits";

export default function Thanks() {
  const { order } = orderStore.use();
  const shards = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: (i / 26) * 100 + ((i * 37) % 7) - 3, d: 0.7 + ((i * 53) % 10) / 10, r: (i * 47) % 360 })), []);

  if (!order)
    return (
      <ShopShell>
        <div className="mx-auto grid min-h-[60dvh] max-w-xl place-items-center px-6 text-center">
          <div>
            <p className="font-display text-2xl uppercase tracking-[0.1em] text-champagne">Aquí verás tu pedido</p>
            <p className="mt-2 text-ice/65">Cuando completes una compra aparecerá la confirmación.</p>
            <Link href="/tienda" className="btn btn-solid mt-5 min-h-12">
              Ir a la tienda
            </Link>
          </div>
        </div>
      </ShopShell>
    );

  const ship = SHIPPING.find((s) => s.label === order.shipping);
  return (
    <ShopShell>
      <div className="relative mx-auto my-6 w-full max-w-3xl bg-[#f4f4f4] px-4 pb-12 pt-8 sm:rounded-3xl sm:px-8 md:pt-12">
        {shards.map((s, i) => (
          <motion.span key={i} aria-hidden initial={{ y: -20, opacity: 0, rotate: 0 }} animate={{ y: 520, opacity: [0, 1, 0], rotate: s.r }} transition={{ duration: 2.6 * s.d, delay: (i % 8) * 0.08, ease: "easeIn" }} className="pointer-events-none absolute top-0 size-2.5 rotate-45 bg-black" style={{ left: `${s.x}%` }} />
        ))}
        <div className="text-center">
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 12 }} className="mx-auto grid size-20 place-items-center rounded-full border border-gold bg-black/5 text-4xl text-gold">
            ✓
          </motion.span>
          <p className="eyebrow mt-5 justify-center">Pedido {order.no}</p>
          <h1 className="mt-2 font-display text-[clamp(1.8rem,6vw,3rem)] font-semibold uppercase tracking-[0.06em] text-champagne">¡Gracias, {order.name.split(" ")[0]}!</h1>
          <p className="mx-auto mt-2 max-w-md text-ice/70">
            {shopifyOn ? "Hemos recibido tu pedido." : "Pedido de demostración registrado: no se ha cobrado nada ni se enviará."} Te escribiremos a <strong className="text-frost">{order.email}</strong>.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-gold/20 p-4 text-sm text-ice/75">
            <p className="eyebrow mb-2 !text-[0.55rem]">Entrega</p>
            <p className="text-frost">{order.info.name}</p>
            <p>{ship?.id === "pickup" ? "Recogida en San Juan (te escribimos para coordinar)" : `${order.info.address}, ${order.info.city} ${order.info.zip}`}</p>
            <p className="mt-1 text-ice/55">{order.shipping}</p>
          </div>
          <div className="rounded-2xl border border-gold/20 p-4 text-sm text-ice/75">
            <p className="eyebrow mb-2 !text-[0.55rem]">Pago</p>
            <p className="text-frost">{money(order.total)} USD</p>
            <p className="text-ice/55">Subtotal {money(order.subtotal)}{order.discount > 0 ? ` · descuento −${money(order.discount)}` : ""} · envío {order.ship ? money(order.ship) : "gratis"}</p>
          </div>
        </div>

        <ul className="mt-4 divide-y divide-ice/10 rounded-2xl border border-gold/20 px-4">
          {order.lines.map((l) => (
            <li key={l.variantId} className="flex items-center gap-3 py-3">
              <span className="relative grid size-14 shrink-0 place-items-center rounded-xl border border-gold/20 bg-black/5 p-1.5">
                <ProductImage p={l} className="max-h-full w-auto max-w-full" />
                <span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-black font-mono text-[0.6rem] font-semibold text-[#fff]">{l.qty}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-sm font-semibold uppercase tracking-tight text-champagne">{l.title}</span>
                <span className="block font-mono text-[0.56rem] uppercase tracking-[0.14em] text-ice/55">{l.variant}</span>
              </span>
              <span className="font-mono text-sm text-champagne">{money(l.price * l.qty, l.currency)}</span>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/tienda" onClick={tap} className="btn btn-solid min-h-12 sm:min-w-[13rem]">
            Seguir comprando
          </Link>
          <Link href="/museo" onClick={tap} className="btn btn-ghost min-h-12 sm:min-w-[13rem]">
            Visitar el museo
          </Link>
        </div>
        <p className="mt-6 text-center font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ice/45">
          ¿Dudas? <a href={`mailto:${CONTACT.booking}?subject=${encodeURIComponent(`Pedido ${order.no}`)}`} className="underline underline-offset-4 hover:text-champagne">{CONTACT.booking}</a>
        </p>
      </div>
    </ShopShell>
  );
}
