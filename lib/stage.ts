import { useSyncExternalStore } from "react";

export type Phase = "gate" | "intro" | "site";

type State = {
  phase: Phase;
  /** performance.now() al empezar la intro */
  introStart: number;
  muted: boolean;
  hover: string | null;
  /** mirada libre en el lobby (radianes) */
  yaw: number;
  pitch: number;
  /** inclinación del móvil (giroscopio) */
  tiltX: number;
  tiltY: number;
  dragging: boolean;
  dragDist: number;
  lastDrag: number;
  /** depuración: congela el reloj de la intro (?debug) */
  freeze: number | null;
  /** fracción del ancho que ocupa el panel de sala (escritorio) */
  panelFrac: number;
  /** el panel tapa todo el 3D: se pausa el render */
  covered: boolean;
  /** móvil: fracción de pantalla donde empieza la hoja de contenido */
  sheetTop: number;
  /** guía de primera visita abierta */
  guide: boolean;
  /** qué intro suena: "open" = noche en la plaza · "museum" = de la plaza al lobby */
  intro: "open" | "museum" | "shop";
  /** velocidad de reproducción de la intro (1 = normal) */
  introSpeed: number;
  /** plaza: 0 = museo · 1 = tienda (cámara) */
  plazaF: number;
  /** carrito abierto */
  cartOpen: boolean;
  /** diamante del centro: índice de color y mapa del museo abierto */
  gem: number;
  mapOpen: boolean;
  /** zambullida en una vitrina en curso (activa el destello) */
  dive: boolean;
  diveKind: "in" | "back";
  /** la intro "museum" empieza en la plaza (mantiene la luz de la plaza) */
  fromPlaza: boolean;
  /** fase del recorrido por la tienda (mueve la cámara dentro del local) */
  shopStep: ShopStep;
  /** el 3D ya compiló todos sus shaders (la intro puede empezar sin tirones) */
  worldReady: boolean;
  /** vitrina de la tienda ampliada: el panel pregunta si entrar */
  shopPeek: boolean;
  /** puntero normalizado (-1..1) para el paralaje de la cámara */
  px: number;
  py: number;
};

export type ShopStep = "entrada" | "camisas" | "hoodies" | "accesorios" | "musica" | "fumadores" | "caja" | "producto";

let state: State = {
  phase: "gate",
  introStart: 0,
  muted: true,
  hover: null,
  yaw: 0,
  pitch: 0,
  tiltX: 0,
  tiltY: 0,
  dragging: false,
  dragDist: 0,
  lastDrag: 0,
  freeze: null,
  panelFrac: 0,
  covered: false,
  sheetTop: 0.36,
  guide: false,
  intro: "open",
  introSpeed: 1,
  plazaF: 0.5,
  cartOpen: false,
  gem: 0,
  mapOpen: false,
  dive: false,
  diveKind: "in",
  fromPlaza: false,
  shopStep: "entrada",
  worldReady: false,
  shopPeek: false,
  px: 0,
  py: 0,
};
const subs = new Set<() => void>();

export const stage = {
  get: () => state,
  /** cambios que la UI tiene que ver (re-render) */
  set(patch: Partial<State>) {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  },
  /** cambios de alta frecuencia que solo lee el bucle 3D (sin re-render) */
  mutate(patch: Partial<State>) {
    Object.assign(state, patch);
  },
  subscribe(f: () => void) {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  },
};

export function useStage<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(
    stage.subscribe,
    () => pick(state),
    () => pick(state),
  );
}

/** Guion de la intro (segundos desde introStart): de la calle al vestíbulo. */
export const I = {
  walk: 2.4, // fuera, de noche, hacia la fachada
  doorsOpen: 3.3, // se abren las puertas
  inside: 4.0, // cruzamos el vestíbulo
  lights: 4.3, // se encienden las vitrinas una a una
  reveal: 5.2, // vista alta del lobby con todas las vitrinas
  doorsClose: 5.0,
  end: 7, // control al usuario
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const introTime = () => state.freeze ?? ((performance.now() - state.introStart) / 1000) * state.introSpeed;

/** Intro "open": la noche cae sobre la plaza y la cámara se acerca a los dos edificios. */
export const O = { end: 5.4 };
/** Intro "shop": de la plaza, por las puertas de cristal, hasta el interior de la tienda. */
export const S = { end: 6.1, walk: 3.2, hold: 4.4, push: 5.8, white: 5.2 };
export const introEnd = () => (state.intro === "open" ? O.end : state.intro === "shop" ? S.end : I.end);

/** Última pose de la cámara y pose de origen del cruce plaza → museo (la escribe el Rig). */
export const camPose = {
  pos: [0, 0, 0] as [number, number, number],
  look: [0, 0, 0] as [number, number, number],
  fov: 50,
  blend: null as null | { pos: [number, number, number]; look: [number, number, number]; fov: number },
};

/** impulso del diamante al pulsarlo (lo lee el bucle 3D, decae solo) */
export const gemFx = { kick: 0 };

/** tono (0..1) del diamante del centro: recorre todo el arcoíris solo, una vuelta cada ~14 s */
export const gemHue = () => ((performance.now() / 1000) * 0.07) % 1;

/** Efecto de meterse dentro de una vitrina: la cámara se lanza hacia ella antes de abrir la sala. */
export const diveFx = { t0: 0, active: false, rev: false, hold: false, fov: 16, px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 };

/** depuración (?debug): abre una sala por id con el efecto de zambullida */
export const hallGo: Record<string, () => void> = {};
