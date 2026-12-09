"use client";

import { useEffect } from "react";
import { burst } from "@/lib/fx";

/** Capa global de efectos: ráfaga de diamantes en cada toque/clic sobre botones, enlaces y vitrinas. */
export default function FxLayer() {
  useEffect(() => {
    let last = 0;
    const onDown = (e: PointerEvent) => {
      const now = performance.now();
      if (now - last < 120) return;
      const t = e.target as HTMLElement | null;
      if (!t) return;
      // solo sobre elementos interactivos o el lienzo 3D (no mientras se escribe)
      if (t.closest("input,textarea,select")) return;
      if (t.closest("button,a,[role=button],[role=radio],[role=tab],summary,canvas")) {
        last = now;
        burst(e.clientX, e.clientY);
      }
    };
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);
  return null;
}
