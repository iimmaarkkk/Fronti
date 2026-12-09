"use client";

/* ---------------------------------------------------------------
   Efectos de interfaz (solo transform/opacity y la API Web Animations:
   nada de layout por frame). Respetan "reducir movimiento".
---------------------------------------------------------------- */

const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** El botón de carrito visible (hay uno en cada cabecera). */
function cartTarget(): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>('[data-guide="cart"]');
  for (const el of all) if (el.offsetParent !== null || getComputedStyle(el).position === "fixed") return el;
  return all[0] ?? null;
}

/** Toast pequeño abajo en el centro. */
export function toast(msg: string) {
  if (typeof document === "undefined") return;
  let root = document.getElementById("fx-toast");
  if (!root) {
    root = document.createElement("div");
    root.id = "fx-toast";
    root.setAttribute("role", "status");
    root.setAttribute("aria-live", "polite");
    Object.assign(root.style, { position: "fixed", left: "50%", bottom: "calc(5.5rem + env(safe-area-inset-bottom))", transform: "translateX(-50%)", zIndex: "120", display: "flex", flexDirection: "column", gap: "8px", alignItems: "center", pointerEvents: "none" });
    document.body.appendChild(root);
  }
  const t = document.createElement("div");
  t.textContent = msg;
  Object.assign(t.style, {
    padding: "10px 18px",
    borderRadius: "999px",
    background: "rgba(5,11,30,0.96)",
    border: "1px solid rgba(127,184,255,0.5)",
    color: "#e3efff",
    font: "500 12px var(--font-jost), sans-serif",
    letterSpacing: "0.08em",
    boxShadow: "0 10px 40px rgba(0,0,0,0.5), 0 0 24px rgba(127,184,255,0.25)",
    whiteSpace: "nowrap",
  });
  root.appendChild(t);
  if (reduced()) {
    setTimeout(() => t.remove(), 1800);
    return;
  }
  t.animate([{ opacity: 0, transform: "translateY(14px) scale(0.94)" }, { opacity: 1, transform: "translateY(0) scale(1)" }], { duration: 320, easing: "cubic-bezier(0.22,1,0.36,1)", fill: "forwards" });
  setTimeout(() => {
    const a = t.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-8px)" }], { duration: 300, fill: "forwards" });
    a.onfinish = () => t.remove();
  }, 1700);
}

/** El producto "vuela" hasta el carrito y el icono rebota. */
export function flyToCart(from: Element | null | undefined, label = "Añadido al carrito") {
  toast(label);
  const to = cartTarget();
  if (!from || !to || reduced()) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const ghost = document.createElement("div");
  const clone = from.cloneNode(true) as HTMLElement;
  clone.style.cssText += ";width:100%;height:100%;margin:0;transform:none;max-width:none;max-height:none";
  ghost.appendChild(clone);
  const size = Math.min(110, Math.max(54, Math.min(a.width, a.height) * 0.7));
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${a.left + a.width / 2 - size / 2}px`,
    top: `${a.top + a.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    zIndex: "130",
    pointerEvents: "none",
    filter: "drop-shadow(0 10px 20px rgba(127,184,255,0.5))",
    willChange: "transform, opacity",
  });
  document.body.appendChild(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = ghost.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) scale(0.8) rotate(-10deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.12) rotate(14deg)`, opacity: 0.2 },
    ],
    { duration: 760, easing: "cubic-bezier(0.5,0,0.2,1)" },
  );
  anim.onfinish = () => {
    ghost.remove();
    to.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(0.92)" }, { transform: "scale(1)" }], { duration: 460, easing: "ease-out" });
  };
}

/** Ráfaga de diamantes diminutos en el punto de un toque. */
export function burst(x: number, y: number) {
  if (reduced()) return;
  const n = 7;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    const size = 5 + Math.random() * 6;
    Object.assign(s.style, {
      position: "fixed",
      left: `${x - size / 2}px`,
      top: `${y - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      background: i % 2 ? "#e3efff" : "#7fb8ff",
      clipPath: "polygon(50% 0, 100% 40%, 50% 100%, 0 40%)",
      zIndex: "140",
      pointerEvents: "none",
      willChange: "transform, opacity",
    });
    document.body.appendChild(s);
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
    const d = 26 + Math.random() * 30;
    const an = s.animate(
      [
        { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - 8}px) scale(0.2) rotate(${(Math.random() - 0.5) * 240}deg)`, opacity: 0 },
      ],
      { duration: 520 + Math.random() * 220, easing: "cubic-bezier(0.2,0.8,0.3,1)" },
    );
    an.onfinish = () => s.remove();
  }
}
