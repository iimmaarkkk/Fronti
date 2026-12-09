import { sound } from "@/lib/sound";
import { camPose, stage } from "@/lib/stage";

/** De la plaza al museo: las puertas se abren y la cámara cruza el vestíbulo hasta el lobby. */
export function enterMuseum(push: (path: string) => void) {
  const s = stage.get();
  if (s.phase !== "site") return;
  sound.click();
  navigator.vibrate?.(12);
  camPose.blend = { pos: [...camPose.pos], look: [...camPose.look], fov: camPose.fov };
  const speed = 1.5;
  stage.set({ phase: "intro", intro: "museum", introSpeed: speed, introStart: performance.now() - (0.7 * 1000) / speed, fromPlaza: true, hover: null, yaw: 0, pitch: 0 });
  push("/museo");
}

/** De la plaza a la tienda: las puertas de cristal se abren y la cámara entra al local. */
export function enterShop(push: (path: string) => void) {
  const s = stage.get();
  if (s.phase !== "site") return;
  sound.click();
  navigator.vibrate?.(12);
  camPose.blend = { pos: [...camPose.pos], look: [...camPose.look], fov: camPose.fov };
  stage.set({ phase: "intro", intro: "shop", introSpeed: 1, introStart: performance.now(), fromPlaza: true, hover: null });
  push("/tienda");
}
