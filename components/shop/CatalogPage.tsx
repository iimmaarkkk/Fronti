"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CATEGORIES, catStore, useProducts } from "@/lib/shop";
import { sound } from "@/lib/sound";
import ShopShell from "./ShopShell";
import { ProductCard } from "./ShopBits";

/** "TODOS LOS PRODUCTOS (12 PRODUCTOS)" + rejilla limpia, como la colección de la referencia. */
export default function CatalogPage() {
  const products = useProducts();
  const { cat } = catStore.use();
  const [onlyNew, setOnlyNew] = useState(false);
  const [term, setTerm] = useState("");

  const sp = useSearchParams();
  const key = sp.toString();
  useEffect(() => {
    setOnlyNew(sp.has("nuevo"));
    setTerm(sp.get("q") ?? "");
    const c = sp.get("cat");
    if (c && (CATEGORIES as string[]).includes(c)) catStore.set({ cat: c as never });
    else if (!sp.has("cat")) catStore.set({ cat: "Todo" });
    document.querySelector("[data-shop-scroll]")?.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const list = useMemo(() => {
    const n = term.trim().toLowerCase();
    return products.filter((p) => (cat === "Todo" || p.category === cat) && (!onlyNew || p.badge) && (!n || `${p.title} ${p.category} ${p.desc}`.toLowerCase().includes(n)));
  }, [products, cat, onlyNew, term]);

  return (
    <ShopShell>
      <div className="mx-auto w-full max-w-[1900px] px-4 pb-8 pt-8 sm:px-7">
        <motion.header initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
          <h1 className="text-[0.95rem] font-bold uppercase tracking-[0.18em]">
            {term ? `Resultados para «${term}»` : onlyNew ? "Novedades" : cat === "Todo" ? "Todos los productos" : cat}
            <span className="ml-3 text-[0.72rem] font-bold text-black/35">{`(${list.length} ${list.length === 1 ? "producto" : "productos"})`}</span>
          </h1>
          <nav aria-label="Categorías" className="flex flex-wrap gap-x-5 gap-y-1">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={cat === c && !onlyNew}
                onClick={() => {
                  sound.click();
                  setOnlyNew(false);
                  setTerm("");
                  catStore.set({ cat: c });
                }}
                className={`py-1 text-[0.7rem] font-bold uppercase tracking-[0.16em] underline-offset-[6px] transition-opacity ${cat === c && !onlyNew ? "underline decoration-[1.5px]" : "opacity-40 hover:opacity-100"}`}
              >
                {c}
              </button>
            ))}
          </nav>
        </motion.header>

        <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
          {list.map((p, i) => (
            <motion.li key={p.id} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-30px" }} transition={{ duration: 0.6, delay: (i % 4) * 0.06, ease: [0.22, 1, 0.36, 1] }}>
              <ProductCard p={p} index={i} />
            </motion.li>
          ))}
        </ul>
        {list.length === 0 && <p className="py-20 text-center text-sm text-black/55">No hay productos en esta categoría todavía.</p>}
      </div>
    </ShopShell>
  );
}
