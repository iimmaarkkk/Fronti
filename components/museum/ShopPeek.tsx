"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLang } from "@/lib/i18n";
import { enterShopFromPeek, leaveShopPeek } from "@/lib/shoppeek";
import { useStage } from "@/lib/stage";

/** Panel que aparece al pulsar la vitrina de la tienda: deja ver la vitrina y elegir si entrar o seguir en el museo. */
export default function ShopPeek() {
  const open = useStage((s) => s.shopPeek);
  const router = useRouter();
  const { t } = useLang();

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && leaveShopPeek();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* tocar fuera = seguir en el museo */}
          <button type="button" aria-label={t("Seguir en el museo", "Stay in the museum")} onClick={leaveShopPeek} className="fixed inset-0 z-[24] cursor-default" />
          <motion.section
            key="shoppeek"
            role="dialog"
            aria-label={t("Tienda oficial", "Official store")}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-[26] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-8"
          >
            <div className="glass mx-auto max-w-xl bg-[#02040a]/80 p-5 text-center backdrop-blur-md sm:p-7">
              <p className="eyebrow">{t("Sala III · Souvenir Shop", "Hall III · Souvenir Shop")}</p>
              <h2 className="mt-2 font-display text-[clamp(1.4rem,5vw,2.1rem)] font-medium uppercase tracking-[0.14em] text-champagne">Fronti Collection</h2>
              <p className="mt-1 inline-block border border-[#ffd166]/60 px-3 py-1 font-mono text-[0.58rem] uppercase tracking-[0.28em] text-[#ffd166]">{t("Próximamente", "Coming soon")}</p>
              <p className="lead mx-auto mt-3 max-w-md !text-[1.05rem]">{t("La tienda oficial abre muy pronto. ¿Quieres entrar a ver la entrada?", "The official store opens very soon. Want to step inside and take a look?")}</p>
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button type="button" onClick={() => enterShopFromPeek((h) => router.push(h))} className="btn btn-solid min-h-12 sm:min-w-[14rem]">
                  {t("Entrar a la tienda", "Enter the store")}
                </button>
                <button type="button" onClick={leaveShopPeek} className="btn min-h-12 sm:min-w-[14rem]">
                  {t("Seguir en el museo", "Stay in the museum")}
                </button>
              </div>
            </div>
          </motion.section>
        </>
      )}
    </AnimatePresence>
  );
}
