"use client";

import { createPortal } from "react-dom";

/** Saca el contenido al <body> para que `fixed` cubra toda la pantalla. */
export default function Portal({ children }: { children: React.ReactNode }) {
  return createPortal(children, document.body);
}
