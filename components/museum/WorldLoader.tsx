"use client";

import dynamic from "next/dynamic";

/** El museo 3D (three.js + drei) es lo más pesado de la web: se descarga en segundo plano
 *  mientras la pantalla de entrada ya se ve, en vez de bloquear el primer pintado. */
const World = dynamic(() => import("./World"), { ssr: false });

export default World;
