import { VITRINE_R } from "@/lib/museum";
import { sound } from "@/lib/sound";
import { diveFx, hallGo, stage } from "@/lib/stage";
import { SHOP_OPEN } from "@/lib/flags";

/* Vitrina de la tienda mientras está "Próximamente": al pulsarla la cámara se acerca y se queda mirándola,
   y un panel deja elegir entre entrar a la tienda o seguir en el museo. */

/** La cámara se acerca a la vitrina y se queda ahí (hold) hasta que se decida. */
export function openShopPeek(angle: number) {
  const vx = Math.sin(angle) * VITRINE_R;
  const vz = Math.cos(angle) * VITRINE_R;
  Object.assign(diveFx, {
    active: true,
    rev: false,
    hold: true,
    fov: 40,
    t0: performance.now(),
    px: vx - Math.sin(angle) * 4.4,
    py: 1.85,
    pz: vz - Math.cos(angle) * 4.4,
    lx: vx,
    ly: 0.8, // mira algo más abajo del centro: así la vitrina queda en la mitad de arriba, sobre el panel
    lz: vz,
  });
  sound.click();
  navigator.vibrate?.(8);
  stage.set({ shopPeek: true });
}

/** "Seguir en el museo": la cámara vuelve a la sala. */
export function leaveShopPeek() {
  if (!stage.get().shopPeek) return;
  Object.assign(diveFx, { hold: false, rev: true, t0: performance.now() });
  stage.set({ shopPeek: false });
}

/** "Entrar a la tienda": la cámara se mete en el cristal con el destello y se abre /tienda. */
export function enterShopFromPeek(push: (href: string) => void) {
  sound.click();
  navigator.vibrate?.(12);
  Object.assign(diveFx, { hold: false, rev: false, t0: performance.now() - 900 });
  stage.set({ shopPeek: false, dive: true });
  setTimeout(() => push("/tienda"), 780);
  setTimeout(() => stage.set({ dive: false }), 1500);
}

/** Para enlaces "Tienda" de los menús: si se está en el lobby 3D y la tienda está en "Próximamente", abre la vitrina
 *  (con la elección entrar / seguir) en vez de saltar directo a /tienda. Devuelve true si lo gestionó. */
export function tryShopPeek(e: { preventDefault: () => void }, href: string) {
  if (href !== "/tienda" || SHOP_OPEN || !hallGo.tienda) return false;
  if (stage.get().phase !== "site") return false;
  if (location.pathname !== "/" && location.pathname !== "/museo") return false;
  e.preventDefault();
  stage.mutate({ dragDist: 0 });
  hallGo.tienda();
  return true;
}
