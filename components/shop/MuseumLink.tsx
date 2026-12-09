"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { sound } from "@/lib/sound";
import { stage } from "@/lib/stage";

/**
 * Enlace al museo con la animación de "volver atrás": un destello azul cubre la tienda y, al abrirse el museo,
 * la cámara sale de la vitrina dorada hacia el lobby (lo contrario de cuando entras en una vitrina).
 */
export default function MuseumLink({ className, children, onClick }: { className?: string; children: React.ReactNode; onClick?: () => void }) {
  const router = useRouter();
  return (
    <Link
      href="/museo"
      data-no-diamond
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        onClick?.();
        sound.click();
        stage.set({ dive: true, diveKind: "back" });
        setTimeout(() => router.push("/museo"), 520);
        setTimeout(() => stage.set({ dive: false }), 2200);
      }}
    >
      {children}
    </Link>
  );
}
