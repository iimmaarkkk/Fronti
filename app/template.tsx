"use client";

import { motion } from "framer-motion";

/** Transición suave entre páginas: solo opacidad (un transform haría que los paneles fijos se descoloquen). */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}
