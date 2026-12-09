"use client";

import { useRouter } from "next/navigation";
import { stage } from "@/lib/stage";

/** Vuelve al lobby del museo y repite la guía del museo. */
export default function GuideLink({ className = "" }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        router.push("/museo");
        stage.set({ guide: true });
      }}
    >
      Ver guía
    </button>
  );
}
