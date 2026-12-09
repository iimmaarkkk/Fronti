"use client";

import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { useRouter } from "next/navigation";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { FACADE_Z, SHOP_D, SHOP_H, SHOP_OPEN, SHOP_W, SHOP_X } from "@/lib/museum";
import { sound } from "@/lib/sound";
import { selectedStore, useCart, useProducts } from "@/lib/shop";
import { stage, useStage } from "@/lib/stage";
import { enterShop } from "@/lib/travel";
import { engraved, marble, beam } from "./textures";
import { ShopGate } from "./ShopGate";
import { Basket, Hot, PriceTag, ProductMesh, garment, pickProduct, useBrand, useProductGeo, type Kind3D } from "./Goods";

export type ShopMats = {
  floorMap: THREE.Texture;
  plinth: THREE.Material;
  chrome: THREE.Material;
  steel: THREE.Material;
  glass: THREE.Material;
  blueLine: THREE.Material;
  poolTex: THREE.Texture;
  glowTex: THREE.Texture;
  white: THREE.Material;
};

export type { Kind3D } from "./Goods";

/* ---------------------------------------------------------------
   La tienda: boutique del museo (Souvenir Shop)
   Estética: mármol claro pulido, paredes de listones iluminados,
   hornacinas retroiluminadas, maniquíes en el escaparate, mesas con
   ropa doblada, percha, cartel de neón y focos de techo.
---------------------------------------------------------------- */
function Mannequin({ m, geo, brand, kind = "tee", color = "#0a0f1f" }: { m: ShopMats; geo: ReturnType<typeof useProductGeo>; brand: ReturnType<typeof useBrand>; kind?: Kind3D; color?: string }) {
  const skin = <meshStandardMaterial color="#d3d9e4" roughness={0.45} metalness={0.1} />;
  return (
    <group>
      <mesh position-y={0.025} material={m.chrome}>
        <cylinderGeometry args={[0.34, 0.36, 0.05, 28]} />
      </mesh>
      <mesh position-y={0.55} material={m.chrome}>
        <cylinderGeometry args={[0.018, 0.018, 1.0, 8]} />
      </mesh>
      <mesh position-y={0.82}>
        <cylinderGeometry args={[0.12, 0.1, 0.5, 14]} />
        {skin}
      </mesh>
      <mesh position-y={1.28} scale={[1, 1.1, 0.62]}>
        <sphereGeometry args={[0.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        {skin}
      </mesh>
      <mesh position-y={1.2}>
        <cylinderGeometry args={[0.2, 0.17, 0.42, 18]} />
        {skin}
      </mesh>
      <mesh position-y={1.6}>
        <cylinderGeometry args={[0.045, 0.05, 0.12, 10]} />
        {skin}
      </mesh>
      <mesh position={[0, 1.74, 0.005]} scale={[0.82, 1.1, 0.95]}>
        <sphereGeometry args={[0.115, 20, 16]} />
        {skin}
      </mesh>
      <group position={[0, 1.2, 0.07]} scale={0.62}>
        <ProductMesh kind={kind} color={color} geo={geo} brand={brand} chrome={m.chrome} />
      </group>
    </group>
  );
}

function Folded({ colors, kind = "tee" }: { colors: string[]; kind?: Kind3D }) {
  return (
    <Hot kind={kind} color={colors[0]} lift={0.1}>
      <group>
        {colors.map((c, i) => (
          <group key={i} position={[0, 0.035 + i * 0.07, 0]} rotation-y={(i % 2 ? 1 : -1) * 0.06}>
            <mesh material={garment(c)}>
              <boxGeometry args={[0.5, 0.066, 0.4]} />
            </mesh>
            <mesh position={[0, 0, 0.2]} material={garment(c, true)}>
              <boxGeometry args={[0.48, 0.05, 0.012]} />
            </mesh>
            <mesh position={[-0.25, 0, 0]} material={garment(c, true)}>
              <boxGeometry args={[0.012, 0.05, 0.38]} />
            </mesh>
          </group>
        ))}
      </group>
    </Hot>
  );
}

function Plant({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={0.3}>
        <cylinderGeometry args={[0.32, 0.26, 0.6, 18]} />
        <meshStandardMaterial color="#0d1830" metalness={0.6} roughness={0.3} />
      </mesh>
      {[
        [0, 1.15, 0, 0.5],
        [0.25, 1.55, 0.1, 0.38],
        [-0.22, 1.5, -0.1, 0.4],
      ].map(([a, b, c, r], i) => (
        <mesh key={i} position={[a, b, c]}>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color="#15508a" emissive="#0b3a74" emissiveIntensity={0.5} roughness={0.7} flatShading />
        </mesh>
      ))}
      <mesh position-y={0.8}>
        <cylinderGeometry args={[0.03, 0.04, 0.5, 6]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
    </group>
  );
}

export function ShopBuilding({ m, mobile, visible, door }: { m: ShopMats; mobile: boolean; visible: () => boolean; door: () => number }) {
  const router = useRouter();
  const root = useRef<THREE.Group>(null);
  const sign = useRef<THREE.MeshStandardMaterial>(null);
  const table = useRef<THREE.Group>(null);
  const emblem = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const geo = useProductGeo();
  const brand = useBrand();
  const plist = useProducts();
  const cartLines = useCart().lines;
  const beamTex = useMemo(() => beam(), []);
  const basketLines = useMemo(() => cartLines.slice(-4).map((l) => ({ kind: (l.kind === "tee" || l.kind === "hoodie" || l.kind === "cap" || l.kind === "vinyl" || l.kind === "poster" || l.kind === "box" || l.kind === "lighter" ? l.kind : "tee") as Kind3D, color: l.color })), [cartLines]);
  const gem = geo.gem;
  const sel = selectedStore.use();
  const step = useStage((s) => s.shopStep);
  const doors = useRef<(THREE.Group | null)[]>([]);

  const floorTex = useMemo(() => {
    const t = marble("#cdd5e2", "#8e9db6", 5, mobile ? 256 : 512, 18);
    t.repeat.set(3, 3);
    return t;
  }, [mobile]);
  const signTex = useMemo(
    () =>
      engraved(
        [
          { text: "FRONTI COLLECTION", size: 150, spacing: 22, color: "#f1f7ff" },
          { text: "Souvenir Shop · Museo Fronti", size: 64, italic: true, font: "serif", color: "#9cc8ff" },
        ],
        2048,
        340,
        "#050a14",
        true,
      ),
    [],
  );
  const backTex = useMemo(
    () => engraved([{ text: "FRONTI", size: 190, spacing: 40, color: "#f4f9ff" }, { text: "El Lápiz Endiamantau", size: 80, italic: true, font: "serif", color: "#9cc8ff" }], 1536, 480, "transparent", true),
    [],
  );
  const cajaTex = useMemo(() => engraved([{ text: "CAJA", size: 200, spacing: 30, color: "#f1f7ff" }, { text: "Pago seguro", size: 90, italic: true, font: "serif", color: "#9cc8ff" }], 1024, 400, "#050a14", true), []);
  const screenTex = useMemo(() => engraved([{ text: "PAGAR", size: 150, spacing: 20, color: "#7fb8ff" }, { text: "FRONTI", size: 90, spacing: 14, color: "#e8f3ff" }], 512, 340, "#050a14", true), []);
  const signBoard = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 634;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f3f3f3";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#0a0a0a";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "900 150px 'Arial Black', Impact, sans-serif";
    g.fillText("FRONTI", c.width / 2, 250);
    g.font = "900 96px 'Arial Black', Impact, sans-serif";
    g.fillText("COLLECTION", c.width / 2, 400);
    g.font = "600 34px sans-serif";
    g.fillText("TIENDA OFICIAL  ·  EL LÁPIZ ENDIAMANTAU", c.width / 2, 540);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  const SHOW: Record<string, number> = { tee: 1.05, hoodie: 1, cap: 1.8, vinyl: 1.9, poster: 2, box: 2.4, lighter: 2.8 };
  const show3d = step === "producto" && sel.kind && SHOW[sel.kind] ? (sel.kind as Kind3D) : null;

  const W = SHOP_W;
  const D = SHOP_D;
  const H = SHOP_H;
  const wall = "#0a1a38";
  const slats = useMemo(() => Array.from({ length: mobile ? 16 : 32 }, (_, i) => (mobile ? -7.5 + i : -7.75 + i * 0.5)), [mobile]);
  const alcoves: { x: number; items: { k: Kind3D; c?: string; y: number; dx: number; s: number }[] }[] = [
    { x: -5.7, items: [{ k: "tee", c: "#0a0f1f", y: 1.5, dx: 0, s: 0.95 }, { k: "cap", c: "#16305f", y: 0.55, dx: 0, s: 1.4 }] },
    { x: -2.9, items: [{ k: "hoodie", c: "#e8eef8", y: 1.5, dx: 0, s: 0.95 }, { k: "vinyl", y: 0.62, dx: -0.4, s: 1.4 }, { k: "vinyl", y: 0.62, dx: 0.4, s: 1.4 }] },
    { x: 2.9, items: [{ k: "hoodie", c: "#0a0f1f", y: 1.5, dx: 0, s: 0.95 }, { k: "cap", c: "#0a0f1f", y: 0.55, dx: -0.4, s: 1.4 }, { k: "cap", c: "#e8eef8", y: 0.55, dx: 0.4, s: 1.4 }] },
    { x: 5.7, items: [{ k: "tee", c: "#e8eef8", y: 1.5, dx: 0, s: 0.95 }, { k: "poster", y: 0.6, dx: 0, s: 1.4 }] },
  ];

  useFrame((state, dt) => {
    if (root.current) root.current.visible = visible();
    const hov = stage.get().hover === "tienda";
    if (sign.current) sign.current.emissiveIntensity += ((hov ? 1.6 : 0.75) - sign.current.emissiveIntensity) * 0.1;
    if (table.current) {
      table.current.rotation.y += dt * 0.5;
      table.current.position.y = 1.35 + Math.sin(state.clock.elapsedTime * 0.9) * 0.05;
    }
    if (emblem.current) {
      emblem.current.rotation.y += dt * 0.3;
      emblem.current.position.y = 2.0 + Math.sin(state.clock.elapsedTime * 0.7) * 0.05;
    }
    if (lamp.current) lamp.current.intensity = 34;
    const d = door();
    doors.current.forEach((g, i) => g && (g.position.x = (i ? 1 : -1) * (2.5 + d * 4.5)));
  });

  const go = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    const s = stage.get();
    if (s.phase !== "site" || s.dragDist > 8 || location.pathname !== "/") return;
    sound.click();
    navigator.vibrate?.(8);
    enterShop(router.push);
  };

  const frame = "#0b1830";

  return (
    <group ref={root} position={[SHOP_X, 0, 0]}>
      {/* suelo de mármol claro pulido, paredes y techo */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, D / 2]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={floorTex} roughness={0.18} metalness={0.35} envMapIntensity={1.6} />
      </mesh>
      <mesh position={[0, H / 2, 0.15]}>
        <boxGeometry args={[W, H, 0.3]} />
        <meshStandardMaterial color={wall} emissive="#0a1c3e" emissiveIntensity={0.8} roughness={0.5} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (W / 2 + 0.15), H / 2, D / 2]}>
          <boxGeometry args={[0.3, H, D]} />
          <meshStandardMaterial color={wall} emissive="#0a1c3e" emissiveIntensity={0.8} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, H + 0.2, D / 2]}>
        <boxGeometry args={[W + 0.9, 0.4, D + 0.9]} />
        <meshStandardMaterial color="#0a1530" roughness={0.6} />
      </mesh>
      <mesh position={[0, H - 0.03, D / 2]}>
        <boxGeometry args={[W - 0.2, 0.06, D - 0.2]} />
        <meshStandardMaterial color="#13244a" emissive="#1c3a72" emissiveIntensity={0.7} />
      </mesh>
      {/* cornisa luminosa y focos empotrados */}
      {[
        [0, 0.5, W - 0.3, 0.05, 0.05],
        [-W / 2 + 0.3, D / 2, 0.05, 0.05, D - 0.4],
        [W / 2 - 0.3, D / 2, 0.05, 0.05, D - 0.4],
      ].map(([x, z, w, h, d], i) => (
        <mesh key={i} position={[x, H - 0.1, z]} material={m.blueLine}>
          <boxGeometry args={[w, h, d]} />
        </mesh>
      ))}
      {[2, 5, 8, 11].flatMap((z) => [-5.4, -1.8, 1.8, 5.4].map((x) => (
        <mesh key={`${x}-${z}`} position={[x, H - 0.065, z]} rotation-x={Math.PI / 2}>
          <circleGeometry args={[0.15, 18]} />
          <meshBasicMaterial color={[3, 3.2, 3.6]} toneMapped={false} />
        </mesh>
      )))}

      {/* ---- fachada: escaparates de cristal, dintel con cartel y marquesina ---- */}
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <mesh position={[sx * 6.5, 0.28, D]}>
            <boxGeometry args={[3, 0.56, 0.4]} />
            <meshStandardMaterial color={frame} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[sx * 6.5, 2.1, D]} material={m.glass}>
            <boxGeometry args={[3, 3.1, 0.04]} />
          </mesh>
          <mesh position={[sx * 8.0, H / 2, D]}>
            <boxGeometry args={[0.3, H, 0.5]} />
            <meshStandardMaterial color={frame} metalness={0.6} roughness={0.3} />
          </mesh>
          {/* trasera del escaparate */}
          <mesh position={[sx * 6.5, 1.9, 11.4]}>
            <boxGeometry args={[3, 3.4, 0.1]} />
            <meshStandardMaterial color="#0c1f48" emissive="#173a82" emissiveIntensity={0.55} />
          </mesh>
          <mesh position={[sx * 6.5, 0.02, 12.2]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[3, 2.6]} />
            <meshBasicMaterial map={m.poolTex} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          <group position={[sx * 6.5, 0.05, 12.7]} rotation-y={sx * -0.5}>
            <Mannequin m={m} geo={geo} brand={brand} kind={sx < 0 ? "hoodie" : "tee"} color={sx < 0 ? "#0a0f1f" : "#e8eef8"} />
          </group>
        </group>
      ))}
      {[-5, 5].map((x) => (
        <mesh key={x} position={[x, 1.9, D]} material={m.chrome}>
          <boxGeometry args={[0.1, 3.8, 0.16]} />
        </mesh>
      ))}
      <mesh position={[0, 3.95, D]}>
        <boxGeometry args={[W, H - 3.7, 0.5]} />
        <meshStandardMaterial color={frame} roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, 4.35, D + 0.27]}>
        <planeGeometry args={[6.2, 6.2 * (340 / 2048)]} />
        <meshStandardMaterial ref={sign} map={signTex} emissiveMap={signTex} emissive="#ffffff" emissiveIntensity={0.75} roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.72, D + 0.28]} material={m.blueLine}>
        <boxGeometry args={[W, 0.05, 0.04]} />
      </mesh>
      {/* puertas correderas de cristal */}
      {[0, 1].map((i) => (
        <group key={i} ref={(el) => void (doors.current[i] = el)} position={[(i ? 1 : -1) * 2.5, 0, D + 0.14]}>
          <mesh position-y={1.85} material={m.glass}>
            <boxGeometry args={[4.9, 3.7, 0.04]} />
          </mesh>
          {[-2.45, 2.45].map((x) => (
            <mesh key={x} position={[x, 1.85, 0]} material={m.chrome}>
              <boxGeometry args={[0.07, 3.72, 0.07]} />
            </mesh>
          ))}
          {[0.02, 3.7].map((y) => (
            <mesh key={y} position={[0, y, 0]} material={m.chrome}>
              <boxGeometry args={[4.9, 0.07, 0.07]} />
            </mesh>
          ))}
          <mesh position={[(i ? -1 : 1) * 2.2, 1.5, 0.06]} material={m.chrome}>
            <boxGeometry args={[0.04, 1.1, 0.05]} />
          </mesh>
          <mesh position={[(i ? 1 : -1) * 1.2, 1.7, 0.03]}>
            <planeGeometry args={[1.5, 0.5]} />
            <meshBasicMaterial map={brand.light} transparent opacity={0.55} toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
      ))}
      {/* marquesina sobre la puerta */}
      <mesh position={[0, 3.62, D + 0.75]} material={m.chrome}>
        <boxGeometry args={[10.4, 0.07, 1.5]} />
      </mesh>
      <mesh position={[0, 3.58, D + 1.5]} material={m.blueLine}>
        <boxGeometry args={[10.4, 0.04, 0.04]} />
      </mesh>
      <mesh position={[0, 0.5, D + 2.4]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[SHOP_OPEN + 5, 5]} />
        <meshBasicMaterial map={m.poolTex} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* ---- pared del fondo: listones iluminados, hornacinas con producto y logotipo ---- */}
      <mesh position={[0, H / 2, 0.36]}>
        <planeGeometry args={[W - 0.2, H - 0.2]} />
        <meshBasicMaterial map={m.glowTex} color={[0.5, 0.9, 2.4]} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {slats.map((x) => (
        <mesh key={x} position={[x, H / 2, 0.46]}>
          <boxGeometry args={[mobile ? 0.6 : 0.3, H - 0.3, 0.14]} />
          <meshStandardMaterial color="#0b1d40" metalness={0.5} roughness={0.35} />
        </mesh>
      ))}
      {alcoves.map((a) => (
        <group key={a.x} position={[a.x, 0, 0.55]}>
          <mesh position={[0, 1.7, -0.02]}>
            <boxGeometry args={[2.5, 3.1, 0.12]} />
            <meshStandardMaterial color="#0c1f48" emissive="#173a82" emissiveIntensity={0.5} roughness={0.4} />
          </mesh>
          {[-1.27, 1.27].map((dx) => (
            <mesh key={dx} position={[dx, 1.7, 0.1]} material={m.chrome}>
              <boxGeometry args={[0.05, 3.15, 0.1]} />
            </mesh>
          ))}
          {[0.12, 3.26].map((y) => (
            <mesh key={y} position={[0, y, 0.1]} material={m.chrome}>
              <boxGeometry args={[2.55, 0.05, 0.1]} />
            </mesh>
          ))}
          {[0.5, 1.45, 2.4].slice(0, 3).map((y) => (
            <mesh key={y} position={[0, y, 0.22]} material={m.glass}>
              <boxGeometry args={[2.3, 0.03, 0.5]} />
            </mesh>
          ))}
          {[0.5, 1.45, 2.4].map((y) => (
            <group key={`l${y}`}>
              <mesh position={[0, y - 0.03, 0.46]} material={m.blueLine}>
                <boxGeometry args={[2.3, 0.02, 0.02]} />
              </mesh>
              <mesh position={[0, y + 0.015, 0.22]}>
                <boxGeometry args={[2.3, 0.004, 0.5]} />
                <meshBasicMaterial color="#8fc0ff" transparent opacity={0.16} depthWrite={false} toneMapped={false} />
              </mesh>
            </group>
          ))}
          {/* haz de luz de foco sobre el producto */}
          <mesh position={[0, 2.25, 0.3]}>
            <planeGeometry args={[1.5, 2.1]} />
            <meshBasicMaterial map={beamTex} transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          {a.items.map((p, i) => (
            <group key={i} position={[p.dx, p.y + (p.y > 1 ? 0.04 : 0.02), 0.25]}>
              <Hot kind={p.k} color={p.c}>
                <ProductMesh kind={p.k} color={p.c} scale={p.s} geo={geo} brand={brand} chrome={m.chrome} />
              </Hot>
              <group position={[0, p.y > 1 ? -0.78 : -0.32, 0.24]} rotation-x={-0.35}>
                <PriceTag p={pickProduct(plist, p.k, p.c)} w={p.y > 1 ? 0.5 : 0.4} />
              </group>
            </group>
          ))}
        </group>
      ))}
      {/* logotipo central con el diamante */}
      <mesh position={[0, 3.45, 0.62]}>
        <planeGeometry args={[3.2, 1.0]} />
        <meshBasicMaterial map={backTex} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      <group ref={emblem} position={[0, 2.0, 0.95]}>
        <mesh geometry={gem} scale={0.55}>
          <meshPhysicalMaterial color="#d6e8ff" metalness={0.3} roughness={0.04} envMapIntensity={4} emissive="#2a62c8" emissiveIntensity={0.7} transparent opacity={0.85} side={THREE.DoubleSide} clearcoat={1} />
        </mesh>
        <mesh geometry={gem} scale={0.36}>
          <meshBasicMaterial color={[0.25, 0.6, 2]} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 0.5, 1.2]} material={m.plinth}>
        <cylinderGeometry args={[0.55, 0.65, 1.0, 24]} />
      </mesh>
      <mesh position={[0, 1.02, 1.2]} material={m.chrome}>
        <cylinderGeometry args={[0.58, 0.58, 0.04, 24]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 1.4]}>
        <planeGeometry args={[4, 4]} />
        <meshBasicMaterial map={m.poolTex} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.15, 1.2]} visible={false}>
        <boxGeometry args={[0.1, 0.1, 0.1]} />
      </mesh>

      {/* ---- pared izquierda: barra de percha con prendas ---- */}
      <group position={[-7.3, 0, 8.2]}>
        <mesh position={[0, 1.85, 0]} rotation-x={Math.PI / 2} material={m.chrome}>
          <cylinderGeometry args={[0.025, 0.025, 5.6, 8]} />
        </mesh>
        {[-2.7, 2.7].map((z) => (
          <mesh key={z} position={[0.3, 1.85, z]} rotation-z={Math.PI / 2} material={m.chrome}>
            <cylinderGeometry args={[0.02, 0.02, 0.6, 6]} />
          </mesh>
        ))}
        {[-2.3, -1.4, -0.5, 0.4, 1.3, 2.2].map((z, i) => (
          <group key={z} position={[0.05, 1.3, z]} rotation-y={Math.PI / 2}>
            <mesh position={[0, 0.58, 0]} material={m.chrome}>
              <torusGeometry args={[0.035, 0.006, 6, 14, Math.PI * 1.5]} />
            </mesh>
            <Hot kind={i % 2 ? "hoodie" : "tee"} color={["#0a0f1f", "#e8eef8", "#16305f", "#0a0f1f", "#e8eef8", "#16305f"][i]} lift={0.05}>
              <ProductMesh kind={i % 2 ? "hoodie" : "tee"} color={["#0a0f1f", "#e8eef8", "#16305f", "#0a0f1f", "#e8eef8", "#16305f"][i]} scale={0.9} geo={geo} brand={brand} chrome={m.chrome} />
            </Hot>
          </group>
        ))}
        <mesh position={[-0.4, 0.2, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[1.5, 6]} />
          <meshBasicMaterial map={m.poolTex} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {/* ---- pared derecha: pósters enmarcados ---- */}
      {[4.2, 7.0, 9.8].map((z, i) => (
        <group key={z} position={[7.55, 2.3, z]} rotation-y={-Math.PI / 2}>
          <mesh position-z={-0.02} material={m.chrome}>
            <boxGeometry args={[1.18, 1.62, 0.04]} />
          </mesh>
          <Hot kind="poster" lift={0.05}>
            <ProductMesh kind="poster" scale={2.3 - (i === 1 ? 0.2 : 0)} geo={geo} brand={brand} chrome={m.chrome} />
          </Hot>
        </group>
      ))}

      {/* ---- suelo: alfombra, mostrador central, mesas con ropa doblada y maniquí ---- */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.014, 7.6]}>
        <circleGeometry args={[2.7, 48]} />
        <meshStandardMaterial color="#0c1c40" roughness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.016, 7.6]} material={m.blueLine}>
        <ringGeometry args={[2.6, 2.66, 64]} />
      </mesh>
      <group position={[0, 0, 7.6]}>
        <mesh position-y={0.45} material={m.plinth}>
          <cylinderGeometry args={[1.25, 1.35, 0.9, 40]} />
        </mesh>
        <mesh position-y={0.92} material={m.chrome}>
          <cylinderGeometry args={[1.3, 1.3, 0.04, 40]} />
        </mesh>
        <mesh position-y={0.04} material={m.steel}>
          <cylinderGeometry args={[1.5, 1.52, 0.08, 40]} />
        </mesh>
        <group ref={table} position-y={1.35}>
          {show3d && (
            <group position-y={0.35}>
              <ProductMesh kind={show3d} color={sel.color} scale={SHOW[show3d]} geo={geo} brand={brand} chrome={m.chrome} />
            </group>
          )}
          <mesh geometry={gem} scale={show3d ? 0.001 : 0.4}>
            <meshPhysicalMaterial color="#d6e8ff" metalness={0.3} roughness={0.04} envMapIntensity={4} emissive="#2a62c8" emissiveIntensity={0.55} transparent opacity={0.8} side={THREE.DoubleSide} clearcoat={1} />
          </mesh>
          <mesh geometry={gem} scale={show3d ? 0.001 : 0.26}>
            <meshBasicMaterial color={[0.25, 0.6, 2]} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
        <Sparkles position={[0, 1.4, 0]} count={mobile ? 8 : 18} scale={[1.8, 1.4, 1.8]} size={2} speed={0.3} opacity={0.9} color="#cfe6ff" />
        <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
          <planeGeometry args={[6, 6]} />
          <meshBasicMaterial map={m.poolTex} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {[-3.2, 3.2].map((x, i) => (
        <group key={x} position={[x, 0, 4.8]}>
          <mesh position-y={0.39} material={m.plinth}>
            <boxGeometry args={[1.9, 0.78, 0.95]} />
          </mesh>
          <mesh position-y={0.8} material={m.chrome}>
            <boxGeometry args={[1.96, 0.03, 1.01]} />
          </mesh>
          <mesh position={[0, 0.4, 0.48]} material={m.blueLine}>
            <boxGeometry args={[1.9, 0.015, 0.01]} />
          </mesh>
          <group position={[-0.5, 0.82, 0]}>
            <Folded colors={i ? ["#0a0f1f", "#16305f", "#0a0f1f"] : ["#e8eef8", "#cfd8e8", "#e8eef8"]} kind="tee" />
          </group>
          <group position={[0.5, 0.82, 0]}>
            <Folded colors={i ? ["#e8eef8", "#e8eef8"] : ["#0a0f1f", "#16305f", "#0a0f1f", "#16305f"]} kind="hoodie" />
          </group>
          <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
            <planeGeometry args={[3.4, 3]} />
            <meshBasicMaterial map={m.poolTex} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <group position={[3.7, 0, 10.2]} rotation-y={-0.4}>
        <Mannequin m={m} geo={geo} brand={brand} kind="hoodie" color="#16305f" />
      </group>

      {/* ---- caja: mostrador con terminal, cartel y bolsas ---- */}
      <group position={[-5.4, 0, 3.2]}>
        <mesh position-y={0.52} material={m.plinth}>
          <boxGeometry args={[2.6, 1.04, 0.95]} />
        </mesh>
        <mesh position-y={1.065} material={m.chrome}>
          <boxGeometry args={[2.72, 0.05, 1.07]} />
        </mesh>
        <mesh position={[0, 0.5, 0.48]} material={m.blueLine}>
          <boxGeometry args={[2.6, 0.02, 0.01]} />
        </mesh>
        <group position={[0.55, 1.2, 0.05]} rotation-x={-0.45}>
          <mesh>
            <boxGeometry args={[0.52, 0.36, 0.04]} />
            <meshStandardMaterial color="#0b1830" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position-z={0.022}>
            <planeGeometry args={[0.46, 0.3]} />
            <meshBasicMaterial map={screenTex} toneMapped={false} />
          </mesh>
        </group>
        <group position={[-0.65, 1.09, 0.02]}>
          <Basket lines={basketLines} geo={geo} brand={brand} chrome={m.chrome} />
        </group>
        <mesh position={[0, 2.9, 0.05]}>
          <planeGeometry args={[2.4, 0.92]} />
          <meshStandardMaterial map={cajaTex} emissiveMap={cajaTex} emissive="#ffffff" emissiveIntensity={0.7} />
        </mesh>
        <mesh position={[0, 2.38, 0.05]} material={m.blueLine}>
          <boxGeometry args={[2.4, 0.03, 0.03]} />
        </mesh>
      </group>

      {/* ---- vitrina de fumadores (derecha): accesorios de marca ---- */}
      <group position={[6.2, 0, 7.4]}>
        <mesh position-y={0.4} material={m.plinth}>
          <boxGeometry args={[1.4, 0.8, 2.6]} />
        </mesh>
        <mesh position-y={1.02} material={m.glass}>
          <boxGeometry args={[1.4, 0.45, 2.6]} />
        </mesh>
        <mesh position-y={1.26} material={m.chrome}>
          <boxGeometry args={[1.46, 0.03, 2.66]} />
        </mesh>
        <group position={[0, 0.84, 0]} rotation-y={-Math.PI / 2}>
          <group position={[-0.7, 0.05, 0]}>
            <Hot kind="box" lift={0.05}>
              <ProductMesh kind="box" scale={1.6} geo={geo} brand={brand} chrome={m.chrome} />
            </Hot>
          </group>
          <group position={[0.15, 0.06, 0]}>
            <Hot kind="lighter" lift={0.05}>
              <ProductMesh kind="lighter" scale={1.6} geo={geo} brand={brand} chrome={m.chrome} />
            </Hot>
          </group>
          <group position={[0.65, 0.06, 0]}>
            <Hot kind="lighter" lift={0.05}>
              <ProductMesh kind="lighter" scale={1.6} color="#ffffff" geo={geo} brand={brand} chrome={m.chrome} />
            </Hot>
          </group>
        </group>
        <mesh position={[0, 0.4, 1.31]} material={m.blueLine}>
          <boxGeometry args={[1.4, 0.015, 0.01]} />
        </mesh>
      </group>

      <ShopGate onEnter={() => stage.set({ freeze: null, introStart: performance.now() })} />

      {/* maniquí que sostiene el cartel: la cámara se acerca a él al final de la entrada */}
      <group position={[0, 0, 10.4]}>
        <Mannequin m={m} geo={geo} brand={brand} kind="hoodie" color="#e8eef8" />
        <mesh position={[0, 1.18, 0.4]}>
          <planeGeometry args={[1.0, 0.62]} />
          <meshBasicMaterial map={signBoard} toneMapped={false} />
        </mesh>
        <mesh position={[0, 1.18, 0.375]}>
          <boxGeometry args={[1.04, 0.66, 0.02]} />
          <meshStandardMaterial color="#cfd6e4" metalness={0.4} roughness={0.4} />
        </mesh>
      </group>

      <Plant x={-7.1} z={1.1} />
      <Plant x={7.1} z={1.1} />
      <Plant x={7.2} z={12.4} />

      {!mobile && <pointLight ref={lamp} position={[0, H - 0.5, 6]} color="#dbe9ff" distance={18} decay={1.3} />}

      {/* zona clicable: toda la boca de la tienda */}
      <mesh
        position={[0, H / 2, D + 1]}
        onClick={go}
        onPointerOver={(e) => {
          e.stopPropagation();
          const s = stage.get();
          if (s.phase !== "site" || location.pathname !== "/") return;
          stage.set({ hover: "tienda" });
          document.body.style.cursor = "pointer";
          sound.hover();
        }}
        onPointerOut={() => {
          if (stage.get().hover === "tienda") stage.set({ hover: null });
          document.body.style.cursor = "";
        }}
      >
        <boxGeometry args={[W, H, 2.4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}
