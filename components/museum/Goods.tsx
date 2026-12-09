"use client";

/* ---------------------------------------------------------------
   Género de la tienda: prendas con tejido, gorra con paneles y
   costuras, vinilo con funda, póster enmarcado, caja y mechero.
   Más: Hot (hover + ficha + clic = a la cesta), PriceTag y Basket 3D.
---------------------------------------------------------------- */
import { Billboard } from "@react-three/drei";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { makeDiamondGeometry } from "@/lib/diamond";
import { sound } from "@/lib/sound";
import { cartApi, money, useProducts, type Product } from "@/lib/shop";
import { flyToCart } from "@/lib/fx";
import { stage } from "@/lib/stage";
import { engraved, grooves } from "./textures";

export type Kind3D = "tee" | "hoodie" | "cap" | "vinyl" | "poster" | "box" | "lighter";

/* ---------- texturas procedurales (una vez) ---------- */
let weaveTex: THREE.CanvasTexture | null = null;
function weave() {
  if (weaveTex) return weaveTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 4) for (let x = 0; x < 64; x += 4) {
    const v = ((x + y) / 4) % 2 ? 150 : 108;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, y, 4, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(26, 26);
  t.anisotropy = 4;
  weaveTex = t;
  return t;
}
let ribTex: THREE.CanvasTexture | null = null;
function rib() {
  if (ribTex) return ribTex;
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const g = c.getContext("2d")!;
  for (let x = 0; x < 32; x += 4) {
    g.fillStyle = "#c8c8c8";
    g.fillRect(x, 0, 2, 32);
    g.fillStyle = "#505050";
    g.fillRect(x + 2, 0, 2, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  ribTex = t;
  return t;
}

export const garmentCache = new Map<string, THREE.MeshPhysicalMaterial>();
export function garment(color: string, ribbed = false) {
  const k = color + (ribbed ? "r" : "");
  let m = garmentCache.get(k);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.95, metalness: 0, envMapIntensity: 0.55, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color("#5a78b4"), bumpMap: ribbed ? rib() : weave(), bumpScale: ribbed ? 1.4 : 0.9, emissive: color, emissiveIntensity: 0.1 });
    garmentCache.set(k, m);
  }
  return m;
}

/* ---------- geometrías ---------- */
function drape(g: THREE.BufferGeometry, amp: number, belly: number, half: number) {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const side = z >= 0 ? 1 : -1;
    const body = Math.max(0, 1 - (x * x) / (half * half));
    const fold = Math.sin(x * 16 + y * 5) * Math.cos(y * 9 + x * 3) * amp;
    p.setZ(i, z + side * (belly * body + fold));
  }
  g.computeVertexNormals();
}

function teeShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.15, 0.5);
  s.quadraticCurveTo(0, 0.39, 0.15, 0.5);
  s.lineTo(0.31, 0.47);
  s.lineTo(0.52, 0.3);
  s.lineTo(0.44, 0.15);
  s.lineTo(0.31, 0.22);
  s.lineTo(0.3, -0.5);
  s.lineTo(-0.3, -0.5);
  s.lineTo(-0.31, 0.22);
  s.lineTo(-0.44, 0.15);
  s.lineTo(-0.52, 0.3);
  s.lineTo(-0.31, 0.47);
  s.closePath();
  return s;
}
function hoodieShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.16, 0.5);
  s.quadraticCurveTo(0, 0.4, 0.16, 0.5);
  s.lineTo(0.33, 0.46);
  s.lineTo(0.66, 0.0);
  s.lineTo(0.72, -0.34);
  s.lineTo(0.57, -0.37);
  s.lineTo(0.35, -0.02);
  s.lineTo(0.34, -0.5);
  s.lineTo(-0.34, -0.5);
  s.lineTo(-0.35, -0.02);
  s.lineTo(-0.57, -0.37);
  s.lineTo(-0.72, -0.34);
  s.lineTo(-0.66, 0.0);
  s.lineTo(-0.33, 0.46);
  s.closePath();
  return s;
}

export function useProductGeo() {
  return useMemo(() => {
    const ex = { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 14, steps: 1 };
    const tee = new THREE.ExtrudeGeometry(teeShape(), ex);
    tee.translate(0, 0, -0.035);
    drape(tee, 0.006, 0.035, 0.34);
    const hoodie = new THREE.ExtrudeGeometry(hoodieShape(), { ...ex, depth: 0.1, bevelSize: 0.03, bevelThickness: 0.04 });
    hoodie.translate(0, 0, -0.05);
    drape(hoodie, 0.009, 0.05, 0.36);
    const neck = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.15, 0.5, 0.045), new THREE.Vector3(0, 0.385, 0.06), new THREE.Vector3(0.15, 0.5, 0.045)), 16, 0.016, 8);
    const hoodRing = new THREE.TorusGeometry(0.15, 0.036, 10, 28);
    const hood = new THREE.SphereGeometry(0.2, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const brimShape = new THREE.Shape();
    const N = 14;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI;
      const x = Math.cos(a) * 0.35, y = Math.sin(a) * 0.3;
      if (i === 0) brimShape.moveTo(x, y); else brimShape.lineTo(x, y);
    }
    for (let i = N; i >= 0; i--) {
      const a = (i / N) * Math.PI;
      brimShape.lineTo(Math.cos(a) * 0.19, Math.sin(a) * 0.15);
    }
    const brim = new THREE.ExtrudeGeometry(brimShape, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 8 });
    brim.rotateX(-Math.PI / 2);
    const bp = brim.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < bp.count; i++) bp.setY(i, bp.getY(i) - bp.getX(i) * bp.getX(i) * 0.45 - bp.getZ(i) * 0.12);
    brim.computeVertexNormals();
    const seam = new THREE.TorusGeometry(0.2, 0.0035, 6, 28, Math.PI);
    const gem = makeDiamondGeometry();
    return { tee, hoodie, neck, hoodRing, hood, brim, seam, gem };
  }, []);
}

export function useBrand() {
  return useMemo(() => {
    const light = engraved([{ text: "FRONTI", size: 120, spacing: 16, color: "#e8f3ff" }], 512, 160, "transparent", true);
    const dark = engraved([{ text: "FRONTI", size: 120, spacing: 16, color: "#071022" }], 512, 160, "transparent");
    const poster = engraved([{ text: "FRONTI", size: 120, spacing: 14, color: "#e8f3ff" }, { text: "El Lápiz Endiamantau", size: 52, italic: true, font: "serif", color: "#9cc8ff" }], 512, 700, "#050b1a", true);
    const sleeve = engraved([{ text: "EL DIAMOND", size: 118, spacing: 10, color: "#e8f3ff" }, { text: "FRONTI · 180 g", size: 52, italic: true, font: "serif", color: "#9cc8ff" }], 512, 512, "#07122b", true);
    const groove = grooves(256);
    return { light, dark, poster, sleeve, groove };
  }, []);
}
type Geo = ReturnType<typeof useProductGeo>;
type Brand = ReturnType<typeof useBrand>;

/* ---------- el producto ---------- */
export function ProductMesh({ kind, color = "#0a0f1f", scale = 1, geo, brand, chrome }: { kind: Kind3D; color?: string; scale?: number; geo: Geo; brand: Brand; chrome: THREE.Material }) {
  const lightShirt = /^#(e|f|d)/i.test(color);
  const label = lightShirt ? brand.dark : brand.light;
  const body = garment(color);
  if (kind === "tee") {
    return (
      <group scale={scale}>
        <mesh geometry={geo.tee} material={body} />
        <mesh geometry={geo.neck} material={garment(color, true)} />
        <mesh geometry={geo.gem} position={[0, 0.17, 0.085]} scale={0.062}>
          <meshStandardMaterial color="#8fc0ff" emissive="#2a62c8" emissiveIntensity={0.7} metalness={0.4} roughness={0.2} flatShading />
        </mesh>
        <mesh position={[0, -0.02, 0.083]}>
          <planeGeometry args={[0.38, 0.12]} />
          <meshBasicMaterial map={label} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      </group>
    );
  }
  if (kind === "hoodie") {
    return (
      <group scale={scale * 1.05}>
        <mesh geometry={geo.hoodie} material={body} />
        <mesh geometry={geo.hood} material={body} position={[0, 0.43, -0.09]} scale={[1.15, 0.95, 0.75]} rotation-x={-0.25} />
        <mesh geometry={geo.hoodRing} material={garment(color, true)} position={[0, 0.43, 0.07]} rotation-x={0.35} scale={[1, 1.05, 1]} />
        <mesh position={[0, -0.27, 0.085]} material={body}>
          <boxGeometry args={[0.46, 0.17, 0.03]} />
        </mesh>
        <mesh position={[0, -0.495, 0.0]} material={garment(color, true)}>
          <boxGeometry args={[0.7, 0.05, 0.13]} />
        </mesh>
        {[-0.7, 0.7].map((x, i) => (
          <mesh key={x} position={[x * 0.99, -0.34, 0]} rotation-z={i ? -0.14 : 0.14} material={garment(color, true)}>
            <boxGeometry args={[0.15, 0.05, 0.12]} />
          </mesh>
        ))}
        {[-0.05, 0.05].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.28, 0.09]} material={chrome}>
              <cylinderGeometry args={[0.005, 0.005, 0.28, 6]} />
            </mesh>
            <mesh position={[x, 0.13, 0.09]} material={chrome}>
              <cylinderGeometry args={[0.011, 0.011, 0.035, 8]} />
            </mesh>
          </group>
        ))}
        <mesh geometry={geo.gem} position={[0, 0.12, 0.1]} scale={0.062}>
          <meshStandardMaterial color="#8fc0ff" emissive="#2a62c8" emissiveIntensity={0.7} metalness={0.4} roughness={0.2} flatShading />
        </mesh>
      </group>
    );
  }
  if (kind === "cap")
    return (
      <group scale={scale}>
        <mesh material={body}>
          <sphereGeometry args={[0.2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={geo.seam} rotation-y={(i * Math.PI) / 3} material={garment(color, true)} />
        ))}
        <mesh position-y={0.2} material={chrome}>
          <sphereGeometry args={[0.018, 10, 8]} />
        </mesh>
        <mesh position-y={0.003} material={garment(color, true)}>
          <cylinderGeometry args={[0.202, 0.202, 0.03, 28, 1, true]} />
        </mesh>
        <mesh geometry={geo.brim} position={[0, 0.0, 0.17]} material={garment("#0d1a38")} />
        <mesh geometry={geo.gem} position={[0, 0.115, 0.185]} scale={0.036} rotation-x={0.7}>
          <meshStandardMaterial color="#8fc0ff" emissive="#2a62c8" emissiveIntensity={0.8} flatShading />
        </mesh>
      </group>
    );
  if (kind === "vinyl")
    return (
      <group scale={scale}>
        <mesh position={[0.07, 0, -0.012]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.2, 0.2, 0.006, 48]} />
          <meshStandardMaterial color="#05070d" roughness={0.3} metalness={0.5} map={brand.groove} />
        </mesh>
        <mesh position={[0.07, 0, -0.008]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.065, 0.065, 0.008, 28]} />
          <meshStandardMaterial color="#7fb8ff" emissive="#2a62c8" emissiveIntensity={0.6} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.39, 0.39, 0.01]} />
          <meshStandardMaterial color="#0a1634" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.0056]}>
          <planeGeometry args={[0.38, 0.38]} />
          <meshStandardMaterial map={brand.sleeve} emissiveMap={brand.sleeve} emissive="#ffffff" emissiveIntensity={0.35} roughness={0.5} />
        </mesh>
      </group>
    );
  if (kind === "poster")
    return (
      <group scale={scale}>
        <mesh>
          <boxGeometry args={[0.46, 0.62, 0.02]} />
          <meshStandardMaterial color="#05080f" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position-z={0.0106}>
          <planeGeometry args={[0.42, 0.58]} />
          <meshStandardMaterial color="#f2f5fb" roughness={0.9} />
        </mesh>
        <mesh position-z={0.0112}>
          <planeGeometry args={[0.36, 0.5]} />
          <meshBasicMaterial map={brand.poster} toneMapped={false} />
        </mesh>
        <mesh position-z={0.0135}>
          <planeGeometry args={[0.44, 0.6]} />
          <meshPhysicalMaterial transparent opacity={0.1} roughness={0.02} clearcoat={1} color="#cfe0ff" depthWrite={false} />
        </mesh>
      </group>
    );
  if (kind === "box")
    return (
      <group scale={scale}>
        <mesh>
          <boxGeometry args={[0.32, 0.08, 0.2]} />
          <meshStandardMaterial color="#241408" roughness={0.42} metalness={0.1} />
        </mesh>
        <mesh position-y={0.056}>
          <boxGeometry args={[0.33, 0.032, 0.21]} />
          <meshPhysicalMaterial color="#a9cfff" transparent opacity={0.45} roughness={0.04} transmission={0} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.0, 0.101]} material={chrome}>
          <boxGeometry args={[0.05, 0.03, 0.006]} />
        </mesh>
        <mesh position={[0.15, 0.0, 0.0]} material={chrome}>
          <boxGeometry args={[0.005, 0.04, 0.05]} />
        </mesh>
        <mesh position={[0, 0.058, 0]}>
          <planeGeometry args={[0.1, 0.03]} />
          <meshBasicMaterial map={brand.light} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      </group>
    );
  // lighter
  return (
    <group scale={scale}>
      <mesh material={chrome} position-y={-0.01}>
        <boxGeometry args={[0.058, 0.09, 0.028]} />
      </mesh>
      <mesh position-y={0.055} material={chrome}>
        <boxGeometry args={[0.06, 0.03, 0.03]} />
      </mesh>
      <mesh position-y={0.082}>
        <cylinderGeometry args={[0.007, 0.007, 0.018, 8]} />
        <meshStandardMaterial color="#2a2f3a" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.01, 0.0145]}>
        <planeGeometry args={[0.03, 0.03]} />
        <meshBasicMaterial map={brand.light} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ---------- ficha y precio ---------- */
const tagCache = new Map<string, THREE.CanvasTexture>();
function tagTex(title: string, price: string, big = false) {
  const k = title + price + big;
  let t = tagCache.get(k);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = big ? 170 : 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(4,10,26,0.94)";
  const r = 28;
  g.beginPath();
  g.roundRect(4, 4, c.width - 8, c.height - 8, r);
  g.fill();
  g.strokeStyle = "rgba(127,184,255,0.75)";
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = "#e8f3ff";
  g.font = `600 ${big ? 46 : 38}px sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(title, c.width / 2, big ? 54 : 44, c.width - 40);
  g.fillStyle = "#ffd166";
  g.font = `800 ${big ? 54 : 44}px sans-serif`;
  g.fillText(price, c.width / 2, big ? 108 : 90);
  if (big) {
    g.fillStyle = "#7fb8ff";
    g.font = "600 24px sans-serif";
    g.fillText("CLIC · AÑADIR A LA CESTA", c.width / 2, 148);
  }
  t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  tagCache.set(k, t);
  return t;
}

export function PriceTag({ p, w = 0.34 }: { p?: Product; w?: number }) {
  const tex = useMemo(() => (p ? tagTex(p.title, money(p.price, p.currency)) : null), [p]);
  if (!tex) return null;
  return (
    <mesh>
      <planeGeometry args={[w, w * 0.25]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/* ---------- cesta ---------- */
export const basketPulse = { t: -10, lastKind: "tee" as Kind3D };
const inShop = () => typeof location !== "undefined" && location.pathname.startsWith("/tienda");

export function pickProduct(list: Product[], kind: string, color?: string) {
  const ofKind = list.filter((p) => p.kind === kind);
  return ofKind.find((p) => color && p.color && p.color.toLowerCase() === color.toLowerCase()) ?? ofKind[0];
}

/** Producto con hover (sube, gira y muestra ficha) y clic = a la cesta. Solo en /tienda. */
export function Hot({ kind, color, children, lift = 0.06 }: { kind: Kind3D; color?: string; children: ReactNode; lift?: number }) {
  const list = useProducts();
  const p = useMemo(() => pickProduct(list, kind, color), [list, kind, color]);
  const g = useRef<THREE.Group>(null);
  const lab = useRef<THREE.Group>(null);
  const hov = useRef(0);
  const want = useRef(0);
  const pop = useRef(0);
  const tex = useMemo(() => (p ? tagTex(p.title, money(p.price, p.currency), true) : null), [p]);

  useFrame((_, dt) => {
    hov.current += (want.current - hov.current) * Math.min(1, dt * 10);
    pop.current = Math.max(0, pop.current - dt * 2.4);
    const h = hov.current;
    const k = pop.current;
    if (g.current) {
      g.current.position.y = h * lift + Math.sin(k * Math.PI) * 0.1;
      g.current.rotation.y = h * 0.35 + Math.sin(k * Math.PI * 2) * 0.25;
      g.current.scale.setScalar(1 + h * 0.07 + Math.sin(k * Math.PI) * 0.1);
    }
    if (lab.current) {
      lab.current.visible = h > 0.05;
      lab.current.scale.setScalar(Math.min(1, h * 1.2));
    }
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    if (!p || !inShop() || stage.get().phase !== "site") return;
    e.stopPropagation();
    want.current = 1;
    document.body.style.cursor = "pointer";
    sound.hover();
  };
  const out = () => {
    want.current = 0;
    document.body.style.cursor = "";
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (!p || !inShop() || stage.get().phase !== "site" || stage.get().dragDist > 8) return;
    e.stopPropagation();
    const v = p.variants[Math.min(1, p.variants.length - 1)];
    cartApi.add(p, v, 1);
    sound.click();
    navigator.vibrate?.(10);
    pop.current = 1;
    basketPulse.t = performance.now() / 1000;
    basketPulse.lastKind = p.kind as Kind3D;
    const ne = e.nativeEvent as MouseEvent;
    const d = document.createElement("div");
    const sz = 64;
    Object.assign(d.style, { position: "fixed", left: `${ne.clientX - sz / 2}px`, top: `${ne.clientY - sz / 2}px`, width: `${sz}px`, height: `${sz}px`, background: "linear-gradient(135deg,#e3efff,#5aa0ff)", clipPath: "polygon(50% 0,100% 38%,50% 100%,0 38%)", zIndex: "129", pointerEvents: "none" });
    document.body.appendChild(d);
    flyToCart(d, `${p.title} · ${v.title} en la cesta`);
    setTimeout(() => d.remove(), 900);
  };

  return (
    <group onPointerOver={over} onPointerOut={out} onClick={click}>
      <group ref={g}>{children}</group>
      {tex && (
        <group ref={lab} visible={false} position={[0, 0.62, 0.1]}>
          <Billboard>
            <mesh renderOrder={20}>
              <planeGeometry args={[0.86, 0.86 * (170 / 512)]} />
              <meshBasicMaterial map={tex} transparent toneMapped={false} depthTest={false} depthWrite={false} />
            </mesh>
          </Billboard>
        </group>
      )}
    </group>
  );
}

/* ---------- cesta 3D en el mostrador: se llena con lo que añades ---------- */
const wickerTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#1c2a46";
    g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) {
      g.fillStyle = (x + y) % 32 ? "#3b5688" : "#27406b";
      g.fillRect(x + 1, y + 1, 14, 14);
    }
    t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 1);
    return t;
  };
})();

export function Basket({ lines, geo, brand, chrome }: { lines: { kind: Kind3D; color?: string }[]; geo: Geo; brand: Brand; chrome: THREE.Material }) {
  const root = useRef<THREE.Group>(null);
  const slots = useRef<(THREE.Group | null)[]>([]);
  const wick = useMemo(() => wickerTex(), []);
  useFrame((_, dt) => {
    const since = performance.now() / 1000 - basketPulse.t;
    if (root.current) {
      const b = since < 0.7 ? Math.sin((since / 0.7) * Math.PI) : 0;
      root.current.scale.setScalar(1 + b * 0.16);
      root.current.rotation.z = Math.sin(since * 18) * 0.06 * (since < 0.7 ? 1 - since / 0.7 : 0);
    }
    slots.current.forEach((s, i) => {
      if (!s) return;
      const target = i < lines.length ? 1 : 0;
      const cur = s.scale.x;
      const nx = cur + (target - cur) * Math.min(1, dt * 9);
      s.scale.setScalar(Math.max(0.0001, nx));
      s.visible = nx > 0.02;
    });
  });
  return (
    <group ref={root}>
      <mesh position-y={0.13}>
        <cylinderGeometry args={[0.3, 0.22, 0.26, 24, 1, true]} />
        <meshStandardMaterial map={wick} color="#8aa8dc" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={0.005}>
        <cylinderGeometry args={[0.22, 0.22, 0.012, 24]} />
        <meshStandardMaterial color="#1c2a46" roughness={0.85} />
      </mesh>
      <mesh position-y={0.26} rotation-x={Math.PI / 2} material={chrome}>
        <torusGeometry args={[0.3, 0.012, 8, 32]} />
      </mesh>
      <mesh position-y={0.3} rotation-y={Math.PI / 2} material={chrome}>
        <torusGeometry args={[0.3, 0.012, 8, 28, Math.PI]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const l = lines[i];
        const a = (i / 4) * Math.PI * 2 + 0.5;
        return (
          <group key={i} ref={(el) => void (slots.current[i] = el)} position={[Math.cos(a) * 0.1, 0.17 + i * 0.015, Math.sin(a) * 0.08]} rotation-y={a} scale={0.0001} visible={false}>
            {l && (
              <group scale={l.kind === "vinyl" || l.kind === "poster" ? 0.5 : 0.34}>
                <ProductMesh kind={l.kind} color={l.color} geo={geo} brand={brand} chrome={chrome} />
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}
