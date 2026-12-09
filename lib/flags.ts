/**
 * Tienda abierta o en "Próximamente" (página con cuenta atrás y contraseña, como la de Shopify).
 *
 * - NEXT_PUBLIC_SHOP_OPEN=1            → la tienda se abre para todo el mundo (sin contraseña).
 * - NEXT_PUBLIC_SHOP_LAUNCH            → fecha de lanzamiento (ISO, ej. 2026-12-15T20:00:00-04:00).
 *                                          Si no se define, el tiempo se muestra como "??" (fecha por confirmar).
 * - NEXT_PUBLIC_SHOP_PASSWORD_HASH     → hash SHA-256 (hex) de la contraseña en minúsculas.
 *
 * Contraseña por defecto: "endiamantau"  (cámbiala antes de compartir el enlace).
 * Para otra: node -e "console.log(require('crypto').createHash('sha256').update('mi-clave').digest('hex'))"
 *
 * Ojo: la contraseña se comprueba en el navegador. Sirve para que el equipo entre a trabajar la tienda
 * mientras está "Próximamente"; no es una protección fuerte (para eso, protección de Vercel o Shopify).
 */
export const SHOP_OPEN = process.env.NEXT_PUBLIC_SHOP_OPEN === "1";

/** Fecha de lanzamiento. Vacía = todavía sin fecha: el contador enseña "??". */
export const SHOP_LAUNCH = process.env.NEXT_PUBLIC_SHOP_LAUNCH ?? "";

export const SHOP_PASSWORD_HASH = process.env.NEXT_PUBLIC_SHOP_PASSWORD_HASH ?? "3b1a73e80ed7ae37b8755e87b2824100eb713ed309f9c9960b4a1c0cfd0ce8ff";
