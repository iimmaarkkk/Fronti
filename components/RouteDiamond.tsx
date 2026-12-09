"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/** Diamante negro que gira como una moneda (como el de ortezclothing.es): canto fino, caras negras y filo plateado. */
export function SpinDiamond({ size = 84 }: { size?: number }) {
  const faces: [string, string][] = [
    ["M2 30 20 4 36 30z", "#2a2a2a"], ["M20 4h30L36 30z", "#4a4a4a"], ["M50 4 36 30h28z", "#181818"], ["M50 4h30L64 30z", "#3a3a3a"], ["M80 4 98 30H64z", "#111"],
    ["M2 30h34L50 88z", "#161616"], ["M36 30h28L50 88z", "#050505"], ["M64 30h34L50 88z", "#0d0d0d"],
  ];
  return (
    <span className="relative inline-block" style={{ perspective: 600, width: size, height: size * 0.9 }} aria-hidden>
      <svg viewBox="0 0 100 90" width={size} height={size * 0.9} className="[animation:diamondSpin_1.3s_linear_infinite]" style={{ transformStyle: "preserve-3d", filter: "drop-shadow(0 8px 10px rgba(0,0,0,0.35))" }}>
        <g stroke="#bdbdbd" strokeWidth="0.9" strokeLinejoin="round">
          {faces.map(([d, c]) => (
            <path key={d} d={d} fill={c} />
          ))}
        </g>
        <path d="M24 9 36 9 30 21z" fill="#fff" opacity="0.28" />
      </svg>
    </span>
  );
}

/** Se muestra al pulsar un enlace interno y se oculta cuando la página nueva ya está puesta. */
export default function RouteDiamond() {
  const path = usePathname();
  const [st, setSt] = useState({ on: false, light: true });
  const prev = useRef(path);
  const safety = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.hasAttribute("data-no-diamond")) return;
      const href = a.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      const u = new URL(href, location.href);
      if (u.pathname === location.pathname) return;
      // el diamante solo sale al moverse DENTRO de la tienda (de /tienda… a /tienda…)
      if (!location.pathname.startsWith("/tienda") || !u.pathname.startsWith("/tienda")) return;
      setSt({ on: true, light: true });
      if (safety.current) clearTimeout(safety.current);
      safety.current = setTimeout(() => setSt((s) => ({ ...s, on: false })), 3500);
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, []);

  useEffect(() => {
    if (prev.current === path) return;
    prev.current = path;
    const id = setTimeout(() => setSt((s) => ({ ...s, on: false })), 520);
    return () => clearTimeout(id);
  }, [path]);

  return (
    <AnimatePresence>
      {st.on && (
        <motion.div key="rd" aria-hidden className={`pointer-events-none fixed inset-0 z-[98] grid place-items-center ${st.light ? "bg-[#fff]" : "bg-[#d9d9d9]"}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
          <SpinDiamond size={92} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
