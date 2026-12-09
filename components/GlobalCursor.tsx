"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

/** Cursor de toda la web: el lápiz endiamantau (solo con ratón; en táctil no existe). */
export default function GlobalCursor() {
  const x = useMotionValue(-200);
  const y = useMotionValue(-200);
  const sx = useSpring(x, { stiffness: 1100, damping: 55, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 1100, damping: 55, mass: 0.4 });
  const [shown, setShown] = useState(false);
  const [hot, setHot] = useState(false);
  const [strike, setStrike] = useState(0);
  const fine = useRef(false);

  useEffect(() => {
    fine.current = matchMedia("(pointer: fine)").matches;
    if (!fine.current) return;
    document.documentElement.classList.add("pencil-cursor");

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
      setShown(true);
      const t = e.target as HTMLElement | null;
      setHot(!!t?.closest?.("a,button,select,summary,[role=tab],[role=button],input,textarea,label"));
    };
    const down = (e: PointerEvent) => e.pointerType === "mouse" && setStrike((k) => k + 1);
    const leave = () => setShown(false);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      document.documentElement.classList.remove("pencil-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [x, y]);

  return (
    <motion.div className="pointer-events-none fixed left-0 top-0 z-[200] hidden [@media(pointer:fine)]:block" style={{ x: sx, y: sy, opacity: shown ? 1 : 0 }} aria-hidden>
      {/* destello de la punta de diamante */}
      <motion.span
        className="absolute -left-1.5 -top-1.5 size-3 rotate-45 bg-white shadow-[0_0_14px_3px_rgba(127,184,255,0.9)]"
        animate={{ scale: hot ? 1.6 : 0.9, opacity: hot ? 1 : 0.7 }}
        transition={{ duration: 0.2 }}
      />
      <motion.svg
        key={strike}
        width="24"
        height="72"
        viewBox="0 0 20 60"
        style={{ translateX: -12, translateY: -68, transformOrigin: "10px 58px", overflow: "visible" }}
        initial={{ rotate: hot ? 14 : 24 }}
        animate={{ rotate: strike ? [hot ? 14 : 24, 2, hot ? 14 : 24] : hot ? 14 : 24, scale: hot ? 1.12 : 1 }}
        transition={{ duration: 0.22 }}
      >
        <defs>
          <linearGradient id="gcb" x1="0" x2="1">
            <stop offset="0" stopColor="#5b7aa3" />
            <stop offset="0.5" stopColor="#e9f3ff" />
            <stop offset="1" stopColor="#4a6a8f" />
          </linearGradient>
        </defs>
        <rect x="4" y="0" width="12" height="38" rx="1.5" fill="url(#gcb)" stroke="rgba(0,0,0,0.5)" strokeWidth="0.5" />
        <rect x="4" y="36" width="12" height="5" fill="#7fb8ff" />
        <polygon points="4,41 16,41 10,58" fill="#ffffff" stroke="rgba(0,0,0,0.5)" strokeWidth="0.5" />
        <path d="M4 41 L10 58 L16 41 M7 41 L10 58 L13 41" stroke="#7fb8ff" strokeWidth="0.6" fill="none" />
      </motion.svg>
    </motion.div>
  );
}
